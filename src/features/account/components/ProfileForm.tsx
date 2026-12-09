import { useState } from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { SaveRounded } from '@mui/icons-material';

import { AppTextField } from '@/components/ui/AppTextField';
import { useAccountStore } from '@/features/account/store';
import { useToastStore } from '@/components/feedback/toast-store';
import { getErrorMessage } from '@/lib/errors';

import type { FormEvent } from 'react';

export function ProfileForm() {
  const profile = useAccountStore((state) => state.profile);
  const saveProfile = useAccountStore((state) => state.saveProfile);
  const showToast = useToastStore((state) => state.show);

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [timezone, setTimezone] = useState(profile?.timezone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNameError(null);

    if (!displayName.trim()) {
      setNameError('Display name is required.');
      return;
    }

    if (bio.length > 280) {
      setError('Bio must be 280 characters or fewer.');
      return;
    }

    setSaving(true);

    try {
      await saveProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        timezone: timezone.trim() || 'UTC',
      });
      showToast('Profile updated.', 'success');
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => void handleSubmit(event)}>
      {error && <Alert severity="error">{error}</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <AppTextField
          label="Display name"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          error={Boolean(nameError)}
          helperText={nameError ?? 'Shown in the app and your workspace.'}
          slotProps={{ htmlInput: { maxLength: 80 } }}
          required
        />

        <AppTextField
          label="Timezone"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
          helperText="IANA timezone, for example Europe/Berlin."
          slotProps={{ htmlInput: { maxLength: 64 } }}
        />
      </div>

      <AppTextField
        label="Short bio"
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        helperText={`${bio.length}/280 characters`}
        multiline
        minRows={3}
        slotProps={{ htmlInput: { maxLength: 280 } }}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="contained"
          disabled={saving}
          startIcon={
            saving ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <SaveRounded fontSize="small" />
            )
          }
        >
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}
