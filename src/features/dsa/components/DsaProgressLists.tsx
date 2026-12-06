import { ProgressBar } from '@/components/ui/ProgressBar';

import type { DsaDifficultyProgress, DsaTopicProgress } from '../types';

const difficultyTone = {
  easy: 'success',
  medium: 'warning',
  hard: 'danger',
} as const;

export function DsaTopicProgressList({ items }: { items: DsaTopicProgress[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">No topics are available yet.</p>;
  }

  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <ProgressBar
          key={item.topic.id}
          label={item.topic.title}
          value={item.percent}
          helper={`${item.solved} of ${item.total} solved${
            item.needsRevision > 0 ? ` · ${item.needsRevision} need revision` : ''
          }`}
        />
      ))}
    </div>
  );
}

export function DsaDifficultyProgressList({ items }: { items: DsaDifficultyProgress[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <ProgressBar
          key={item.difficulty}
          label={item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1)}
          value={item.percent}
          tone={difficultyTone[item.difficulty]}
          helper={`${item.solved} of ${item.total} solved`}
        />
      ))}
    </div>
  );
}
