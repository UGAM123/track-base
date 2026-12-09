import { useState } from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';

import { AppTextField } from '@/components/ui/AppTextField';
import type { FormEvent } from 'react';
import { useAuthStore } from '@/features/auth/store';
import { getErrorMessage } from '@/lib/errors';

export function RegisterForm() {
  const signUp = useAuthStore((state) => state.signUp);
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const result = await signUp({ displayName, email, password });

      if (result.requiresEmailConfirmation) {
        setInfo(
          'Check your inbox to confirm your email address. After confirming, you can sign in.',
        );
        return;
      }

      navigate('/', { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
      {error && <Alert severity="error">{error}</Alert>}
      {info && <Alert severity="success">{info}</Alert>}

      <AppTextField
        label="Display name"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        autoComplete="name"
        slotProps={{ htmlInput: { maxLength: 80 } }}
        required
        autoFocus
      />

      <AppTextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        required
      />

      <AppTextField
        label="Password"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password"
        helperText="At least 6 characters."
        slotProps={{ htmlInput: { minLength: 6 } }}
        required
      />

      <AppTextField
        label="Confirm password"
        type="password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        autoComplete="new-password"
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
        {submitting ? 'Creating account…' : 'Create account'}
      </Button>

      <p className="pt-1 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-strong hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
