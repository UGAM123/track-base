import { createClient } from 'jsr:@supabase/supabase-js@2';

/**
 * Optional server-side proxy for public LeetCode GraphQL reads.
 *
 * The browser cannot call `leetcode.com/graphql` directly because LeetCode does
 * not send permissive CORS headers. This function performs the request
 * server-to-server and returns JSON to the signed-in TrackBase user.
 *
 * Deployment:
 *   supabase functions deploy leetcode-proxy
 *
 * It only supports two fixed public queries (`profile` and `submissions`) and
 * never accepts credentials, cookies, or arbitrary GraphQL from the caller.
 */

const LEETCODE_GRAPHQL_ENDPOINT = 'https://leetcode.com/graphql';
const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_SUBMISSIONS = 100;
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

const PROFILE_QUERY = `
  query trackbasePublicProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
  }
`;

const SUBMISSIONS_QUERY = `
  query trackbaseRecentSubmissions($username: String!, $limit: Int!) {
    recentAcSubmissionList(username: $username, limit: $limit) {
      id
      title
      titleSlug
      timestamp
      statusDisplay
      lang
    }
  }
`;

type ProxyKind = 'profile' | 'submissions';

interface ProxyRequestBody {
  kind?: unknown;
  username?: unknown;
  limit?: unknown;
}

interface GraphQlPayload {
  data?: unknown;
  errors?: Array<{ message?: string }>;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/**
 * Rejects callers that do not present a valid Supabase user session, even if
 * JWT verification is disabled for this function by mistake.
 */
async function isSignedIn(req: Request): Promise<boolean> {
  const authorization = req.headers.get('Authorization');
  const token = authorization?.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return false;
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');

  if (!supabaseUrl || !anonKey) {
    return false;
  }

  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser(token);

  return !error && Boolean(data.user);
}

function parseLimit(value: unknown): number {
  const parsed = Number(value ?? 50);

  if (!Number.isFinite(parsed)) {
    return 50;
  }

  return Math.min(Math.max(Math.trunc(parsed), 1), MAX_SUBMISSIONS);
}

async function queryLeetCode(kind: ProxyKind, username: string, limit: number): Promise<Response> {
  const query = kind === 'profile' ? PROFILE_QUERY : SUBMISSIONS_QUERY;
  const variables = kind === 'profile' ? { username } : { username, limit };

  const response = await fetch(LEETCODE_GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (response.status === 429) {
    return json(
      {
        error:
          'LeetCode is rate-limiting requests right now. Try again later or use manual import.',
      },
      429,
    );
  }

  if (!response.ok) {
    return json(
      { error: `LeetCode returned HTTP ${response.status}. Try again later or use manual import.` },
      502,
    );
  }

  let payload: GraphQlPayload;

  try {
    payload = (await response.json()) as GraphQlPayload;
  } catch (error) {
    console.error('leetcode-proxy: upstream returned malformed JSON', error);
    return json(
      { error: 'LeetCode returned an unexpected response. Use manual import instead.' },
      502,
    );
  }

  if (payload.errors && payload.errors.length > 0) {
    const detail = payload.errors
      .map((item) => item.message)
      .filter(Boolean)
      .join(' ');

    return json(
      {
        error: detail
          ? `LeetCode rejected the public query: ${detail}`
          : 'LeetCode returned an unexpected response. Use manual import instead.',
      },
      502,
    );
  }

  if (payload.data === undefined || payload.data === null) {
    return json({ error: 'LeetCode returned no data. Use manual import instead.' }, 502);
  }

  return json({ data: payload.data });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  let signedIn = false;

  try {
    signedIn = await isSignedIn(req);
  } catch (error) {
    console.error('leetcode-proxy: session check failed', error);
  }

  if (!signedIn) {
    return json({ error: 'Sign in to TrackBase before using the LeetCode proxy.' }, 401);
  }

  let body: ProxyRequestBody;

  try {
    body = (await req.json()) as ProxyRequestBody;
  } catch {
    return json({ error: 'Send a JSON request body.' }, 400);
  }

  const kind = body.kind;
  const username = typeof body.username === 'string' ? body.username.trim() : '';

  if (kind !== 'profile' && kind !== 'submissions') {
    return json({ error: 'kind must be "profile" or "submissions".' }, 400);
  }

  if (!USERNAME_PATTERN.test(username)) {
    return json(
      {
        error:
          'A valid public LeetCode username is required (letters, numbers, underscores, or hyphens).',
      },
      400,
    );
  }

  try {
    return await queryLeetCode(kind, username, parseLimit(body.limit));
  } catch (error) {
    console.error('leetcode-proxy: upstream request failed', error);

    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return json(
        { error: 'LeetCode did not respond in time. Try again later or use manual import.' },
        504,
      );
    }

    return json(
      { error: 'Could not reach LeetCode. Check your connection or use manual import instead.' },
      502,
    );
  }
});
