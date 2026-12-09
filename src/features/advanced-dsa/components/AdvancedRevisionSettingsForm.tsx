import { useEffect, useState } from 'react';
import { Button, Chip, TextField } from '@mui/material';
import { EventRepeatRounded } from '@mui/icons-material';

import { useToastStore } from '@/components/feedback/toast-store';
import { getErrorMessage } from '@/lib/errors';

import {
  DEFAULT_REVISION_INTERVALS,
  parseRevisionIntervals,
  validateRevisionIntervals,
} from '../lib/revision-schedule';
import { useAdvancedDsaStore } from '../store';

export function AdvancedRevisionSettingsForm() {
  const settings = useAdvancedDsaStore((state) => state.settings);
  const saveSettings = useAdvancedDsaStore((state) => state.saveSettings);
  const showToast = useToastStore((state) => state.show);

  const [intervalInput, setIntervalInput] = useState(settings.revisionIntervals.join(', '));
  const [intervalError, setIntervalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setIntervalInput(settings.revisionIntervals.join(', '));
  }, [settings.revisionIntervals]);

  async function handleSave() {
    const parsed = parseRevisionIntervals(intervalInput);

    if (!parsed) {
      setIntervalError('Enter at least one interval in days.');
      return;
    }

    const validationError = validateRevisionIntervals(parsed);

    if (validationError) {
      setIntervalError(validationError);
      return;
    }

    setSaving(true);
    setIntervalError(null);

    try {
      await saveSettings(parsed);
      showToast('Revision intervals updated.', 'success');
    } catch (error) {
      setIntervalError(getErrorMessage(error, 'Could not update revision intervals.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {settings.revisionIntervals.map((interval, index) => (
            <Chip
              key={`${interval}-${index}`}
              size="small"
              label={`${index + 1}. ${interval}d`}
              color={index === 0 ? 'primary' : 'default'}
              variant={index === 0 ? 'filled' : 'outlined'}
            />
          ))}
        </div>
        <TextField
          fullWidth
          size="small"
          label="Intervals in days"
          value={intervalInput}
          onChange={(event) => {
            setIntervalInput(event.target.value);
            setIntervalError(null);
          }}
          error={Boolean(intervalError)}
          helperText={
            intervalError ??
            'Comma-separated ascending days, for example 1, 3, 7, 14, 30. Changes apply to future revisions.'
          }
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="small"
          color="inherit"
          onClick={() => {
            setIntervalInput(DEFAULT_REVISION_INTERVALS.join(', '));
            setIntervalError(null);
          }}
          disabled={saving}
        >
          Use defaults
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={() => void handleSave()}
          disabled={saving}
          startIcon={<EventRepeatRounded fontSize="small" />}
        >
          Save intervals
        </Button>
      </div>
    </div>
  );
}
