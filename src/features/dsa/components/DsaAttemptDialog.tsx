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

import { DSA_ATTEMPT_OUTCOME_LABELS } from '../constants';

import type { DsaAttemptOutcome } from '../types';

interface DsaAttemptDialogProps {
  open: boolean;
  problemTitle: string;
  onClose: () => void;
  onSubmit: (outcome: DsaAttemptOutcome, notes: string) => Promise<void>;
}

const attemptOutcomes: DsaAttemptOutcome[] = ['attempted', 'solved', 'needs_revision'];

export function DsaAttemptDialog({ open, problemTitle, onClose, onSubmit }: DsaAttemptDialogProps) {
  const [outcome, setOutcome] = useState<DsaAttemptOutcome>('attempted');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOutcome('attempted');
      setNotes('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(outcome, notes.trim());
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not log this attempt.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Log an attempt</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <p className="text-sm text-muted">
            Recording an attempt for <span className="font-medium text-ink">{problemTitle}</span>.
          </p>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            size="small"
            label="Outcome"
            value={outcome}
            onChange={(event) => setOutcome(event.target.value as DsaAttemptOutcome)}
          >
            {attemptOutcomes.map((item) => (
              <MenuItem key={item} value={item}>
                {DSA_ATTEMPT_OUTCOME_LABELS[item]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Attempt notes (optional)"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            helperText={
              outcome === 'solved'
                ? 'Solving schedules the first revision automatically.'
                : 'What worked, what got stuck, or what to try next.'
            }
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
