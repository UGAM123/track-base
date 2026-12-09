import { useEffect, useState } from 'react';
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
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import type { AdvancedProgress, AdvancedProgressPatch } from '../types';

interface AdvancedDetailsDialogProps {
  open: boolean;
  progress: AdvancedProgress;
  onClose: () => void;
  onSubmit: (patch: AdvancedProgressPatch) => Promise<void>;
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function AdvancedDetailsDialog({
  open,
  progress,
  onClose,
  onSubmit,
}: AdvancedDetailsDialogProps) {
  const [approach, setApproach] = useState(progress.approach);
  const [solution, setSolution] = useState(progress.solution);
  const [notes, setNotes] = useState(progress.notes);
  const [timeComplexity, setTimeComplexity] = useState(progress.timeComplexity);
  const [spaceComplexity, setSpaceComplexity] = useState(progress.spaceComplexity);
  const [timeSpent, setTimeSpent] = useState(
    progress.timeSpentMinutes === null ? '' : String(progress.timeSpentMinutes),
  );
  const [hintsUsed, setHintsUsed] = useState(String(progress.hintsUsed));
  const [solvedIndependently, setSolvedIndependently] = useState(progress.solvedIndependently);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setApproach(progress.approach);
    setSolution(progress.solution);
    setNotes(progress.notes);
    setTimeComplexity(progress.timeComplexity);
    setSpaceComplexity(progress.spaceComplexity);
    setTimeSpent(progress.timeSpentMinutes === null ? '' : String(progress.timeSpentMinutes));
    setHintsUsed(String(progress.hintsUsed));
    setSolvedIndependently(progress.solvedIndependently);
    setError(null);
    setSubmitting(false);
  }, [
    open,
    progress.approach,
    progress.solution,
    progress.notes,
    progress.timeComplexity,
    progress.spaceComplexity,
    progress.timeSpentMinutes,
    progress.hintsUsed,
    progress.solvedIndependently,
  ]);

  async function handleSubmit() {
    const minutes = parseOptionalNumber(timeSpent);
    const hints = Number(hintsUsed);

    if (minutes !== null && minutes < 0) {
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
      setError(getErrorMessage(submitError, 'Could not save problem details.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edit problem details</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Reasoning / approach"
            value={approach}
            onChange={(event) => setApproach(event.target.value)}
            helperText="The pattern, invariants, and reasoning you want to remember."
          />

          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Final solution"
            value={solution}
            onChange={(event) => setSolution(event.target.value)}
            helperText="Key code shape or algorithm outline."
          />

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            helperText="Edge cases, mistakes, or reminders for the next attempt."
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
          Save details
        </Button>
      </DialogActions>
    </Dialog>
  );
}
