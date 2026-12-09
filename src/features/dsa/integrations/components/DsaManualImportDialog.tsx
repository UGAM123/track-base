import { useEffect, useMemo, useState } from 'react';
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

import { parseManualImport } from '../lib/manual-import';
import { LeetCodeJsonHelpButton } from './LeetCodeJsonHelpButton';

interface DsaManualImportDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: string) => Promise<void>;
}

const EXAMPLE = `two-sum
#1 Two Sum
{ "titleSlug": "valid-parentheses", "statusDisplay": "Accepted", "timestamp": 1765000000 }`;

export function DsaManualImportDialog({ open, onClose, onSubmit }: DsaManualImportDialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValue('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const preview = useMemo(() => parseManualImport(value), [value]);
  const canSubmit = value.trim().length > 0 && preview.submissions.length > 0;

  async function handleSubmit() {
    if (!canSubmit) {
      setError(preview.errors.join(' ') || 'Paste at least one submission.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onSubmit(value);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not import those submissions.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle className="flex items-center justify-between gap-2">
        <span>Manual submission import</span>
        <LeetCodeJsonHelpButton />
      </DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-4 pt-2">
          <Alert severity="info">
            Paste accepted submissions as JSON or one problem per line. Nothing is written to your
            progress until you review and apply the imported rows.
          </Alert>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            fullWidth
            multiline
            minRows={8}
            label="Submissions"
            placeholder={EXAMPLE}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            slotProps={{ htmlInput: { spellCheck: false } }}
            helperText="Accepted formats: leetcode.com/api/problems/all/ JSON, titleSlug, #number title, or a JSON array of submission objects."
          />

          {value.trim() && (
            <div className="space-y-1 text-xs text-muted">
              <p>
                {preview.submissions.length}{' '}
                {preview.submissions.length === 1 ? 'submission' : 'submissions'} ready to review.
              </p>
              {preview.errors.slice(0, 3).map((message) => (
                <p key={message} className="text-warning">
                  {message}
                </p>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={() => void handleSubmit()}
          disabled={submitting || !canSubmit}
          variant="contained"
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          Import for review
        </Button>
      </DialogActions>
    </Dialog>
  );
}
