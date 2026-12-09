import { useMemo, useState } from 'react';
import {
  ArrowForwardRounded,
  EventAvailableRounded,
  EventBusyRounded,
  ReplayRounded,
  ScheduleRounded,
  SettingsRounded,
  TodayRounded,
} from '@mui/icons-material';
import { Button, Chip } from '@mui/material';
import { Link } from 'react-router-dom';

import { useToastStore } from '@/components/feedback/toast-store';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { formatDateTime } from '@/lib/format';

import { LogicDifficultyChip } from '../components/LogicPuzzleChips';
import {
  LogicCompleteRevisionDialog,
  LogicIntervalSettingsDialog,
  LogicNewRevisionDialog,
  LogicScheduleRevisionDialog,
} from '../components/LogicRevisionDialogs';
import { LOGIC_PUZZLE_REVISION_OUTCOME_LABELS, LOGIC_PUZZLE_ROUTES } from '../constants';
import { buildPuzzleViews, getPuzzlesNeedingRevision } from '../lib/progress';
import { classifyRevision } from '../lib/revision-schedule';
import { useLogicPuzzleStore } from '../store';

import type { LogicPuzzleRevision, LogicPuzzleRevisionOutcome } from '../types';

const bucketChipColor = {
  overdue: 'warning' as const,
  today: 'primary' as const,
  upcoming: 'success' as const,
};

const bucketLabel = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
};

