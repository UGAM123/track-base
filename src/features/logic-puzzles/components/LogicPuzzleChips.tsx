import { Chip } from '@mui/material';

import {
  LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS,
  LOGIC_PUZZLE_DIFFICULTY_LABELS,
  LOGIC_PUZZLE_PROVENANCE_LABELS,
  LOGIC_PUZZLE_STATUS_LABELS,
} from '../constants';

import type {
  LogicPuzzleAttemptOutcome,
  LogicPuzzleDifficulty,
  LogicPuzzleProvenance,
  LogicPuzzleStatus,
} from '../types';

const statusStyles: Record<
  LogicPuzzleStatus,
  { color: 'default' | 'primary' | 'success' | 'warning'; variant: 'outlined' | 'filled' }
> = {
  not_started: { color: 'default', variant: 'outlined' },
  attempted: { color: 'primary', variant: 'outlined' },
  solved: { color: 'success', variant: 'filled' },
  needs_revision: { color: 'warning', variant: 'outlined' },
};

const difficultyStyles: Record<
  LogicPuzzleDifficulty,
  { color: 'success' | 'primary' | 'warning' | 'error'; variant: 'outlined' | 'filled' }
> = {
  beginner: { color: 'success', variant: 'outlined' },
  intermediate: { color: 'primary', variant: 'outlined' },
  advanced: { color: 'warning', variant: 'filled' },
  expert: { color: 'error', variant: 'filled' },
};

export function LogicStatusChip({ status }: { status: LogicPuzzleStatus }) {
  const style = statusStyles[status];

  return (
    <Chip
      label={LOGIC_PUZZLE_STATUS_LABELS[status]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}

export function LogicAttemptOutcomeChip({ outcome }: { outcome: LogicPuzzleAttemptOutcome }) {
  const style = statusStyles[outcome];

  return (
    <Chip
      label={LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS[outcome]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}

export function LogicDifficultyChip({ difficulty }: { difficulty: LogicPuzzleDifficulty }) {
  const style = difficultyStyles[difficulty];

  return (
    <Chip
      label={LOGIC_PUZZLE_DIFFICULTY_LABELS[difficulty]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}

export function LogicProvenanceChip({ provenance }: { provenance: LogicPuzzleProvenance }) {
  return (
    <Chip
      label={LOGIC_PUZZLE_PROVENANCE_LABELS[provenance]}
      size="small"
      variant="outlined"
      sx={{ height: 22, fontSize: '0.6875rem' }}
    />
  );
}

export function LogicCorrectnessChip({ isCorrect }: { isCorrect: boolean | null }) {
  if (isCorrect === null) {
    return (
      <Chip
        label="Self-eval pending"
        size="small"
        variant="outlined"
        sx={{ height: 22, fontSize: '0.6875rem' }}
      />
    );
  }

  return (
    <Chip
      label={isCorrect ? 'Correct' : 'Incorrect'}
      size="small"
      color={isCorrect ? 'success' : 'error'}
      variant="outlined"
      sx={{ height: 22, fontSize: '0.6875rem' }}
    />
  );
}
