import { useMemo } from 'react';
import { Alert, Button, Link as MuiLink } from '@mui/material';
import { ArrowForwardRounded, InsightsRounded } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { DSA_ROUTES } from '../constants';
import {
  calculateProgress,
  flattenRoadmapProblems,
  getDifficultyProgress,
  getRecentActivity,
  getTopicProgressList,
} from '../lib/progress';
import { useDsaStore } from '../store';
import { DsaActivityList, DsaScheduledRevisionList } from '../components/DsaHistoryLists';
import { DsaDifficultyProgressList, DsaTopicProgressList } from '../components/DsaProgressLists';
import { DsaStatsGrid } from '../components/DsaStatsGrid';

export function DsaOverviewPage() {
  const roadmap = useDsaStore((state) => state.roadmap);
  const progress = useDsaStore((state) => state.progress);
  const attempts = useDsaStore((state) => state.attempts);
  const revisions = useDsaStore((state) => state.revisions);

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
  const topicProgress = useMemo(() => getTopicProgressList(roadmap, progress), [roadmap, progress]);
  const difficultyProgress = useMemo(
    () => getDifficultyProgress(problems, progress),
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
        description="Progress across the roadmap, recent practice, and the reviews coming up next."
        actions={
          <>
            <Button
              component={Link}
              to={DSA_ROUTES.roadmap}
              variant="contained"
              size="small"
              endIcon={<ArrowForwardRounded fontSize="small" />}
            >
              Open roadmap
            </Button>
            <Button
              component={Link}
              to={DSA_ROUTES.analytics}
              variant="outlined"
              size="small"
              startIcon={<InsightsRounded fontSize="small" />}
            >
              Analytics
            </Button>
            <Button component={Link} to={DSA_ROUTES.revisions} variant="outlined" size="small">
              Review queue
            </Button>
          </>
        }
      />

      {!hasActivity && (
        <Alert severity="info">
          Your roadmap is ready. Start with Arrays and Strings, then log attempts to build your
          dashboard.{' '}
          <MuiLink component={Link} to={DSA_ROUTES.roadmap} sx={{ fontWeight: 600 }}>
            Open the roadmap
          </MuiLink>
        </Alert>
      )}

      <DsaStatsGrid totals={totals} />

      <SectionCard
        title="Topic progress"
        description="Solved problems across every roadmap topic. Shared problems count once per topic."
      >
        <DsaTopicProgressList items={topicProgress} />
      </SectionCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <SectionCard title="Difficulty progress" description="Where your solved problems sit.">
          <DsaDifficultyProgressList items={difficultyProgress} />
        </SectionCard>

        <SectionCard title="Recent activity" description="Latest attempts and revision outcomes.">
          <DsaActivityList items={recentActivity} />
        </SectionCard>
      </div>

      <SectionCard
        title="Upcoming revisions"
        description="The next scheduled reviews across your problem log."
        action={
          <Button
            component={Link}
            to={DSA_ROUTES.revisions}
            size="small"
            endIcon={<ArrowForwardRounded fontSize="small" />}
          >
            Revision manager
          </Button>
        }
      >
        <DsaScheduledRevisionList
          revisions={upcomingRevisions}
          problemTitles={problemTitles}
          emptyTitle="No revisions scheduled"
          emptyDescription="Mark a problem solved to schedule its first revision automatically."
        />
      </SectionCard>
    </div>
  );
}
