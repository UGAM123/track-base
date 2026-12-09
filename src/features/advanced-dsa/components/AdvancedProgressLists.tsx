import { ProgressBar } from '@/components/ui/ProgressBar';

import { ADVANCED_DIFFICULTY_LABELS } from '../constants';

import type {
  AdvancedCategoryProgress,
  AdvancedDifficultyProgress,
  AdvancedPlatformProgress,
} from '../types';

const difficultyTone = {
  advanced: 'brand',
  very_advanced: 'warning',
  expert: 'danger',
} as const;

export function AdvancedCategoryProgressList({ items }: { items: AdvancedCategoryProgress[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">No categories are available yet.</p>;
  }

  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <ProgressBar
          key={item.category.id}
          label={item.category.title}
          value={item.percent}
          helper={`${item.solved} of ${item.total} solved${
            item.needsRevision > 0 ? ` · ${item.needsRevision} need revision` : ''
          }`}
        />
      ))}
    </div>
  );
}

export function AdvancedDifficultyProgressList({ items }: { items: AdvancedDifficultyProgress[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <ProgressBar
          key={item.difficulty}
          label={ADVANCED_DIFFICULTY_LABELS[item.difficulty]}
          value={item.percent}
          tone={difficultyTone[item.difficulty]}
          helper={`${item.solved} of ${item.total} solved`}
        />
      ))}
    </div>
  );
}

export function AdvancedPlatformProgressList({ items }: { items: AdvancedPlatformProgress[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <ProgressBar
          key={item.platform}
          label={item.platform}
          value={item.percent}
          helper={`${item.solved} of ${item.total} solved`}
        />
      ))}
    </div>
  );
}
