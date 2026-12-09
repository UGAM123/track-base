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

import {
  LOGIC_PUZZLE_DIFFICULTIES,
  LOGIC_PUZZLE_DIFFICULTY_LABELS,
  LOGIC_PUZZLE_PROVENANCE_LABELS,
  LOGIC_PUZZLE_PROVENANCE_OPTIONS,
  LOGIC_PUZZLE_TYPE_LABELS,
  LOGIC_PUZZLE_WORKSPACE_LABELS,
  LOGIC_PUZZLE_WORKSPACE_OPTIONS,
} from '../constants';

import type { FormEvent } from 'react';
import type {
  LogicPuzzleCategory,
  LogicPuzzleCreateInput,
  LogicPuzzleDifficulty,
  LogicPuzzleProvenance,
  LogicPuzzleWorkspaceType,
} from '../types';

interface LogicCreatePuzzleDialogProps {
  open: boolean;
  categories: LogicPuzzleCategory[];
  defaultProvenance?: LogicPuzzleProvenance;
  defaultCategoryId?: string;
  onClose: () => void;
  onSubmit: (input: LogicPuzzleCreateInput) => Promise<void>;
}

const PUZZLE_TYPE_KEYS = Object.keys(LOGIC_PUZZLE_TYPE_LABELS);

