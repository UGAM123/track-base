import { supabase } from '@/services/supabase/client';

import { IntegrationProviderError } from '../types';

/**
 * The browser cannot call LeetCode directly because of CORS. This module calls
 * the optional `leetcode-proxy` Supabase Edge Function instead, which performs
 * the public request server-to-server. If the function is missing or LeetCode
 * is unavailable, the caller still has the manual import workflow.
 */
const PROXY_FUNCTION_NAME = 'leetcode-proxy';
const REQUEST_TIMEOUT_MS = 20_000;

export type LeetCodeProxyRequest =
  { kind: 'profile'; username: string } | { kind: 'submissions'; username: string; limit: number };

interface LeetCodeProxyPayload<T> {
  data?: T;
  error?: string;
}

interface ProxyErrorBody {
  error?: string;
  message?: string;
}

async function readProxyErrorBody(response: Response): Promise<string | null> {
  try {
    const payload = (await response.json()) as ProxyErrorBody;
    return payload.error ?? payload.message ?? null;
  } catch {
    return null;
  }
}

async function describeInvokeError(
  error: unknown,
  timedOut: boolean,
): Promise<IntegrationProviderError> {
  if (timedOut) {
    return new IntegrationProviderError(
      'network',
      'The LeetCode proxy did not respond in time. Try again later or use manual import.',
      true,
    );
  }

  const context =
    typeof error === 'object' && error !== null && 'context' in error
      ? (error as { context?: unknown }).context
      : undefined;

  if (context instanceof Response) {
    const detail = await readProxyErrorBody(context);

    if (context.status === 401 || context.status === 403) {
      return new IntegrationProviderError(
        'not-configured',
        detail ??
          'The LeetCode proxy rejected your session. Sign in again, then retry — or use manual import.',
      );
    }

    if (context.status === 404) {
      return new IntegrationProviderError(
        'not-configured',
        'The LeetCode proxy is not deployed for this Supabase project. Deploy the leetcode-proxy Edge Function or use manual import.',
      );
    }

    if (context.status === 429) {
      return new IntegrationProviderError(
        'rate-limited',
        detail ?? 'LeetCode is rate-limiting requests. Try again later or use manual import.',
        true,
      );
    }

    return new IntegrationProviderError(
      'network',
      detail ?? `The LeetCode proxy returned HTTP ${context.status}. Use manual import instead.`,
      context.status >= 500,
    );
  }

  return new IntegrationProviderError(
    'network',
    'Could not reach the LeetCode proxy. Check your connection or use manual import instead.',
    true,
  );
}

export async function invokeLeetCodeProxy<T>(request: LeetCodeProxyRequest): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const { data, error } = await supabase.functions.invoke<LeetCodeProxyPayload<T>>(
      PROXY_FUNCTION_NAME,
      {
        body: request,
        signal: controller.signal,
      },
    );

    if (error) {
      throw await describeInvokeError(error, controller.signal.aborted);
    }

    if (!data) {
      throw new IntegrationProviderError(
        'invalid-response',
        'The LeetCode proxy returned an empty response. Use manual import instead.',
      );
    }

    if (data.error) {
      throw new IntegrationProviderError('invalid-response', data.error);
    }

    if (data.data === undefined) {
      throw new IntegrationProviderError(
        'invalid-response',
        'The LeetCode proxy returned no data. Use manual import instead.',
      );
    }

    return data.data;
  } finally {
    clearTimeout(timeout);
  }
}
