type ErrorWithMessage = {
  message: unknown;
};

type PostgrestLikeError = ErrorWithMessage & {
  code?: unknown;
  details?: unknown;
  hint?: unknown;
};

function hasMessage(value: unknown): value is ErrorWithMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as { message: unknown }).message === 'string'
  );
}

function isPostgrestError(value: unknown): value is PostgrestLikeError {
  return hasMessage(value) && 'code' in value;
}

const AUTH_MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'Incorrect email or password.',
  'Email not confirmed': 'Confirm your email address before signing in.',
  'User already registered': 'An account with this email already exists.',
  'Password should be at least 6 characters': 'Password must be at least 6 characters.',
  'Signups not allowed for this instance': 'New sign-ups are currently disabled.',
  'Auth session missing!': 'Your session has expired. Please sign in again.',
};

const DATABASE_MESSAGES: Record<string, string> = {
  '42P01': 'TrackBase database tables are missing. Apply the Supabase migrations.',
  PGRST205: 'TrackBase database tables are missing. Apply the Supabase migrations.',
  '42501': 'You do not have permission to perform that action.',
  '23505': 'That record already exists.',
  '23503': 'That record is still referenced by other data.',
};

/**
 * Converts unknown errors (Supabase Postgrest errors, auth errors, thrown
 * values) into a readable message without leaking raw internals to the UI.
 */
export function getErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (typeof error === 'string' && error.trim()) {
    return AUTH_MESSAGES[error] ?? error;
  }

  if (isPostgrestError(error)) {
    const code = typeof error.code === 'string' ? error.code : '';
    const message = error.message as string;
    return DATABASE_MESSAGES[code] ?? AUTH_MESSAGES[message] ?? message ?? fallback;
  }

  if (error instanceof Error && error.message.trim()) {
    return AUTH_MESSAGES[error.message] ?? error.message;
  }

  return fallback;
}

export function isMissingInitialSessionError(error: unknown): boolean {
  return error instanceof Error && /auth session missing/i.test(error.message);
}
