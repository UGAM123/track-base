import { useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import { LogoutRounded } from '@mui/icons-material';

import { useAuthStore } from '@/features/auth/store';
import { useAccountStore } from '@/features/account/store';
import { useToastStore } from '@/components/feedback/toast-store';
import { formatDate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

export function AccountActions() {
  const email = useAuthStore((state) => state.user?.email);
  const signOut = useAuthStore((state) => state.signOut);
  const profile = useAccountStore((state) => state.profile);
  const showToast = useToastStore((state) => state.show);

  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);

    try {
      await signOut();
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not sign out.'), 'error');
      setSigningOut(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
          Signed in as
        </p>
        <p className="mt-1 break-all text-sm font-medium text-ink">{email}</p>
        {profile && (
          <p className="mt-1 text-xs text-muted">Member since {formatDate(profile.createdAt)}</p>
        )}
      </div>

      <Button
        variant="outlined"
        color="inherit"
        onClick={() => void handleSignOut()}
        disabled={signingOut}
        startIcon={
          signingOut ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            <LogoutRounded fontSize="small" />
          )
        }
      >
        {signingOut ? 'Signing out…' : 'Sign out'}
      </Button>
    </div>
  );
}
