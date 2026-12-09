import { useState } from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { AppTextField } from '@/components/ui/AppTextField';
import type { FormEvent } from 'react';
import { useAuthStore } from '@/features/auth/store';
import { getErrorMessage } from '@/lib/errors';

interface LocationState {
  from?: string;
}

export function LoginForm() {
  const signIn = useAuthStore((state) => state.signIn);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as LocationState | null)?.from ?? '/';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
      {error && <Alert severity="error">{error}</Alert>}

      <AppTextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        required
        autoFocus
      />

      <AppTextField
        label="Password"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        required
      />

      <Button
        type="submit"
        variant="contained"
        fullWidth
        size="large"
        disabled={submitting}
        startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
      >
        {submitting ? 'Signing in…' : 'Sign in'}
      </Button>

      <p className="pt-1 text-center text-sm text-muted">
        New to TrackBase?{' '}
        <Link to="/register" className="font-medium text-brand-strong hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
