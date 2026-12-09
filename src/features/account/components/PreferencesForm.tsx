import { useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Switch,
} from '@mui/material';
import { SaveRounded } from '@mui/icons-material';

import { AppTextField } from '@/components/ui/AppTextField';
import { useAccountStore } from '@/features/account/store';
import { useToastStore } from '@/components/feedback/toast-store';
import { getErrorMessage } from '@/lib/errors';

import type { FormEvent } from 'react';

const WEEK_STARTS = [
  { value: 1, label: 'Monday' },
  { value: 0, label: 'Sunday' },
  { value: 6, label: 'Saturday' },
];

export function PreferencesForm() {
  const settings = useAccountStore((state) => state.settings);
  const saveSettings = useAccountStore((state) => state.saveSettings);
  const showToast = useToastStore((state) => state.show);

  const [theme, setTheme] = useState(settings.theme);
  const [weekStartsOn, setWeekStartsOn] = useState(settings.weekStartsOn);
  const [dailyGoal, setDailyGoal] = useState(String(settings.dailyGoalMinutes));
  const [emailNotifications, setEmailNotifications] = useState(settings.emailNotifications);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const goal = Number(dailyGoal);

    if (!Number.isFinite(goal) || goal < 0 || goal > 1440) {
      setError('Daily goal must be between 0 and 1440 minutes.');
      return;
    }

    setSaving(true);

    try {
      await saveSettings({
        theme,
        weekStartsOn,
        dailyGoalMinutes: Math.round(goal),
        emailNotifications,
      });
      showToast('Preferences updated.', 'success');
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save your preferences.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => void handleSubmit(event)}>
      {error && <Alert severity="error">{error}</Alert>}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormControl fullWidth size="small">
          <InputLabel id="theme-label">Theme</InputLabel>
          <Select
            labelId="theme-label"
            label="Theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value as typeof theme)}
          >
            <MenuItem value="dark">Dark</MenuItem>
            <MenuItem value="light">Light</MenuItem>
            <MenuItem value="system">Match system</MenuItem>
          </Select>
          <FormHelperText>Applies after you save.</FormHelperText>
        </FormControl>

        <FormControl fullWidth size="small">
          <InputLabel id="week-start-label">Week starts on</InputLabel>
          <Select
            labelId="week-start-label"
            label="Week starts on"
            value={weekStartsOn}
            onChange={(event) => setWeekStartsOn(Number(event.target.value))}
          >
            {WEEK_STARTS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          <FormHelperText>Used for weekly summaries.</FormHelperText>
        </FormControl>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <AppTextField
          label="Daily goal (minutes)"
          type="number"
          value={dailyGoal}
          onChange={(event) => setDailyGoal(event.target.value)}
          helperText="Set 0 to keep goals optional."
          slotProps={{ htmlInput: { min: 0, max: 1440, step: 5 } }}
        />

        <div className="rounded-xl border border-line bg-elevated/50 px-4 py-3">
          <FormControlLabel
            control={
              <Switch
                checked={emailNotifications}
                onChange={(event) => setEmailNotifications(event.target.checked)}
                size="small"
              />
            }
            label={<span className="text-sm text-ink">Email reminders</span>}
          />
          <p className="mt-1 text-xs leading-5 text-muted">
            Stored as a preference now. Reminder delivery arrives with the tracker modules.
          </p>
        </div>
      </div>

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
          {saving ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
    </form>
  );
}
