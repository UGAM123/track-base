import { Chip } from '@mui/material';

import { ADVANCED_DIFFICULTY_LABELS, ADVANCED_STATUS_LABELS } from '../constants';

import type { AdvancedDifficulty, AdvancedProblemStatus } from '../types';

const statusColors: Record<
  AdvancedProblemStatus,
  { color: 'default' | 'primary' | 'success' | 'warning'; variant: 'outlined' | 'filled' }
> = {
  not_started: { color: 'default', variant: 'outlined' },
  attempted: { color: 'primary', variant: 'outlined' },
  solved: { color: 'success', variant: 'filled' },
  needs_revision: { color: 'warning', variant: 'outlined' },
};

const difficultyColors: Record<
  AdvancedDifficulty,
  { color: 'primary' | 'warning' | 'error'; variant: 'outlined' | 'filled' }
> = {
  advanced: { color: 'primary', variant: 'outlined' },
  very_advanced: { color: 'warning', variant: 'filled' },
  expert: { color: 'error', variant: 'filled' },
};

export function AdvancedStatusChip({ status }: { status: AdvancedProblemStatus }) {
  const style = statusColors[status];

  return (
    <Chip
      label={ADVANCED_STATUS_LABELS[status]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}

export function AdvancedDifficultyChip({ difficulty }: { difficulty: AdvancedDifficulty }) {
  const style = difficultyColors[difficulty];

  return (
    <Chip
      label={ADVANCED_DIFFICULTY_LABELS[difficulty]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}
