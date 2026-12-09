import { useMemo, useState } from 'react';
import {
  CheckCircleRounded,
  LightbulbOutlined,
  LocalFireDepartmentRounded,
  PsychologyRounded,
} from '@mui/icons-material';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { ChartCard } from '@/components/ui/ChartCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate } from '@/lib/format';

import {
  LogicActivityChart,
  LogicCategoryCompletionChart,
  LogicDifficultyChart,
  LogicSolvedTrendChart,
} from '../components/LogicAnalyticsCharts';
import { LOGIC_PUZZLE_ROUTES } from '../constants';
import {
  getAttemptAnalytics,
  getConsistencyAnalytics,
  getDailyActivityTrend,
  getRevisionAnalytics,
  getSolvedTrend,
  getWeakReasoningAreas,
} from '../lib/analytics';
import {
  calculatePuzzleProgress,
  getCategoryProgressList,
  getDifficultyProgressList,
} from '../lib/progress';
import { useLogicPuzzleStore } from '../store';

type RangeDays = 30 | 90;

export function LogicProgressPage() {
  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);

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

  const attemptStats = useMemo(() => getAttemptAnalytics(attempts), [attempts]);
  const revisionStats = useMemo(() => getRevisionAnalytics(revisions), [revisions]);
  const consistency = useMemo(
    () => getConsistencyAnalytics(attempts, revisions),
    [attempts, revisions],
  );

  const solvedTimeline = useMemo(
    () => getSolvedTrend(attempts, { days: rangeDays }),
    [attempts, rangeDays],
  );
  const activityTrend = useMemo(
    () => getDailyActivityTrend(attempts, revisions, { days: 14 }),
    [attempts, revisions],
  );

  const categoryChartData = useMemo(
    () => getWeakReasoningAreas(categoryProgress, categoryProgress.length),
    [categoryProgress],
  );
  const weakAreas = useMemo(() => getWeakReasoningAreas(categoryProgress, 4), [categoryProgress]);

  const hasSolvedAttempts = attempts.some((attempt) => attempt.outcome === 'solved');
  const hasRecentActivity = activityTrend.some((point) => point.total > 0);
  const allMastered = weakAreas.length > 0 && weakAreas.every((area) => area.percent === 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reasoning analytics"
        title="Progress"
        description="Analyze your deduction independence, hint reliance, category balance, and areas where logical reasoning needs improvement."
        actions={
          <ToggleButtonGroup
            size="small"
            exclusive
            value={rangeDays}
            onChange={(_event, value: RangeDays | null) => {
              if (value) {
                setRangeDays(value);
              }
            }}
            aria-label="Solved trend range"
          >
            <ToggleButton value={30}>30 days</ToggleButton>
            <ToggleButton value={90}>90 days</ToggleButton>
          </ToggleButtonGroup>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Puzzles solved"
          value={totals.solved}
          icon={<CheckCircleRounded fontSize="small" />}
          tone="success"
          hint={`${totals.solvedPercent}% of ${totals.total} puzzles in library`}
        />
        <StatCard
          label="Independent solve rate"
          value={attemptStats.solved > 0 ? `${attemptStats.independentSolveRate}%` : '—'}
          icon={<PsychologyRounded fontSize="small" />}
          tone="brand"
          hint={`${attemptStats.independentSolves} unassisted of ${attemptStats.solved} solved attempts`}
        />
        <StatCard
          label="Avg hints / attempt"
          value={attemptStats.total > 0 ? attemptStats.averageHints : '—'}
          icon={<LightbulbOutlined fontSize="small" />}
          tone="warning"
          hint={`${attemptStats.totalHints} progressive hints used overall`}
        />
        <StatCard
          label="Reasoning streak"
          value={`${consistency.currentStreak} ${consistency.currentStreak === 1 ? 'day' : 'days'}`}
          icon={<LocalFireDepartmentRounded fontSize="small" />}
          tone="brand"
          hint={`${consistency.activeDays} active ${consistency.activeDays === 1 ? 'day' : 'days'}${
            consistency.lastActiveDate
              ? ` · last ${formatDate(`${consistency.lastActiveDate}T12:00:00`)}`
              : ''
          }`}
        />
      </div>

      <ChartCard
        title={`Puzzles solved over the last ${rangeDays} days`}
        description="Counts each logic puzzle on the date of its first solved attempt."
        isEmpty={!hasSolvedAttempts}
        emptyTitle="No solved puzzles yet"
        emptyDescription="Record your first solved attempt to start tracking cumulative reasoning mastery."
      >
        <LogicSolvedTrendChart data={solvedTimeline} />
      </ChartCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <ChartCard
          title="Daily reasoning activity (14 days)"
          description="Logged puzzle attempts and completed spaced-repetition reviews."
          isEmpty={!hasRecentActivity}
          emptyTitle="No activity in the last 14 days"
          emptyDescription="Solve or review a puzzle to populate your recent practice bars."
        >
          <LogicActivityChart data={activityTrend} />
        </ChartCard>

        <SectionCard
          title="Reasoning quality & effort"
          description="Time investment, self-evaluation accuracy, and review follow-through."
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Total time
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {attemptStats.totalMinutes > 0 ? `${attemptStats.totalMinutes} min` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Avg / attempt
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {attemptStats.averageMinutes > 0 ? `${attemptStats.averageMinutes} min` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Answer accuracy
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {attemptStats.evaluatedCount > 0 ? `${attemptStats.accuracyRate}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Reviews finished
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {revisionStats.finished > 0
                  ? `${revisionStats.completionRate}% (${revisionStats.completed})`
                  : '—'}
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ChartCard
          title="Category mastery"
          description="Solved percentage across each reasoning category. Red bars highlight domains under 25%."
          isEmpty={categoryChartData.length === 0}
          emptyTitle="No categories loaded"
          emptyDescription="Apply the Logic Puzzle seed migration to load categories."
        >
          <LogicCategoryCompletionChart data={categoryChartData} />
        </ChartCard>

        <ChartCard
          title="Difficulty distribution"
          description="Solved versus remaining puzzles from Beginner to Expert."
          isEmpty={puzzles.length === 0}
          emptyTitle="No puzzles loaded"
          emptyDescription="Apply the Logic Puzzle seed migration to load puzzles."
        >
          <LogicDifficultyChart data={difficultyProgress} />
        </ChartCard>
      </div>

      <SectionCard
        title="Areas needing improvement"
        description="Lowest-completion categories or domains with puzzles flagged for revision."
        action={
          <Link
            to={LOGIC_PUZZLE_ROUTES.categories}
            className="text-xs font-semibold text-brand-strong hover:underline"
          >
            All categories
          </Link>
        }
      >
        {weakAreas.length === 0 || allMastered ? (
          <EmptyState
            title={
              weakAreas.length === 0 ? 'No category data yet' : 'Every reasoning domain is at 100%!'
            }
            description={
              weakAreas.length === 0
                ? 'Category insights appear once puzzles are loaded.'
                : 'Add custom expert puzzles or keep spaced reviews active.'
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {weakAreas.map((area) => (
              <Link
                key={area.categoryId}
                to={`${LOGIC_PUZZLE_ROUTES.puzzles}?category=${area.categoryId}`}
                className="rounded-xl border border-line bg-elevated/40 p-4 transition-colors hover:border-line-strong hover:bg-elevated"
              >
                <ProgressBar
                  label={area.title}
                  value={area.percent}
                  tone={area.percent < 25 ? 'danger' : area.percent < 60 ? 'warning' : 'brand'}
                  helper={`${area.solved} of ${area.total} solved${
                    area.needsRevision > 0 ? ` · ${area.needsRevision} need revision` : ''
                  }`}
                />
              </Link>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
