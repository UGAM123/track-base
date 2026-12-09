import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import { ADVANCED_ATTEMPT_OUTCOMES, ADVANCED_ATTEMPT_OUTCOME_LABELS } from '../constants';

import type { AdvancedAttemptInput, AdvancedAttemptOutcome } from '../types';

interface AdvancedAttemptDialogProps {
  open: boolean;
  problemTitle: string;
  initial?: Partial<AdvancedAttemptInput>;
  onClose: () => void;
  onSubmit: (input: AdvancedAttemptInput) => Promise<void>;
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function AdvancedAttemptDialog({
  open,
  problemTitle,
  initial,
  onClose,
  onSubmit,
}: AdvancedAttemptDialogProps) {
  const [outcome, setOutcome] = useState<AdvancedAttemptOutcome>('attempted');
  const [approach, setApproach] = useState('');
  const [solution, setSolution] = useState('');
  const [notes, setNotes] = useState('');
  const [timeComplexity, setTimeComplexity] = useState('');
  const [spaceComplexity, setSpaceComplexity] = useState('');
  const [timeSpent, setTimeSpent] = useState('');
  const [hintsUsed, setHintsUsed] = useState('0');
  const [solvedIndependently, setSolvedIndependently] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep the latest prefill in a ref so unrelated parent renders do not reset
  // fields while the user is typing. The form only re-initializes on open.
  const initialRef = useRef(initial);

  useEffect(() => {
    initialRef.current = initial;
  }, [initial]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const starting = initialRef.current;

    setOutcome(starting?.outcome ?? 'attempted');
    setApproach(starting?.approach ?? '');
    setSolution(starting?.solution ?? '');
    setNotes(starting?.notes ?? '');
    setTimeComplexity(starting?.timeComplexity ?? '');
    setSpaceComplexity(starting?.spaceComplexity ?? '');
    setTimeSpent(
      starting?.timeSpentMinutes === null || starting?.timeSpentMinutes === undefined
        ? ''
        : String(starting.timeSpentMinutes),
    );
    setHintsUsed(String(starting?.hintsUsed ?? 0));
    setSolvedIndependently(starting?.solvedIndependently ?? false);
    setSubmitting(false);
    setError(null);
  }, [open]);

  async function handleSubmit() {
    const minutes = parseOptionalNumber(timeSpent);
    const hints = Number(hintsUsed);

    if (minutes !== null && (minutes < 0 || !Number.isFinite(minutes))) {
      setError('Time spent must be a non-negative number of minutes.');
      return;
    }

    if (!Number.isInteger(hints) || hints < 0) {
      setError('Hints used must be a non-negative whole number.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        outcome,
        approach: approach.trim(),
        solution: solution.trim(),
        notes: notes.trim(),
        timeComplexity: timeComplexity.trim(),
        spaceComplexity: spaceComplexity.trim(),
        timeSpentMinutes: minutes,
        hintsUsed: hints,
        solvedIndependently,
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not log this attempt.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>Log an advanced attempt</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <p className="text-sm text-muted">
            Recording an attempt for <span className="font-medium text-ink">{problemTitle}</span>.
            Attempts are immutable once saved.
          </p>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            size="small"
            label="Outcome"
            value={outcome}
            onChange={(event) => setOutcome(event.target.value as AdvancedAttemptOutcome)}
            helperText={
              outcome === 'solved'
                ? 'Solving schedules the first revision automatically when none is active.'
                : 'What happened this attempt?'
            }
          >
            {ADVANCED_ATTEMPT_OUTCOMES.map((item) => (
              <MenuItem key={item} value={item}>
                {ADVANCED_ATTEMPT_OUTCOME_LABELS[item]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reasoning / approach"
            value={approach}
            onChange={(event) => setApproach(event.target.value)}
            helperText="The pattern, invariants, and reasoning you want to remember."
          />

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Final solution"
            value={solution}
            onChange={(event) => setSolution(event.target.value)}
            helperText="Key code shape or algorithm outline. Avoid pasting secrets."
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            helperText="Edge cases, mistakes, or what to try next."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              fullWidth
              size="small"
              label="Time complexity"
              placeholder="O(n log n)"
              value={timeComplexity}
              onChange={(event) => setTimeComplexity(event.target.value)}
            />
            <TextField
              fullWidth
              size="small"
              label="Space complexity"
              placeholder="O(n)"
              value={spaceComplexity}
              onChange={(event) => setSpaceComplexity(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Time spent (minutes)"
              value={timeSpent}
              onChange={(event) => setTimeSpent(event.target.value)}
              slotProps={{ htmlInput: { min: 0 } }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Hints used"
              value={hintsUsed}
              onChange={(event) => setHintsUsed(event.target.value)}
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
            />
          </div>

          <FormControlLabel
            control={
              <Checkbox
                checked={solvedIndependently}
                onChange={(event) => setSolvedIndependently(event.target.checked)}
              />
            }
            label={<span className="text-sm text-muted">Solved without hints or editorial</span>}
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
          Log attempt
        </Button>
      </DialogActions>
    </Dialog>
  );
}
