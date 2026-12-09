import { beforeEach, describe, expect, it, vi } from 'vitest';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));

vi.mock('@/services/supabase/client', () => ({
  supabase: { functions: { invoke } },
}));

import { invokeLeetCodeProxy } from './leetcode-proxy';

function proxyResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('invokeLeetCodeProxy', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('forwards the fixed request and returns the proxied payload', async () => {
    invoke.mockResolvedValue({
      data: { data: { matchedUser: { username: 'learner' } } },
      error: null,
    });

    const result = await invokeLeetCodeProxy({ kind: 'profile', username: 'learner' });

    expect(invoke).toHaveBeenCalledWith(
      'leetcode-proxy',
      expect.objectContaining({ body: { kind: 'profile', username: 'learner' } }),
    );
    expect(result).toEqual({ matchedUser: { username: 'learner' } });
  });

  it('surfaces an error message returned by the proxy', async () => {
    invoke.mockResolvedValue({
      data: { error: 'LeetCode is rate-limiting requests right now.' },
      error: null,
    });

    await expect(
      invokeLeetCodeProxy({ kind: 'profile', username: 'learner' }),
    ).rejects.toMatchObject({
      code: 'invalid-response',
      message: 'LeetCode is rate-limiting requests right now.',
    });
  });

  it('explains that the proxy must be deployed when it is missing', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { name: 'FunctionsHttpError', context: proxyResponse({ error: 'not found' }, 404) },
    });

    await expect(
      invokeLeetCodeProxy({ kind: 'profile', username: 'learner' }),
    ).rejects.toMatchObject({
      code: 'not-configured',
      retryable: false,
    });
  });

  it('keeps upstream rate limits retryable', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        context: proxyResponse({ error: 'Slow down.' }, 429),
      },
    });

    await expect(
      invokeLeetCodeProxy({ kind: 'submissions', username: 'learner', limit: 50 }),
    ).rejects.toMatchObject({
      code: 'rate-limited',
      retryable: true,
      message: 'Slow down.',
    });
  });

  it('rejects a response that contains neither data nor an error', async () => {
    invoke.mockResolvedValue({ data: {}, error: null });

    await expect(
      invokeLeetCodeProxy({ kind: 'profile', username: 'learner' }),
    ).rejects.toMatchObject({
      code: 'invalid-response',
    });
  });

  it('reports an unreachable proxy as retryable', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { name: 'FunctionsFetchError', message: 'Failed to send a request' },
    });

    await expect(
      invokeLeetCodeProxy({ kind: 'profile', username: 'learner' }),
    ).rejects.toMatchObject({
      code: 'network',
      retryable: true,
    });
  });
});
