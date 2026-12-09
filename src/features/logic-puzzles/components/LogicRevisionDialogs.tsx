import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import { LOGIC_PUZZLE_REVISION_OUTCOMES, LOGIC_PUZZLE_REVISION_OUTCOME_LABELS } from '../constants';
import {
  addDays,
  DEFAULT_REVISION_INTERVALS,
  fromDateTimeLocalValue,
  parseRevisionIntervals,
  toDateTimeLocalValue,
  validateRevisionIntervals,
} from '../lib/revision-schedule';

import type { FormEvent } from 'react';
import type { LogicPuzzleRevisionOutcome, LogicPuzzleView } from '../types';

interface LogicScheduleRevisionDialogProps {
  open: boolean;
  title?: string;
  submitLabel?: string;
  puzzleTitle: string;
  intervals: number[];
  initialDueAt?: string;
  initialIntervalIndex?: number;
  onClose: () => void;
  onSubmit: (dueAt: string, intervalDays: number, intervalIndex: number) => Promise<void>;
}

export function LogicScheduleRevisionDialog({
  open,
  title = 'Schedule revision',
  submitLabel = 'Schedule',
  puzzleTitle,
  intervals,
  initialDueAt,
  initialIntervalIndex = 0,
  onClose,
  onSubmit,
}: LogicScheduleRevisionDialogProps) {
  const safeIntervals = intervals.length > 0 ? intervals : DEFAULT_REVISION_INTERVALS;
  const [intervalIndex, setIntervalIndex] = useState(0);
  const [dueLocal, setDueLocal] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const boundedIndex = Math.min(Math.max(initialIntervalIndex, 0), safeIntervals.length - 1);
    const defaultDate = initialDueAt
      ? toDateTimeLocalValue(initialDueAt)
      : toDateTimeLocalValue(addDays(new Date(), safeIntervals[boundedIndex]).toISOString());

    setIntervalIndex(boundedIndex);
    setDueLocal(defaultDate);
    setError(null);
  }, [open, initialDueAt, initialIntervalIndex, safeIntervals]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const dueIso = fromDateTimeLocalValue(dueLocal);
    if (!dueIso) {
      setError('Choose a valid review date and time.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const days = safeIntervals[intervalIndex] ?? safeIntervals[0] ?? 1;
      await onSubmit(dueIso, days, intervalIndex);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not schedule the revision.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}
            <p className="text-xs text-muted">
              Puzzle: <strong className="text-ink">{puzzleTitle}</strong>
            </p>

            <TextField
              select
              label="Spaced interval step"
              size="small"
              fullWidth
              value={intervalIndex}
              onChange={(event) => {
                const idx = Number(event.target.value);
                setIntervalIndex(idx);
                const days = safeIntervals[idx] ?? 1;
                setDueLocal(toDateTimeLocalValue(addDays(new Date(), days).toISOString()));
              }}
            >
              {safeIntervals.map((days, index) => (
                <MenuItem key={`${index}-${days}`} value={index}>
                  Step {index + 1} · {days} {days === 1 ? 'day' : 'days'}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Due date & time"
              type="datetime-local"
              size="small"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              value={dueLocal}
              onChange={(event) => setDueLocal(event.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

interface LogicCompleteRevisionDialogProps {
  open: boolean;
  puzzleTitle: string;
  onClose: () => void;
  onSubmit: (outcome: LogicPuzzleRevisionOutcome, notes: string) => Promise<void>;
}

export function LogicCompleteRevisionDialog({
  open,
  puzzleTitle,
  onClose,
  onSubmit,
}: LogicCompleteRevisionDialogProps) {
  const [outcome, setOutcome] = useState<LogicPuzzleRevisionOutcome>('good');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setOutcome('good');
    setNotes('');
    setError(null);
  }, [open]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await onSubmit(outcome, notes.trim());
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not complete the revision.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Complete revision · {puzzleTitle}</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              select
              label="How smoothly did you reconstruct the proof?"
              size="small"
              fullWidth
              value={outcome}
              onChange={(event) => setOutcome(event.target.value as LogicPuzzleRevisionOutcome)}
            >
              {LOGIC_PUZZLE_REVISION_OUTCOMES.map((option) => (
                <MenuItem key={option} value={option}>
                  {LOGIC_PUZZLE_REVISION_OUTCOME_LABELS[option]}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Review notes (optional)"
              placeholder="Did you recall the invariant immediately or hesitate on a step?"
              multiline
              minRows={2}
              fullWidth
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Completing…' : 'Complete review'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

interface LogicNewRevisionDialogProps {
  open: boolean;
  puzzles: LogicPuzzleView[];
  intervals: number[];
  onClose: () => void;
  onSubmit: (
    puzzleId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) => Promise<void>;
}

export function LogicNewRevisionDialog({
  open,
  puzzles,
  intervals,
  onClose,
  onSubmit,
}: LogicNewRevisionDialogProps) {
  const safeIntervals = intervals.length > 0 ? intervals : DEFAULT_REVISION_INTERVALS;
  const [puzzleId, setPuzzleId] = useState('');
  const [intervalIndex, setIntervalIndex] = useState(0);
  const [dueLocal, setDueLocal] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setPuzzleId(puzzles[0]?.id ?? '');
    setIntervalIndex(0);
    setDueLocal(toDateTimeLocalValue(addDays(new Date(), safeIntervals[0] ?? 1).toISOString()));
    setError(null);
  }, [open, puzzles, safeIntervals]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!puzzleId) {
      setError('Choose a puzzle.');
      return;
    }

    const dueIso = fromDateTimeLocalValue(dueLocal);
    if (!dueIso) {
      setError('Choose a valid date and time.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const days = safeIntervals[intervalIndex] ?? 1;
      await onSubmit(puzzleId, dueIso, days, intervalIndex);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not schedule the revision.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Schedule puzzle revision</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              select
              label="Puzzle"
              size="small"
              fullWidth
              value={puzzleId}
              onChange={(event) => setPuzzleId(event.target.value)}
            >
              {puzzles.map((puzzle) => (
                <MenuItem key={puzzle.id} value={puzzle.id}>
                  {puzzle.title}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Interval step"
              size="small"
              fullWidth
              value={intervalIndex}
              onChange={(event) => {
                const idx = Number(event.target.value);
                setIntervalIndex(idx);
                const days = safeIntervals[idx] ?? 1;
                setDueLocal(toDateTimeLocalValue(addDays(new Date(), days).toISOString()));
              }}
            >
              {safeIntervals.map((days, index) => (
                <MenuItem key={`${index}-${days}`} value={index}>
                  Step {index + 1} · {days} {days === 1 ? 'day' : 'days'}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Due date & time"
              type="datetime-local"
              size="small"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              value={dueLocal}
              onChange={(event) => setDueLocal(event.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Scheduling…' : 'Schedule'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

interface LogicIntervalSettingsDialogProps {
  open: boolean;
  intervals: number[];
  onClose: () => void;
  onSubmit: (intervals: number[]) => Promise<void>;
}

export function LogicIntervalSettingsDialog({
  open,
  intervals,
  onClose,
  onSubmit,
}: LogicIntervalSettingsDialogProps) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setValue(intervals.join(', '));
    setError(null);
  }, [open, intervals]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseRevisionIntervals(value);
    if (!parsed) {
      setError('Enter comma-separated whole day intervals (for example: 1, 3, 7, 14, 30).');
      return;
    }

    const validationError = validateRevisionIntervals(parsed);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSubmit(parsed);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save revision intervals.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Spaced-repetition intervals</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-3 pt-1">
            {error && <Alert severity="error">{error}</Alert>}
            <p className="text-xs leading-5 text-muted">
              Configure the review ladder (in days) used when a logic puzzle is marked solved.
            </p>
            <TextField
              label="Intervals in days (comma-separated)"
              size="small"
              fullWidth
              value={value}
              onChange={(event) => setValue(event.target.value)}
              helperText="Default: 1, 3, 7, 14, 30"
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setValue(DEFAULT_REVISION_INTERVALS.join(', '))}
            color="inherit"
            disabled={saving}
          >
            Reset default
          </Button>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
