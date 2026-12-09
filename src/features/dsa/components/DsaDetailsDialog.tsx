import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import type { DsaProgress, DsaProgressPatch } from '../types';

interface DsaDetailsDialogProps {
  open: boolean;
  progress: DsaProgress;
  onClose: () => void;
  onSubmit: (patch: DsaProgressPatch) => Promise<void>;
}

export function DsaDetailsDialog({ open, progress, onClose, onSubmit }: DsaDetailsDialogProps) {
  const [notes, setNotes] = useState(progress.notes);
  const [approach, setApproach] = useState(progress.approach);
  const [timeComplexity, setTimeComplexity] = useState(progress.timeComplexity);
  const [spaceComplexity, setSpaceComplexity] = useState(progress.spaceComplexity);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNotes(progress.notes);
      setApproach(progress.approach);
      setTimeComplexity(progress.timeComplexity);
      setSpaceComplexity(progress.spaceComplexity);
      setError(null);
      setSubmitting(false);
    }
  }, [open, progress.notes, progress.approach, progress.timeComplexity, progress.spaceComplexity]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        notes: notes.trim(),
        approach: approach.trim(),
        timeComplexity: timeComplexity.trim(),
        spaceComplexity: spaceComplexity.trim(),
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save problem notes.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edit problem notes</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            fullWidth
            multiline
            minRows={5}
            label="Notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            helperText="Edge cases, mistakes, or reminders for the next attempt."
          />

          <TextField
            fullWidth
            multiline
            minRows={5}
            label="Approach"
            value={approach}
            onChange={(event) => setApproach(event.target.value)}
            helperText="The pattern and reasoning you want to remember."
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
              placeholder="O(1)"
              value={spaceComplexity}
              onChange={(event) => setSpaceComplexity(event.target.value)}
            />
          </div>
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
          Save notes
        </Button>
      </DialogActions>
    </Dialog>
  );
}
