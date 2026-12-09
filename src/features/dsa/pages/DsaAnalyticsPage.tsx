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

import { DSA_ROUTES } from '../constants';
import {
  getActivityTrend,
  getAttemptStats,
  getConsistencyStats,
  getRevisionStats,
  getSolvedTimeline,
  getWeakTopics,
} from '../lib/analytics';
import {
  calculateProgress,
  flattenRoadmapProblems,
  getDifficultyProgress,
  getTopicProgressList,
} from '../lib/progress';
import { useDsaStore } from '../store';
import {
  DsaActivityChart,
  DsaDifficultyChart,
  DsaSolvedTrendChart,
  DsaTopicCompletionChart,
} from '../components/DsaAnalyticsCharts';

type RangeDays = 30 | 90;

export function DsaAnalyticsPage() {
  const roadmap = useDsaStore((state) => state.roadmap);
  const progress = useDsaStore((state) => state.progress);
  const attempts = useDsaStore((state) => state.attempts);
  const revisions = useDsaStore((state) => state.revisions);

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
  const topicProgress = useMemo(() => getTopicProgressList(roadmap, progress), [roadmap, progress]);
  const difficultyProgress = useMemo(
    () => getDifficultyProgress(problems, progress),
    [problems, progress],
  );

  const attemptStats = useMemo(() => getAttemptStats(attempts), [attempts]);
  const revisionStats = useMemo(() => getRevisionStats(revisions), [revisions]);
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
  const topicChartData = useMemo(
    () => getWeakTopics(topicProgress, topicProgress.length),
    [topicProgress],
  );
  const weakTopics = useMemo(() => getWeakTopics(topicProgress, 6), [topicProgress]);

  const hasSolvedAttempts = attempts.some((attempt) => attempt.outcome === 'solved');
  const hasActivity = activityTrend.some((point) => point.total > 0);
  const hasRevisionHistory = revisionStats.finished > 0;
  const topicsAreHealthy = weakTopics.every((topic) => topic.percent === 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        description="Real practice data from your tracker: solve velocity, topic balance, revision follow-through, and consistency."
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
          hint={`${totals.solvedPercent}% of ${totals.total} roadmap problems`}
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
        description="Counts each roadmap problem on the day of its first solved attempt. Earlier solves stay in the total."
        isEmpty={!hasSolvedAttempts}
        emptyTitle="No solved problems yet"
        emptyDescription="Log a solved attempt and this cumulative trend will start filling in."
      >
        <DsaSolvedTrendChart data={solvedTimeline} />
      </ChartCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ChartCard
          title="Activity trend"
          description="Daily attempts and completed revisions across the last 14 days."
          isEmpty={!hasActivity}
          emptyTitle="No recent activity"
          emptyDescription="Attempts and completed revisions from the last 14 days will appear here."
        >
          <DsaActivityChart data={activityTrend} />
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
          title="Topic completion"
          description="Solved percentage per roadmap topic. Red bars are below 25%."
          isEmpty={topicProgress.length === 0}
          emptyTitle="No topics available"
          emptyDescription="Apply the roadmap seed migration to load topics."
        >
          <DsaTopicCompletionChart data={topicChartData} />
        </ChartCard>

        <ChartCard
          title="Difficulty balance"
          description="Solved versus remaining problems in each difficulty band."
          isEmpty={problems.length === 0}
          emptyTitle="No problems available"
          emptyDescription="Apply the roadmap seed migration to load the problem catalog."
        >
          <DsaDifficultyChart data={difficultyProgress} />
        </ChartCard>
      </div>

      <SectionCard
        title="Weak topics"
        description="The six topics with the lowest completion. Use them to choose the next study block."
        action={
          <Link
            to={DSA_ROUTES.roadmap}
            className="text-xs font-semibold text-brand-strong hover:underline"
          >
            Open roadmap
          </Link>
        }
      >
        {weakTopics.length === 0 || topicsAreHealthy ? (
          <EmptyState
            title={weakTopics.length === 0 ? 'No topic data yet' : 'Every topic is complete'}
            description={
              weakTopics.length === 0
                ? 'Topic completion appears once the roadmap is loaded.'
                : 'Keep revisions going to retain what you have solved.'
            }
          />
        ) : (
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {weakTopics.map((topic) => (
              <ProgressBar
                key={topic.topicId}
                label={topic.title}
                value={topic.percent}
                tone={topic.percent < 25 ? 'danger' : topic.percent < 60 ? 'warning' : 'brand'}
                helper={`${topic.solved} of ${topic.total} solved${
                  topic.needsRevision > 0 ? ` · ${topic.needsRevision} need revision` : ''
                }`}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
