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

import type { DsaProblemView } from '../types';

interface DsaNewRevisionDialogProps {
  open: boolean;
  problems: DsaProblemView[];
  intervals: number[];
  onClose: () => void;
  onSubmit: (
    problemId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) => Promise<void>;
}

export function DsaNewRevisionDialog({
  open,
  problems,
  intervals,
  onClose,
  onSubmit,
}: DsaNewRevisionDialogProps) {
  const [problemId, setProblemId] = useState('');
  const [intervalIndex, setIntervalIndex] = useState(0);
  const [dueValue, setDueValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const firstProblem = problems[0]?.id ?? '';
    setProblemId(firstProblem);
    setIntervalIndex(0);
    setDueValue(toDateTimeLocalValue(addDays(new Date(), intervals[0] ?? 1).toISOString()));
    setSubmitting(false);
    setError(null);
  }, [open, problems, intervals]);

  function handleIntervalChange(nextIndex: number) {
    setIntervalIndex(nextIndex);
    setDueValue(toDateTimeLocalValue(addDays(new Date(), intervals[nextIndex] ?? 1).toISOString()));
  }

  async function handleSubmit() {
    if (!problemId) {
      setError('Choose a problem to schedule.');
      return;
    }

    const dueAt = fromDateTimeLocalValue(dueValue);

    if (!dueAt) {
      setError('Choose a valid due date and time.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(problemId, dueAt, intervals[intervalIndex] ?? 1, intervalIndex);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not schedule this revision.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Schedule a revision</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            size="small"
            label="Problem"
            value={problemId}
            onChange={(event) => setProblemId(event.target.value)}
          >
            {problems.map((problem) => (
              <MenuItem key={problem.id} value={problem.id}>
                {problem.title}
              </MenuItem>
            ))}
          </TextField>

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
          disabled={submitting || problems.length === 0}
          variant="contained"
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          Schedule
        </Button>
      </DialogActions>
    </Dialog>
  );
}
