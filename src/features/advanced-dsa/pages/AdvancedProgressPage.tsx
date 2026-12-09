import { useMemo, useState } from 'react';
import {
  CheckCircleRounded,
  EventRepeatRounded,
  LocalFireDepartmentRounded,
  TrendingUpRounded,
} from '@mui/icons-material';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Link } from 'react-router-dom';

import { ChartCard } from '@/components/ui/ChartCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate } from '@/lib/format';

import {
  AdvancedActivityChart,
  AdvancedCategoryCompletionChart,
  AdvancedDifficultyChart,
  AdvancedPlatformChart,
  AdvancedSolvedTrendChart,
} from '../components/AdvancedAnalyticsCharts';
import { ADVANCED_ROUTES } from '../constants';
import {
  getActivityTrend,
  getAttemptStats,
  getConsistencyStats,
  getEffortStats,
  getRevisionStats,
  getSolvedTimeline,
  getWeakCategories,
} from '../lib/analytics';
import {
  calculateProgress,
  flattenRoadmapProblems,
  getCategoryProgressList,
  getDifficultyProgress,
  getPlatformProgress,
} from '../lib/progress';
import { useAdvancedDsaStore } from '../store';

type RangeDays = 30 | 90;

export function AdvancedProgressPage() {
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const attempts = useAdvancedDsaStore((state) => state.attempts);
  const revisions = useAdvancedDsaStore((state) => state.revisions);

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);

  const problems = useMemo(() => flattenRoadmapProblems(roadmap), [roadmap]);
  const totals = useMemo(
    () =>
      calculateProgress(
        problems.map((problem) => problem.id),
        progress,
      ),
    [problems, progress],
  );
  const categoryProgress = useMemo(
    () => getCategoryProgressList(roadmap, progress),
    [roadmap, progress],
  );
  const difficultyProgress = useMemo(
    () => getDifficultyProgress(problems, progress),
    [problems, progress],
  );
  const platformProgress = useMemo(
    () => getPlatformProgress(problems, progress),
    [problems, progress],
  );

  const attemptStats = useMemo(() => getAttemptStats(attempts), [attempts]);
  const revisionStats = useMemo(() => getRevisionStats(revisions), [revisions]);
  const effortStats = useMemo(() => getEffortStats(attempts, revisions), [attempts, revisions]);
  const consistency = useMemo(
    () => getConsistencyStats(attempts, revisions),
    [attempts, revisions],
  );
  const solvedTimeline = useMemo(
    () => getSolvedTimeline(attempts, { days: rangeDays }),
    [attempts, rangeDays],
  );
  const activityTrend = useMemo(
    () => getActivityTrend(attempts, revisions, { days: 14 }),
    [attempts, revisions],
  );
  const categoryChartData = useMemo(
    () => getWeakCategories(categoryProgress, categoryProgress.length),
    [categoryProgress],
  );
  const weakCategories = useMemo(() => getWeakCategories(categoryProgress, 6), [categoryProgress]);

  const hasSolvedAttempts = attempts.some((attempt) => attempt.outcome === 'solved');
  const hasActivity = activityTrend.some((point) => point.total > 0);
  const hasRevisionHistory = revisionStats.finished > 0;
  const categoriesAreHealthy = weakCategories.every((category) => category.percent === 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Progress"
        description="Advanced practice data from your tracker: solve velocity, category balance, revision follow-through, effort, and consistency."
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
          label="Solved"
          value={totals.solved}
          icon={<CheckCircleRounded fontSize="small" />}
          tone="success"
          hint={`${totals.solvedPercent}% of ${totals.total} advanced problems`}
        />
        <StatCard
          label="Attempt success"
          value={`${attemptStats.successRate}%`}
          icon={<TrendingUpRounded fontSize="small" />}
          tone="brand"
          hint={`${attemptStats.solved} solved of ${attemptStats.total} logged attempts`}
        />
        <StatCard
          label="Revision completion"
          value={`${revisionStats.completionRate}%`}
          icon={<EventRepeatRounded fontSize="small" />}
          tone="warning"
          hint={`${revisionStats.completed} completed · ${revisionStats.skipped} skipped`}
        />
        <StatCard
          label="Current streak"
          value={`${consistency.currentStreak} ${consistency.currentStreak === 1 ? 'day' : 'days'}`}
          icon={<LocalFireDepartmentRounded fontSize="small" />}
          tone="brand"
          hint={`${consistency.activeDays} active ${
            consistency.activeDays === 1 ? 'day' : 'days'
          } total${
            consistency.lastActiveDate
              ? ` · last ${formatDate(`${consistency.lastActiveDate}T12:00:00`)}`
              : ''
          }`}
        />
      </div>

      <ChartCard
        title={`Problems solved over the last ${rangeDays} days`}
        description="Counts each advanced problem on the day of its first solved attempt. Earlier solves stay in the total."
        isEmpty={!hasSolvedAttempts}
        emptyTitle="No solved problems yet"
        emptyDescription="Log a solved attempt and this cumulative trend will start filling in."
      >
        <AdvancedSolvedTrendChart data={solvedTimeline} />
      </ChartCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ChartCard
          title="Activity trend"
          description="Daily attempts and completed revisions across the last 14 days."
          isEmpty={!hasActivity}
          emptyTitle="No recent activity"
          emptyDescription="Attempts and completed revisions from the last 14 days will appear here."
        >
          <AdvancedActivityChart data={activityTrend} />
        </ChartCard>

        <SectionCard
          title="Revision follow-through"
          description="How consistently you finish reviews once they are scheduled."
        >
          {hasRevisionHistory ? (
            <div className="space-y-5">
              <ProgressBar
                label="Completed reviews"
                value={revisionStats.completionRate}
                tone="success"
                helper={`${revisionStats.completed} of ${revisionStats.finished} finished reviews`}
              />
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line bg-elevated/40 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    Completed
                  </p>
                  <p className="mt-1 text-lg font-semibold text-ink">{revisionStats.completed}</p>
                </div>
                <div className="rounded-xl border border-line bg-elevated/40 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    Skipped
                  </p>
                  <p className="mt-1 text-lg font-semibold text-ink">{revisionStats.skipped}</p>
                </div>
                <div className="rounded-xl border border-line bg-elevated/40 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    Scheduled
                  </p>
                  <p className="mt-1 text-lg font-semibold text-ink">{revisionStats.scheduled}</p>
                </div>
              </div>
              <p className="text-xs leading-5 text-muted">
                Consistency score: {consistency.longestStreak} day longest streak,{' '}
                {consistency.currentStreak} day current streak.
              </p>
            </div>
          ) : (
            <EmptyState
              title="No revision history yet"
              description="Complete or skip a scheduled revision to measure follow-through."
            />
          )}
        </SectionCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ChartCard
          title="Category completion"
          description="Solved percentage per advanced category. Red bars are below 25%."
          isEmpty={categoryProgress.length === 0}
          emptyTitle="No categories available"
          emptyDescription="Apply the advanced roadmap seed migration to load categories."
        >
          <AdvancedCategoryCompletionChart data={categoryChartData} />
        </ChartCard>

        <ChartCard
          title="Difficulty balance"
          description="Solved versus remaining problems in each internal difficulty band."
          isEmpty={problems.length === 0}
          emptyTitle="No problems available"
          emptyDescription="Apply the advanced roadmap seed migration to load the problem catalog."
        >
          <AdvancedDifficultyChart data={difficultyProgress} />
        </ChartCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ChartCard
          title="Platform balance"
          description="Solved versus remaining problems per provider."
          isEmpty={problems.length === 0}
          emptyTitle="No problems available"
          emptyDescription="Apply the advanced roadmap seed migration to load the problem catalog."
        >
          <AdvancedPlatformChart data={platformProgress} />
        </ChartCard>

        <SectionCard
          title="Effort"
          description="Time, hints, and independent solves across logged attempts."
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Total time
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {effortStats.minutes > 0 ? `${effortStats.minutes} min` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Avg / attempt
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {effortStats.averageMinutes > 0 ? `${effortStats.averageMinutes} min` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Independent solves
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">{effortStats.independentSolves}</p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Hints used
              </p>
              <p className="mt-1 text-lg font-semibold text-ink">{effortStats.totalHints}</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Weak categories"
        description="The six categories with the lowest completion. Use them to choose the next study block."
        action={
          <Link
            to={ADVANCED_ROUTES.roadmap}
            className="text-xs font-semibold text-brand-strong hover:underline"
          >
            Open roadmap
          </Link>
        }
      >
        {weakCategories.length === 0 || categoriesAreHealthy ? (
          <EmptyState
            title={
              weakCategories.length === 0 ? 'No category data yet' : 'Every category is complete'
            }
            description={
              weakCategories.length === 0
                ? 'Category completion appears once the roadmap is loaded.'
                : 'Keep revisions going to retain what you have solved.'
            }
          />
        ) : (
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {weakCategories.map((category) => (
              <ProgressBar
                key={category.categoryId}
                label={category.title}
                value={category.percent}
                tone={
                  category.percent < 25 ? 'danger' : category.percent < 60 ? 'warning' : 'brand'
                }
                helper={`${category.solved} of ${category.total} solved${
                  category.needsRevision > 0 ? ` · ${category.needsRevision} need revision` : ''
                }`}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
