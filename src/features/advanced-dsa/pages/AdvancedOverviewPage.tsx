import { useMemo } from 'react';
import { Alert, Button, Link as MuiLink } from '@mui/material';
import { ArrowForwardRounded, InsightsRounded } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionCard } from '@/components/ui/SectionCard';

import { ADVANCED_ROUTES } from '../constants';
import {
  calculateProgress,
  flattenRoadmapProblems,
  getCategoryProgressList,
  getDifficultyProgress,
  getPlatformProgress,
  getRecentActivity,
} from '../lib/progress';
import { useAdvancedDsaStore } from '../store';
import {
  AdvancedActivityList,
  AdvancedScheduledRevisionList,
} from '../components/AdvancedHistoryLists';
import {
  AdvancedCategoryProgressList,
  AdvancedDifficultyProgressList,
  AdvancedPlatformProgressList,
} from '../components/AdvancedProgressLists';
import { AdvancedStatsGrid } from '../components/AdvancedStatsGrid';

export function AdvancedOverviewPage() {
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const attempts = useAdvancedDsaStore((state) => state.attempts);
  const revisions = useAdvancedDsaStore((state) => state.revisions);

  const problems = useMemo(() => flattenRoadmapProblems(roadmap), [roadmap]);
  const problemTitles = useMemo(
    () => new Map(problems.map((problem) => [problem.id, problem.title])),
    [problems],
  );
  const problemsById = useMemo(
    () => new Map(problems.map((problem) => [problem.id, problem])),
    [problems],
  );

  const totals = useMemo(
    () =>
      calculateProgress(
        problems.map((problem) => problem.id),
        progress,
      ),
    [problems, progress],
  );
  const phaseProgress = useMemo(
    () =>
      roadmap.map((phase) => ({
        phase,
        totals: calculateProgress(
          phase.problems.map((problem) => problem.id),
          progress,
        ),
      })),
    [roadmap, progress],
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
  const recentActivity = useMemo(
    () => getRecentActivity(attempts, revisions, problemsById),
    [attempts, revisions, problemsById],
  );
  const upcomingRevisions = useMemo(
    () =>
      revisions
        .filter((revision) => revision.status === 'scheduled')
        .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
        .slice(0, 5),
    [revisions],
  );

  const hasActivity = attempts.length > 0 || revisions.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard"
        title="Overview"
        description="Advanced progress by phase, category, difficulty, and platform, plus recent practice and upcoming reviews."
        actions={
          <>
            <Button
              component={Link}
              to={ADVANCED_ROUTES.roadmap}
              variant="contained"
              size="small"
              endIcon={<ArrowForwardRounded fontSize="small" />}
            >
              Open roadmap
            </Button>
            <Button
              component={Link}
              to={ADVANCED_ROUTES.progress}
              variant="outlined"
              size="small"
              startIcon={<InsightsRounded fontSize="small" />}
            >
              Progress analytics
            </Button>
            <Button component={Link} to={ADVANCED_ROUTES.revisions} variant="outlined" size="small">
              Review queue
            </Button>
          </>
        }
      />

      {!hasActivity && (
        <Alert severity="info">
          Your advanced roadmap is ready. Start with Advanced Graph Algorithms, then log attempts to
          build this dashboard.{' '}
          <MuiLink component={Link} to={ADVANCED_ROUTES.roadmap} sx={{ fontWeight: 600 }}>
            Open the roadmap
          </MuiLink>
        </Alert>
      )}

      <AdvancedStatsGrid totals={totals} />

      <SectionCard
        title="Phase progress"
        description="Solved problems across the seven advanced phases."
      >
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {phaseProgress.map(({ phase, totals: phaseTotals }) => (
            <ProgressBar
              key={phase.id}
              label={phase.title}
              value={phaseTotals.solvedPercent}
              helper={`${phaseTotals.solved} of ${phaseTotals.total} solved${
                phaseTotals.needsRevision > 0 ? ` · ${phaseTotals.needsRevision} need revision` : ''
              }`}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Category progress"
        description="Lowest-completion categories first. A problem counts once per category it belongs to."
      >
        <AdvancedCategoryProgressList items={categoryProgress} />
      </SectionCard>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SectionCard
          title="Internal difficulty"
          description="Where your solved problems sit in the advanced bands."
        >
          <AdvancedDifficultyProgressList items={difficultyProgress} />
        </SectionCard>

        <SectionCard title="Platform balance" description="Solved versus remaining per provider.">
          <AdvancedPlatformProgressList items={platformProgress} />
        </SectionCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <SectionCard title="Upcoming revisions" description="The next scheduled reviews.">
          <AdvancedScheduledRevisionList
            revisions={upcomingRevisions}
            problemTitles={problemTitles}
            emptyTitle="No revisions scheduled"
            emptyDescription="Mark a problem solved to schedule its first revision automatically."
          />
        </SectionCard>

        <SectionCard title="Recent activity" description="Latest attempts and revision outcomes.">
          <AdvancedActivityList items={recentActivity} />
        </SectionCard>
      </div>
    </div>
  );
}