export function LogicCreatePuzzleDialog({
  open,
  categories,
  defaultProvenance = 'original',
  defaultCategoryId,
  onClose,
  onSubmit,
}: LogicCreatePuzzleDialogProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [statement, setStatement] = useState('');
  const [primaryCategoryId, setPrimaryCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState<LogicPuzzleDifficulty>('intermediate');
  const [puzzleType, setPuzzleType] = useState('deduction');
  const [provenance, setProvenance] = useState<LogicPuzzleProvenance>(defaultProvenance);
  const [sourcePlatform, setSourcePlatform] = useState('Personal Collection');
  const [sourceUrl, setSourceUrl] = useState('');
  const [constraintsText, setConstraintsText] = useState('');
  const [expectedFormat, setExpectedFormat] = useState('');
  const [canonicalAnswer, setCanonicalAnswer] = useState('');
  const [hintsText, setHintsText] = useState('');
  const [solutionExplanation, setSolutionExplanation] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('15');
  const [tagsText, setTagsText] = useState('');
  const [workspaceType, setWorkspaceType] = useState<LogicPuzzleWorkspaceType>('none');
  const [visualPrompt, setVisualPrompt] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle('');
    setSummary('');
    setStatement('');
    setPrimaryCategoryId(defaultCategoryId || categories[0]?.id || '');
    setDifficulty('intermediate');
    setPuzzleType('deduction');
    setProvenance(defaultProvenance);
    setSourcePlatform(
      defaultProvenance === 'external_reference' ? 'Puzzling Stack Exchange' : 'Personal Original',
    );
    setSourceUrl('');
    setConstraintsText('');
    setExpectedFormat('');
    setCanonicalAnswer('');
    setHintsText('');
    setSolutionExplanation('');
    setEstimatedMinutes('15');
    setTagsText('');
    setWorkspaceType('none');
    setVisualPrompt('');
    setError(null);
  }, [open, categories, defaultProvenance, defaultCategoryId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!primaryCategoryId) {
      setError('Select a primary category.');
      return;
    }

    let parsedMinutes: number | null = null;
    if (estimatedMinutes.trim()) {
      const value = Number(estimatedMinutes.trim());
      if (!Number.isInteger(value) || value < 1 || value > 10000) {
        setError('Estimated minutes must be a whole number.');
        return;
      }
      parsedMinutes = value;
    }

    setSaving(true);
    setError(null);

    try {
      const constraintsAssumptions = constraintsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const hints = hintsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const tags = tagsText
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);

      await onSubmit({
        title: title.trim(),
        summary: summary.trim(),
        statement: statement.trim(),
        primaryCategoryId,
        difficulty,
        puzzleType,
        provenance,
        sourcePlatform: sourcePlatform.trim() || 'Custom Entry',
        sourceUrl: sourceUrl.trim() ? sourceUrl.trim() : null,
        constraintsAssumptions,
        expectedAnswerFormat: expectedFormat.trim(),
        canonicalAnswer: canonicalAnswer.trim(),
        acceptedAnswers: canonicalAnswer.trim() ? [canonicalAnswer.trim()] : [],
        hints,
        solutionExplanation: solutionExplanation.trim(),
        estimatedMinutes: parsedMinutes,
        tags,
        workspaceType,
        visualPrompt: visualPrompt.trim() ? visualPrompt.trim() : null,
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save the custom puzzle.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Add custom logic puzzle</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Puzzle title"
                placeholder="e.g. The Blue-Eyed Islanders"
                size="small"
                required
                fullWidth
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />

              <TextField
                select
                label="Primary category"
                size="small"
                required
                fullWidth
                value={primaryCategoryId}
                onChange={(event) => setPrimaryCategoryId(event.target.value)}
              >
                {categories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {cat.title}
                  </MenuItem>
                ))}
              </TextField>
            </div>

            <TextField
              label="Short summary"
              placeholder="One-sentence overview shown in the library table"
              size="small"
              fullWidth
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
            />

            <TextField
              label="Complete puzzle statement"
              placeholder="Write the full scenario, rules, and question (or summarize your own problem framing if linking to a copyrighted external puzzle)..."
              multiline
              minRows={4}
              required
              fullWidth
              value={statement}
              onChange={(event) => setStatement(event.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                select
                label="Difficulty"
                size="small"
                fullWidth
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as LogicPuzzleDifficulty)}
              >
                {LOGIC_PUZZLE_DIFFICULTIES.map((level) => (
                  <MenuItem key={level} value={level}>
                    {LOGIC_PUZZLE_DIFFICULTY_LABELS[level]}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Puzzle type"
                size="small"
                fullWidth
                value={puzzleType}
                onChange={(event) => setPuzzleType(event.target.value)}
              >
                {PUZZLE_TYPE_KEYS.map((typeKey) => (
                  <MenuItem key={typeKey} value={typeKey}>
                    {LOGIC_PUZZLE_TYPE_LABELS[typeKey]}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Interactive workspace"
                size="small"
                fullWidth
                value={workspaceType}
                onChange={(event) =>
                  setWorkspaceType(event.target.value as LogicPuzzleWorkspaceType)
                }
              >
                {LOGIC_PUZZLE_WORKSPACE_OPTIONS.map((ws) => (
                  <MenuItem key={ws} value={ws}>
                    {LOGIC_PUZZLE_WORKSPACE_LABELS[ws]}
                  </MenuItem>
                ))}
              </TextField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                select
                label="Provenance / authorship"
                size="small"
                fullWidth
                value={provenance}
                onChange={(event) => setProvenance(event.target.value as LogicPuzzleProvenance)}
              >
                {LOGIC_PUZZLE_PROVENANCE_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {LOGIC_PUZZLE_PROVENANCE_LABELS[option]}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Source / platform label"
                placeholder="e.g. Puzzling Stack Exchange, Personal"
                size="small"
                fullWidth
                value={sourcePlatform}
                onChange={(event) => setSourcePlatform(event.target.value)}
              />

              <TextField
                label="Original source URL (optional)"
                placeholder="https://..."
                size="small"
                fullWidth
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
              />
            </div>

            <TextField
              label="Constraints & assumptions (one per line)"
              placeholder={'Everyone is a perfect logician.\nNo secret signals are allowed.'}
              multiline
              minRows={2}
              fullWidth
              value={constraintsText}
              onChange={(event) => setConstraintsText(event.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Expected answer format"
                placeholder="e.g. Integer number of days + induction base case"
                size="small"
                fullWidth
                value={expectedFormat}
                onChange={(event) => setExpectedFormat(event.target.value)}
              />

              <TextField
                label="Estimated solving time (minutes)"
                type="number"
                size="small"
                fullWidth
                value={estimatedMinutes}
                onChange={(event) => setEstimatedMinutes(event.target.value)}
              />
            </div>

            <TextField
              label="Progressive hints (one level per line, optional)"
              placeholder={
                'Hint 1: Consider N = 1 first.\nHint 2: What changes on night 1 when N = 2?'
              }
              multiline
              minRows={2}
              fullWidth
              value={hintsText}
              onChange={(event) => setHintsText(event.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Canonical answer (optional, hidden until revealed)"
                placeholder="Short final answer"
                size="small"
                fullWidth
                value={canonicalAnswer}
                onChange={(event) => setCanonicalAnswer(event.target.value)}
              />

              <TextField
                label="Tags (comma-separated)"
                placeholder="induction, common-knowledge, interview"
                size="small"
                fullWidth
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
              />
            </div>

            <TextField
              label="Solution & explanation (optional, kept hidden until revealed)"
              placeholder="Full step-by-step logical proof..."
              multiline
              minRows={3}
              fullWidth
              value={solutionExplanation}
              onChange={(event) => setSolutionExplanation(event.target.value)}
            />

            <TextField
              label="Visual diagram / ASCII representation (optional)"
              placeholder="Optional schematic diagram displayed on the puzzle page"
              multiline
              minRows={2}
              fullWidth
              value={visualPrompt}
              onChange={(event) => setVisualPrompt(event.target.value)}
            />
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Adding…' : 'Add puzzle'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
