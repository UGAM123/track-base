import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import type { FormEvent } from 'react';
import type { LogicPuzzleCategoryInput } from '../types';

interface LogicCreateCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: LogicPuzzleCategoryInput) => Promise<void>;
}

export function LogicCreateCategoryDialog({
  open,
  onClose,
  onSubmit,
}: LogicCreateCategoryDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examplesText, setExamplesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle('');
    setDescription('');
    setExamplesText('');
    setError(null);
  }, [open]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!title.trim()) {
      setError('Enter a category name.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const exampleTopics = examplesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        exampleTopics,
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not create the category.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Add custom reasoning category</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Category name"
              placeholder="e.g. Epistemic & Game Theory Puzzles"
              size="small"
              required
              fullWidth
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />

            <TextField
              label="Description"
              placeholder="What types of logical thinking or invariants belong in this category?"
              multiline
              minRows={2}
              fullWidth
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <TextField
              label="Example puzzle topics (one per line)"
              placeholder={
                'Common knowledge induction\nBackward induction games\nAuction & voting paradoxes'
              }
              multiline
              minRows={3}
              fullWidth
              value={examplesText}
              onChange={(event) => setExamplesText(event.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Creating…' : 'Create category'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
