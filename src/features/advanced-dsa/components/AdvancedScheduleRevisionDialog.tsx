import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import { addDays, fromDateTimeLocalValue, toDateTimeLocalValue } from '../lib/revision-schedule';

interface AdvancedScheduleRevisionDialogProps {
  open: boolean;
  title?: string;
  problemTitle: string;
  intervals: number[];
  initialDueAt?: string;
  initialIntervalIndex?: number;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (dueAt: string, intervalDays: number, intervalIndex: number) => Promise<void>;
}

function defaultDueValue(intervalDays: number): string {
  return toDateTimeLocalValue(addDays(new Date(), intervalDays).toISOString());
}

export function AdvancedScheduleRevisionDialog({
  open,
  title = 'Schedule revision',
  problemTitle,
  intervals,
  initialDueAt,
  initialIntervalIndex,
  submitLabel = 'Schedule',
  onClose,
  onSubmit,
}: AdvancedScheduleRevisionDialogProps) {
  const [intervalIndex, setIntervalIndex] = useState(initialIntervalIndex ?? 0);
  const [dueValue, setDueValue] = useState(
    initialDueAt
      ? toDateTimeLocalValue(initialDueAt)
      : defaultDueValue(intervals[initialIntervalIndex ?? 0] ?? 1),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const nextIndex = initialIntervalIndex ?? 0;
    setIntervalIndex(nextIndex);
    setDueValue(
      initialDueAt
        ? toDateTimeLocalValue(initialDueAt)
        : defaultDueValue(intervals[nextIndex] ?? 1),
    );
    setSubmitting(false);
    setError(null);
  }, [open, initialDueAt, initialIntervalIndex, intervals]);

  function handleIntervalChange(nextIndex: number) {
    setIntervalIndex(nextIndex);
    setDueValue(defaultDueValue(intervals[nextIndex] ?? 1));
  }

  async function handleSubmit() {
    const dueAt = fromDateTimeLocalValue(dueValue);

    if (!dueAt) {
      setError('Choose a valid due date and time.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(dueAt, intervals[intervalIndex] ?? 1, intervalIndex);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not schedule this revision.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <p className="text-sm text-muted">
            Reviewing <span className="font-medium text-ink">{problemTitle}</span>.
          </p>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            size="small"
            label="Interval"
            value={intervalIndex}
            onChange={(event) => handleIntervalChange(Number(event.target.value))}
            helperText={`Day ${intervalIndex + 1} of the revision cycle · ${
              intervals[intervalIndex] ?? 1
            } day interval`}
          >
            {intervals.map((days, index) => (
              <MenuItem key={`${days}-${index}`} value={index}>
                {days} {days === 1 ? 'day' : 'days'}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            size="small"
            type="datetime-local"
            label="Due at"
            value={dueValue}
            onChange={(event) => setDueValue(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={() => void handleSubmit()}
          disabled={submitting}
          variant="contained"
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
