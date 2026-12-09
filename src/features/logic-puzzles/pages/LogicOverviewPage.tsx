import { useMemo } from 'react';
import {
  ArrowForwardRounded,
  AutoAwesomeRounded,
  CheckCircleRounded,
  ExtensionRounded,
  PendingActionsRounded,
  ReplayRounded,
} from '@mui/icons-material';
import { Alert, Button, Chip, Link as MuiLink } from '@mui/material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { formatDateTime } from '@/lib/format';

import {
  LogicAttemptOutcomeChip,
  LogicDifficultyChip,
  LogicStatusChip,
} from '../components/LogicPuzzleChips';
import { LOGIC_PUZZLE_DIFFICULTY_LABELS, LOGIC_PUZZLE_ROUTES } from '../constants';
import {
  buildPuzzleViews,
  calculatePuzzleProgress,
  getCategoryProgressList,
  getDifficultyProgressList,
  getRecommendedNextPuzzles,
} from '../lib/progress';
import { useLogicPuzzleStore } from '../store';

export function LogicOverviewPage() {
  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);
  const trackerId = useLogicPuzzleStore((state) => state.trackerId);

  const views = useMemo(
    () => buildPuzzleViews(categories, puzzles, trackerId ?? '', progress, revisions, attempts),
    [categories, puzzles, trackerId, progress, revisions, attempts],
  );
  const puzzlesById = useMemo(
    () => new Map(puzzles.map((puzzle) => [puzzle.id, puzzle])),
    [puzzles],
  );

  const totals = useMemo(
    () =>
      calculatePuzzleProgress(
        puzzles.map((puzzle) => puzzle.id),
        progress,
      ),
    [puzzles, progress],
  );

  const categoryProgress = useMemo(
    () => getCategoryProgressList(categories, puzzles, progress),
    [categories, puzzles, progress],
  );

  const difficultyProgress = useMemo(
    () => getDifficultyProgressList(puzzles, progress),
    [puzzles, progress],
  );

  const recommended = useMemo(
    () => getRecommendedNextPuzzles(views, categoryProgress, 4),
    [views, categoryProgress],
  );

  const recentAttempts = useMemo(() => attempts.slice(0, 5), [attempts]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Logical reasoning dashboard"
        title="Overview"
        description="Track deductive reasoning, lateral thinking, progressive hint usage, and structured proofs independently from your coding trackers."
        actions={
          <>
            <Button
              component={Link}
              to={LOGIC_PUZZLE_ROUTES.puzzles}
              variant="contained"
              size="small"
              endIcon={<ArrowForwardRounded fontSize="small" />}
            >
              Browse puzzles
            </Button>
            <Button
              component={Link}
              to={LOGIC_PUZZLE_ROUTES.revisions}
              variant="outlined"
              size="small"
            >
              Revisions
            </Button>
          </>
        }
      />

      {attempts.length === 0 && (
        <Alert severity="info">
          Welcome to your Logic Puzzle Tracker! Pick a beginner puzzle below, write down your
          deduction before revealing the answer, and log your first attempt.{' '}
          <MuiLink component={Link} to={LOGIC_PUZZLE_ROUTES.puzzles} sx={{ fontWeight: 600 }}>
            Explore the puzzle library
          </MuiLink>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total puzzles"
          value={totals.total}
          hint={`${categories.length} reasoning categories · ${totals.notStarted} not started`}
          icon={<ExtensionRounded fontSize="small" />}
          tone="neutral"
        />
        <StatCard
          label="Solved puzzles"
          value={totals.solved}
          hint={`${totals.solvedPercent}% completion across library`}
          icon={<CheckCircleRounded fontSize="small" />}
          tone="success"
        />
        <StatCard
          label="Attempted"
          value={totals.attempted}
          hint={`${totals.engagedPercent}% of puzzles engaged overall`}
          icon={<PendingActionsRounded fontSize="small" />}
          tone="brand"
        />
        <StatCard
          label="Needs revision"
          value={totals.needsRevision}
          hint={
            totals.needsRevision > 0
              ? 'Flagged for another independent reasoning pass'
              : 'No puzzles currently flagged for retry'
          }
          icon={<ReplayRounded fontSize="small" />}
          tone={totals.needsRevision > 0 ? 'warning' : 'neutral'}
        />
      </div>

      <SectionCard
        title="Overall completion"
        description={`${totals.solved} of ${totals.total} puzzles solved (${totals.solvedPercent}%).`}
      >
        <ProgressBar
          label="Library mastery"
          value={totals.solvedPercent}
          tone="success"
          helper={`${totals.solved} solved · ${totals.attempted} attempted · ${totals.needsRevision} need revision · ${totals.notStarted} not started`}
        />
      </SectionCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <SectionCard
          title="Progress by category"
          description="Reasoning coverage across all configured categories. Multi-category puzzles count in each linked domain."
          action={
            <Button
              component={Link}
              to={LOGIC_PUZZLE_ROUTES.categories}
              size="small"
              color="inherit"
            >
              View categories
            </Button>
          }
        >
          {categoryProgress.length === 0 ? (
            <EmptyState
              title="No categories loaded"
              description="Apply the Logic Puzzle seed migration to populate the initial categories."
            />
          ) : (
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {categoryProgress.map((category) => (
                <ProgressBar
                  key={category.categoryId}
                  label={category.title}
                  value={category.solvedPercent}
                  helper={`${category.solved} of ${category.total} solved${
                    category.needsRevision > 0 ? ` · ${category.needsRevision} need revision` : ''
                  }`}
                />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Progress by difficulty"
          description="Balance across Beginner, Intermediate, Advanced, and Expert reasoning."
        >
          <div className="space-y-4">
            {difficultyProgress.map((band) => (
              <ProgressBar
                key={band.difficulty}
                label={LOGIC_PUZZLE_DIFFICULTY_LABELS[band.difficulty]}
                value={band.solvedPercent}
                tone={
                  band.difficulty === 'beginner'
                    ? 'success'
                    : band.difficulty === 'expert'
                      ? 'warning'
                      : 'brand'
                }
                helper={`${band.solved} of ${band.total} solved${
                  band.attempted + band.needsRevision > 0
                    ? ` · ${band.attempted + band.needsRevision} in progress`
                    : ''
                }`}
              />
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Recommended next puzzles"
          description="Prioritizes puzzles needing revision, open attempts, and under-practiced reasoning categories."
          action={<AutoAwesomeRounded fontSize="small" className="text-brand-strong" />}
        >
          {recommended.length === 0 ? (
            <EmptyState
              title="Every puzzle is solved!"
              description="Add a custom puzzle or review your spaced-repetition queue to keep reasoning sharp."
            />
          ) : (
            <div className="space-y-3">
              {recommended.map((puzzle) => {
                const reason =
                  puzzle.progress.status === 'needs_revision'
                    ? 'Flagged for revision retry'
                    : puzzle.progress.status === 'attempted'
                      ? 'Continue unfinished deduction'
                      : `Build ${puzzle.primaryCategoryTitle}`;

                return (
                  <Link
                    key={puzzle.id}
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${puzzle.id}`}
                    className="group block rounded-xl border border-line bg-elevated/40 p-3.5 transition-colors hover:border-line-strong hover:bg-elevated"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <LogicDifficultyChip difficulty={puzzle.difficulty} />
                        <LogicStatusChip status={puzzle.progress.status} />
                      </div>
                      <span className="text-[11px] font-medium text-brand-strong">{reason}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-ink group-hover:text-brand-strong">
                      {puzzle.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                      {puzzle.summary || puzzle.statement}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-subtle">
                      <span>{puzzle.primaryCategoryTitle}</span>
                      {puzzle.estimatedMinutes && <span>· ~{puzzle.estimatedMinutes} min</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent attempts"
          description="Your latest recorded reasoning sessions."
          action={
            <Button component={Link} to={LOGIC_PUZZLE_ROUTES.attempts} size="small" color="inherit">
              All attempts
            </Button>
          }
        >
          {recentAttempts.length === 0 ? (
            <EmptyState
              title="No attempts logged yet"
              description="Open any puzzle, work through your reasoning, and record an attempt to populate your log."
            />
          ) : (
            <div className="space-y-3">
              {recentAttempts.map((attempt) => {
                const puzzle = puzzlesById.get(attempt.puzzleId);
                return (
                  <Link
                    key={attempt.id}
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${attempt.puzzleId}`}
                    className="block rounded-xl border border-line bg-elevated/40 p-3.5 transition-colors hover:border-line-strong hover:bg-elevated"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {puzzle?.title ?? 'Logic puzzle'}
                      </p>
                      <LogicAttemptOutcomeChip outcome={attempt.outcome} />
                    </div>
                    {attempt.reasoning && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">
                        {attempt.reasoning}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-subtle">
                      <span>{formatDateTime(attempt.attemptedAt)}</span>
                      <span>· {attempt.hintsUsed} hints</span>
                      {attempt.timeSpentMinutes !== null && (
                        <span>· {attempt.timeSpentMinutes} min</span>
                      )}
                      {attempt.solvedIndependently && (
                        <Chip
                          label="Independent"
                          size="small"
                          color="success"
                          variant="outlined"
                          sx={{ height: 20, fontSize: '0.65rem' }}
                        />
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