export function LogicRevisionsPage() {
  const showToast = useToastStore((state) => state.show);

  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);
  const settings = useLogicPuzzleStore((state) => state.settings);
  const trackerId = useLogicPuzzleStore((state) => state.trackerId);

  const scheduleRevision = useLogicPuzzleStore((state) => state.scheduleRevision);
  const completeRevision = useLogicPuzzleStore((state) => state.completeRevision);
  const rescheduleRevision = useLogicPuzzleStore((state) => state.rescheduleRevision);
  const saveSettings = useLogicPuzzleStore((state) => state.saveSettings);

  const [newOpen, setNewOpen] = useState(false);
  const [intervalsOpen, setIntervalsOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] = useState<LogicPuzzleRevision | null>(null);
  const [rescheduleMode, setRescheduleMode] = useState(false);

  const views = useMemo(
    () => buildPuzzleViews(categories, puzzles, trackerId ?? '', progress, revisions, attempts),
    [categories, puzzles, trackerId, progress, revisions, attempts],
  );

  const puzzleTitles = useMemo(() => new Map(views.map((view) => [view.id, view.title])), [views]);

  const needsRevisionPuzzles = useMemo(() => getPuzzlesNeedingRevision(views), [views]);

  const scheduled = useMemo(
    () =>
      revisions
        .filter((rev) => rev.status === 'scheduled')
        .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()),
    [revisions],
  );

  const history = useMemo(
    () =>
      revisions
        .filter((rev) => rev.status !== 'scheduled')
        .sort(
          (a, b) =>
            new Date(b.completedAt ?? b.createdAt).getTime() -
            new Date(a.completedAt ?? a.createdAt).getTime(),
        ),
    [revisions],
  );

  const buckets = useMemo(() => {
    const counts = { overdue: 0, today: 0, upcoming: 0 };
    for (const rev of scheduled) {
      counts[classifyRevision(rev.dueAt)] += 1;
    }
    return counts;
  }, [scheduled]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Retry & retention"
        title="Revisions"
        description="Revisit puzzles you struggled with to solve them cleanly without hints, and review solved deductions on a spaced schedule."
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<SettingsRounded fontSize="small" />}
              onClick={() => setIntervalsOpen(true)}
            >
              Intervals
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<ScheduleRounded fontSize="small" />}
              disabled={views.length === 0}
              onClick={() => setNewOpen(true)}
            >
              Schedule review
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Needs another attempt"
          value={needsRevisionPuzzles.length}
          tone={needsRevisionPuzzles.length > 0 ? 'warning' : 'neutral'}
          icon={<ReplayRounded fontSize="small" />}
          hint="Flagged as Needs Revision"
        />
        <StatCard
          label="Overdue reviews"
          value={buckets.overdue}
          tone={buckets.overdue > 0 ? 'warning' : 'neutral'}
          icon={<EventBusyRounded fontSize="small" />}
          hint="Past scheduled review date"
        />
        <StatCard
          label="Due today"
          value={buckets.today}
          tone="brand"
          icon={<TodayRounded fontSize="small" />}
          hint="Ready for recall check today"
        />
        <StatCard
          label="Upcoming"
          value={buckets.upcoming}
          tone="success"
          icon={<EventAvailableRounded fontSize="small" />}
          hint="Scheduled for future dates"
        />
      </div>

      {/* Dedicated Revision Section for Struggled Puzzles */}
      <SectionCard
        title="Puzzles needing another attempt"
        description="Puzzles currently marked Needs Revision—re-solve these from scratch without peeking at hints or solutions."
      >
        {needsRevisionPuzzles.length === 0 ? (
          <EmptyState
            title="No puzzles flagged for retry"
            description="When a puzzle trips you up or requires hints, mark it as Needs Revision so it stays queued here for a clean second pass."
          />
        ) : (
          <div className="space-y-3">
            {needsRevisionPuzzles.map((puzzle) => (
              <div
                key={puzzle.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-warning/25 bg-warning/5 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${puzzle.id}`}
                      className="text-sm font-semibold text-ink hover:text-brand-strong"
                    >
                      {puzzle.title}
                    </Link>
                    <LogicDifficultyChip difficulty={puzzle.difficulty} />
                    <Chip
                      label={puzzle.primaryCategoryTitle}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.6875rem' }}
                    />
                  </div>
                  <p className="text-xs text-muted">
                    {puzzle.attemptCount} {puzzle.attemptCount === 1 ? 'attempt' : 'attempts'} ·{' '}
                    {puzzle.progress.hintsUsed} hints used
                    {puzzle.progress.lastAttemptedAt
                      ? ` · last tried ${formatDateTime(puzzle.progress.lastAttemptedAt)}`
                      : ''}
                  </p>
                  {puzzle.progress.notes && (
                    <p className="line-clamp-2 text-xs text-subtle">
                      Note: {puzzle.progress.notes}
                    </p>
                  )}
                </div>

                <Button
                  component={Link}
                  to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${puzzle.id}`}
                  size="small"
                  variant="contained"
                  endIcon={<ArrowForwardRounded fontSize="small" />}
                  sx={{ flexShrink: 0 }}
                >
                  Retry puzzle
                </Button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Spaced Repetition Queue */}
      <SectionCard
        title="Scheduled spaced-repetition reviews"
        description="Active reviews for solved puzzles, ordered by due date."
      >
        {scheduled.length === 0 ? (
          <EmptyState
            title="No spaced reviews scheduled"
            description="Solving a puzzle automatically schedules its first spaced review, or you can schedule one manually."
          />
        ) : (
          <div className="space-y-3">
            {scheduled.map((rev) => {
              const bucket = classifyRevision(rev.dueAt);
              return (
                <div
                  key={rev.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-elevated/40 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${rev.puzzleId}`}
                        className="text-sm font-semibold text-ink hover:text-brand-strong"
                      >
                        {puzzleTitles.get(rev.puzzleId) ?? 'Logic Puzzle'}
                      </Link>
                      <Chip
                        label={bucketLabel[bucket]}
                        color={bucketChipColor[bucket]}
                        size="small"
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.6875rem' }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Due {formatDateTime(rev.dueAt)} · Step {rev.intervalIndex + 1} (
                      {rev.intervalDays}d interval)
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        setSelectedRevision(rev);
                        setRescheduleMode(false);
                      }}
                    >
                      Complete
                    </Button>
                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => {
                        setSelectedRevision(rev);
                        setRescheduleMode(true);
                      }}
                    >
                      Reschedule
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Revision History */}
      <SectionCard
        title="Completed & skipped reviews"
        description="Historical log of completed spaced-repetition sessions."
      >
        {history.length === 0 ? (
          <EmptyState
            title="No review history yet"
            description="Completed reviews will appear here so you can track long-term recall."
          />
        ) : (
          <div className="space-y-2.5">
            {history.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-elevated/30 px-4 py-3 text-xs"
              >
                <div>
                  <Link
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${rev.puzzleId}`}
                    className="font-semibold text-ink hover:text-brand-strong"
                  >
                    {puzzleTitles.get(rev.puzzleId) ?? 'Logic Puzzle'}
                  </Link>
                  {rev.notes && <p className="mt-0.5 text-muted">{rev.notes}</p>}
                </div>
                <div className="flex items-center gap-2 text-subtle">
                  <span>
                    {rev.status === 'skipped'
                      ? 'Skipped'
                      : `Outcome: ${
                          rev.outcome ? LOGIC_PUZZLE_REVISION_OUTCOME_LABELS[rev.outcome] : 'Done'
                        }`}
                  </span>
                  <span>· {formatDateTime(rev.completedAt ?? rev.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <LogicNewRevisionDialog
        open={newOpen}
        puzzles={views}
        intervals={settings.revisionIntervals}
        onClose={() => setNewOpen(false)}
        onSubmit={async (puzzleId, dueAt, days, index) => {
          await scheduleRevision(puzzleId, dueAt, days, index);
          showToast('Revision scheduled.', 'success');
        }}
      />

      <LogicIntervalSettingsDialog
        open={intervalsOpen}
        intervals={settings.revisionIntervals}
        onClose={() => setIntervalsOpen(false)}
        onSubmit={async (nextIntervals) => {
          await saveSettings(nextIntervals);
          showToast('Spaced-repetition intervals updated.', 'success');
        }}
      />

      {selectedRevision && !rescheduleMode && (
        <LogicCompleteRevisionDialog
          open
          puzzleTitle={puzzleTitles.get(selectedRevision.puzzleId) ?? 'Logic Puzzle'}
          onClose={() => setSelectedRevision(null)}
          onSubmit={async (outcome: LogicPuzzleRevisionOutcome, notes: string) => {
            const plan = await completeRevision(selectedRevision, outcome, notes);
            showToast(
              plan
                ? `Review completed. Next review in ${plan.intervalDays} ${
                    plan.intervalDays === 1 ? 'day' : 'days'
                  }.`
                : 'Review completed. Revision cycle finished.',
              'success',
            );
          }}
        />
      )}

      {selectedRevision && rescheduleMode && (
        <LogicScheduleRevisionDialog
          open
          title="Reschedule revision"
          submitLabel="Reschedule"
          puzzleTitle={puzzleTitles.get(selectedRevision.puzzleId) ?? 'Logic Puzzle'}
          intervals={settings.revisionIntervals}
          initialDueAt={selectedRevision.dueAt}
          initialIntervalIndex={selectedRevision.intervalIndex}
          onClose={() => {
            setSelectedRevision(null);
            setRescheduleMode(false);
          }}
          onSubmit={async (dueAt, days, index) => {
            await rescheduleRevision(selectedRevision.id, dueAt, index);
            showToast(`Revision moved (${days}d interval).`, 'success');
          }}
        />
      )}
    </div>
  );
}
