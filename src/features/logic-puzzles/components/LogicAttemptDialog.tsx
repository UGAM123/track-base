import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
} from '@mui/material';

import { getErrorMessage } from '@/lib/errors';

import { LOGIC_PUZZLE_ATTEMPT_OUTCOMES, LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS } from '../constants';
import { computeEffectiveHintsUsed, evaluatePuzzleAnswer } from '../lib/hints';

import type { FormEvent } from 'react';
import type { LogicPuzzleAttemptInput, LogicPuzzleAttemptOutcome } from '../types';

interface LogicAttemptDialogProps {
  open: boolean;
  puzzleTitle: string;
  canonicalAnswer: string;
  acceptedAnswers: string[];
  hintsRevealed: number;
  solutionRevealed: boolean;
  initial?: Partial<LogicPuzzleAttemptInput>;
  onClose: () => void;
  onSubmit: (input: LogicPuzzleAttemptInput) => Promise<void>;
}

type CorrectnessChoice = 'ungraded' | 'correct' | 'incorrect';

export function LogicAttemptDialog({
  open,
  puzzleTitle,
  canonicalAnswer,
  acceptedAnswers,
  hintsRevealed,
  solutionRevealed,
  initial,
  onClose,
  onSubmit,
}: LogicAttemptDialogProps) {
  const [outcome, setOutcome] = useState<LogicPuzzleAttemptOutcome>('solved');
  const [reasoning, setReasoning] = useState('');
  const [submittedAnswer, setSubmittedAnswer] = useState('');
  const [correctness, setCorrectness] = useState<CorrectnessChoice>('correct');
  const [hintsUsed, setHintsUsed] = useState('0');
  const [timeSpent, setTimeSpent] = useState('');
  const [solvedIndependently, setSolvedIndependently] = useState(true);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const defaultHints = computeEffectiveHintsUsed(initial?.hintsUsed ?? 0, hintsRevealed);
    const defaultIndependent =
      initial?.solvedIndependently !== undefined
        ? initial.solvedIndependently
        : defaultHints === 0 && !solutionRevealed;

    setOutcome(initial?.outcome ?? 'solved');
    setReasoning(initial?.reasoning ?? '');
    setSubmittedAnswer(initial?.submittedAnswer ?? '');
    setCorrectness(
      initial?.isCorrect === true
        ? 'correct'
        : initial?.isCorrect === false
          ? 'incorrect'
          : 'ungraded',
    );
    setHintsUsed(String(defaultHints));
    setTimeSpent(initial?.timeSpentMinutes != null ? String(initial.timeSpentMinutes) : '');
    setSolvedIndependently(defaultIndependent);
    setNotes(initial?.notes ?? '');
    setError(null);
  }, [open, initial, hintsRevealed, solutionRevealed]);

  const answerCheck = evaluatePuzzleAnswer(submittedAnswer, canonicalAnswer, acceptedAnswers);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!reasoning.trim()) {
      setError('Record your reasoning and approach so you can review how you solved or got stuck.');
      return;
    }

    const parsedHints = Number(hintsUsed || '0');
    if (!Number.isInteger(parsedHints) || parsedHints < 0 || parsedHints > 50) {
      setError('Hints used must be a whole number between 0 and 50.');
      return;
    }

    let parsedMinutes: number | null = null;
    if (timeSpent.trim()) {
      const num = Number(timeSpent.trim());
      if (!Number.isInteger(num) || num < 0 || num > 10000) {
        setError('Time spent must be a whole number of minutes.');
        return;
      }
      parsedMinutes = num;
    }

    setSaving(true);
    setError(null);

    try {
      await onSubmit({
        outcome,
        reasoning: reasoning.trim(),
        submittedAnswer: submittedAnswer.trim(),
        isCorrect: correctness === 'correct' ? true : correctness === 'incorrect' ? false : null,
        hintsUsed: computeEffectiveHintsUsed(parsedHints, hintsRevealed),
        timeSpentMinutes: parsedMinutes,
        solvedIndependently,
        notes: notes.trim(),
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Could not save this attempt.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
      <form onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>Log reasoning attempt · {puzzleTitle}</DialogTitle>
        <DialogContent dividers>
          <div className="flex flex-col gap-4 pt-1">
            {error && <Alert severity="error">{error}</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                select
                label="Outcome / status"
                size="small"
                fullWidth
                value={outcome}
                onChange={(event) => {
                  const next = event.target.value as LogicPuzzleAttemptOutcome;
                  setOutcome(next);
                  if (next === 'solved' && correctness === 'ungraded') {
                    setCorrectness('correct');
                  }
                }}
              >
                {LOGIC_PUZZLE_ATTEMPT_OUTCOMES.map((option) => (
                  <MenuItem key={option} value={option}>
                    {LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS[option]}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Self-evaluation / correctness"
                size="small"
                fullWidth
                value={correctness}
                onChange={(event) => setCorrectness(event.target.value as CorrectnessChoice)}
              >
                <MenuItem value="correct">Correct answer & valid deduction</MenuItem>
                <MenuItem value="incorrect">Incorrect or flawed reasoning</MenuItem>
                <MenuItem value="ungraded">In progress / not evaluated yet</MenuItem>
              </TextField>
            </div>

            <TextField
              label="Reasoning & deduction process"
              placeholder="Outline your key invariant, elimination steps, cases tested, or where you hit a wall..."
              multiline
              minRows={4}
              required
              fullWidth
              value={reasoning}
              onChange={(event) => setReasoning(event.target.value)}
            />

            <TextField
              label="Final answer"
              placeholder="Your conclusion or numerical/logical result"
              size="small"
              fullWidth
              value={submittedAnswer}
              onChange={(event) => setSubmittedAnswer(event.target.value)}
              helperText={
                answerCheck === 'matched'
                  ? 'Matches expected answer key! Confirm your reasoning proof is sound too.'
                  : submittedAnswer.trim()
                    ? 'Compare your proof against the explanation or self-evaluate correctness above.'
                    : 'Optional if logging an unfinished attempt.'
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Hints used"
                type="number"
                size="small"
                fullWidth
                value={hintsUsed}
                onChange={(event) => setHintsUsed(event.target.value)}
                helperText={
                  hintsRevealed > 0
                    ? `${hintsRevealed} progressive hint(s) unlocked on this puzzle.`
                    : '0 if solved without hints.'
                }
              />

              <TextField
                label="Time spent (minutes)"
                type="number"
                size="small"
                fullWidth
                placeholder="e.g. 15"
                value={timeSpent}
                onChange={(event) => setTimeSpent(event.target.value)}
              />
            </div>

            <FormControlLabel
              control={
                <Switch
                  checked={solvedIndependently}
                  onChange={(event) => setSolvedIndependently(event.target.checked)}
                />
              }
              label="Solved independently (without hints or viewing the solution first)"
            />

            <TextField
              label="Notes & lessons learned"
              placeholder="What mental model, heuristic, or mistake will help you on similar puzzles?"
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
            {saving ? 'Saving…' : 'Save attempt'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
