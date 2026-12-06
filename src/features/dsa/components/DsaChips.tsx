import { Chip } from '@mui/material';

import { DSA_DIFFICULTY_LABELS, DSA_STATUS_LABELS } from '../constants';

import type { DsaDifficulty, DsaProblemStatus } from '../types';

const statusColors: Record<
  DsaProblemStatus,
  { color: 'default' | 'primary' | 'success' | 'warning'; variant: 'outlined' | 'filled' }
> = {
  not_started: { color: 'default', variant: 'outlined' },
  attempted: { color: 'primary', variant: 'outlined' },
  solved: { color: 'success', variant: 'filled' },
  needs_revision: { color: 'warning', variant: 'outlined' },
};

const difficultyColors: Record<
  DsaDifficulty,
  { color: 'success' | 'warning' | 'error'; variant: 'outlined' | 'filled' }
> = {
  easy: { color: 'success', variant: 'outlined' },
  medium: { color: 'warning', variant: 'outlined' },
  hard: { color: 'error', variant: 'outlined' },
};

export function DsaStatusChip({ status }: { status: DsaProblemStatus }) {
  const style = statusColors[status];

  return (
    <Chip
      label={DSA_STATUS_LABELS[status]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}

export function DsaDifficultyChip({ difficulty }: { difficulty: DsaDifficulty }) {
  const style = difficultyColors[difficulty];

  return (
    <Chip
      label={DSA_DIFFICULTY_LABELS[difficulty]}
      size="small"
      color={style.color}
      variant={style.variant}
      sx={{ height: 24 }}
    />
  );
}
