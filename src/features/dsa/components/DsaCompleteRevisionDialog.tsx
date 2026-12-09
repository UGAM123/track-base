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

import { DSA_REVISION_OUTCOMES, DSA_REVISION_OUTCOME_LABELS } from '../constants';

import type { DsaRevisionOutcome } from '../types';

interface DsaCompleteRevisionDialogProps {
  open: boolean;
  problemTitle: string;
  onClose: () => void;
  onSubmit: (outcome: DsaRevisionOutcome, notes: string) => Promise<void>;
}

export function DsaCompleteRevisionDialog({
  open,
  problemTitle,
  onClose,
  onSubmit,
}: DsaCompleteRevisionDialogProps) {
  const [outcome, setOutcome] = useState<DsaRevisionOutcome>('good');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOutcome('good');
      setNotes('');
      setSubmitting(false);
      setError(null);
    }
  }, [open]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(outcome, notes.trim());
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not complete this revision.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Complete revision</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <p className="text-sm text-muted">
            How did <span className="font-medium text-ink">{problemTitle}</span> feel this time?
          </p>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            fullWidth
            size="small"
            label="Outcome"
            value={outcome}
            onChange={(event) => setOutcome(event.target.value as DsaRevisionOutcome)}
            helperText="Good advances one interval, easy advances two, and again or hard repeat this interval."
          >
            {DSA_REVISION_OUTCOMES.map((item) => (
              <MenuItem key={item} value={item}>
                {DSA_REVISION_OUTCOME_LABELS[item]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Revision notes (optional)"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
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
          Complete revision
        </Button>
      </DialogActions>
    </Dialog>
  );
}
