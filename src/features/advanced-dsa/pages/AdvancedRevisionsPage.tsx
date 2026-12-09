import { useMemo, useState } from 'react';
import { Button } from '@mui/material';
import {
  EventAvailableRounded,
  EventBusyRounded,
  ScheduleRounded,
  SettingsRounded,
  TodayRounded,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { useToastStore } from '@/components/feedback/toast-store';

import { AdvancedCompleteRevisionDialog } from '../components/AdvancedCompleteRevisionDialog';
import {
  AdvancedRevisionHistoryList,
  AdvancedScheduledRevisionList,
} from '../components/AdvancedHistoryLists';
import { AdvancedNewRevisionDialog } from '../components/AdvancedNewRevisionDialog';
import { AdvancedScheduleRevisionDialog } from '../components/AdvancedScheduleRevisionDialog';
import { ADVANCED_ROUTES } from '../constants';
import { buildProblemViews } from '../lib/progress';
import { classifyRevision } from '../lib/revision-schedule';
import { useAdvancedDsaStore } from '../store';

import type { AdvancedRevision, AdvancedRevisionOutcome } from '../types';

export function AdvancedRevisionsPage() {
  const showToast = useToastStore((state) => state.show);

  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const attempts = useAdvancedDsaStore((state) => state.attempts);
  const revisions = useAdvancedDsaStore((state) => state.revisions);
  const settings = useAdvancedDsaStore((state) => state.settings);
  const trackerId = useAdvancedDsaStore((state) => state.trackerId);
  const scheduleRevision = useAdvancedDsaStore((state) => state.scheduleRevision);
  const completeRevision = useAdvancedDsaStore((state) => state.completeRevision);
  const rescheduleRevision = useAdvancedDsaStore((state) => state.rescheduleRevision);

  const [newOpen, setNewOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] = useState<AdvancedRevision | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const problems = useMemo(
    () => buildProblemViews(roadmap, trackerId ?? '', progress, revisions, attempts),
    [roadmap, trackerId, progress, revisions, attempts],
  );
  const problemTitles = useMemo(
    () => new Map(problems.map((problem) => [problem.id, problem.title])),
    [problems],
  );

  const scheduled = useMemo(
    () =>
      revisions
        .filter((revision) => revision.status === 'scheduled')
        .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()),
    [revisions],
  );
  const history = useMemo(
    () =>
      revisions
        .filter((revision) => revision.status !== 'scheduled')
        .sort(
          (a, b) =>
            new Date(b.completedAt ?? b.createdAt).getTime() -
            new Date(a.completedAt ?? a.createdAt).getTime(),
        ),
    [revisions],
  );

  const buckets = useMemo(() => {
    const counts = { overdue: 0, today: 0, upcoming: 0 };
    for (const revision of scheduled) {
      counts[classifyRevision(revision.dueAt)] += 1;
    }
    return counts;
  }, [scheduled]);

  async function handleNewRevision(
    problemId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) {
    await scheduleRevision(problemId, dueAt, intervalDays, intervalIndex);
    showToast('Revision scheduled.', 'success');
  }

  async function handleComplete(outcome: AdvancedRevisionOutcome, notes: string) {
    if (!selectedRevision) {
      return;
    }

    const plan = await completeRevision(selectedRevision, outcome, notes);
    showToast(
      plan
        ? `Revision completed. Next review in ${plan.intervalDays} ${
            plan.intervalDays === 1 ? 'day' : 'days'
          }.`
        : 'Revision completed. The configured revision cycle is finished.',
      'success',
    );
  }

  async function handleReschedule(dueAt: string, days: number, index: number) {
    if (!selectedRevision) {
      return;
    }

    await rescheduleRevision(selectedRevision.id, dueAt, index);
    showToast(`Revision moved to a ${days} day interval.`, 'success');
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Spaced repetition"
        title="Revisions"
        description="Review solved advanced problems on a schedule you control. Completing a revision advances the interval based on how it felt."
        actions={
          <>
            <Button
              component={Link}
              to={ADVANCED_ROUTES.settings}
              variant="outlined"
              size="small"
              startIcon={<SettingsRounded fontSize="small" />}
            >
              Intervals
            </Button>
            <Button
              variant="contained"
              startIcon={<ScheduleRounded fontSize="small" />}
              onClick={() => setNewOpen(true)}
              disabled={problems.length === 0}
            >
              Schedule revision
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Overdue"
          value={buckets.overdue}
          tone={buckets.overdue > 0 ? 'warning' : 'neutral'}
          icon={<EventBusyRounded fontSize="small" />}
          hint="Past their due date"
        />
        <StatCard
          label="Due today"
          value={buckets.today}
          tone="brand"
          icon={<TodayRounded fontSize="small" />}
          hint="Ready to review now"
        />
        <StatCard
          label="Upcoming"
          value={buckets.upcoming}
          tone="success"
          icon={<EventAvailableRounded fontSize="small" />}
          hint="Scheduled for later"
        />
      </div>

      <SectionCard
        title="Scheduled revisions"
        description="Every active review across your advanced log, ordered by due date."
        action={
          <Button size="small" onClick={() => setNewOpen(true)} disabled={problems.length === 0}>
            Schedule
          </Button>
        }
      >
        <AdvancedScheduledRevisionList
          revisions={scheduled}
          problemTitles={problemTitles}
          renderAction={(revision) => (
            <div className="flex gap-1.5">
              <Button size="small" variant="outlined" onClick={() => setSelectedRevision(revision)}>
                Complete
              </Button>
              <Button
                size="small"
                color="inherit"
                onClick={() => {
                  setSelectedRevision(revision);
                  setRescheduleOpen(true);
                }}
              >
                Reschedule
              </Button>
            </div>
          )}
        />
      </SectionCard>

      <SectionCard
        title="Revision history"
        description="Completed and skipped reviews are kept so you can see how recall changed."
      >
        <AdvancedRevisionHistoryList revisions={history} problemTitles={problemTitles} />
      </SectionCard>

      {selectedRevision && !rescheduleOpen && (
        <AdvancedCompleteRevisionDialog
          open
          problemTitle={problemTitles.get(selectedRevision.problemId) ?? 'this problem'}
          onClose={() => setSelectedRevision(null)}
          onSubmit={handleComplete}
        />
      )}

      {selectedRevision && rescheduleOpen && (
        <AdvancedScheduleRevisionDialog
          open
          title="Reschedule revision"
          submitLabel="Reschedule"
          problemTitle={problemTitles.get(selectedRevision.problemId) ?? 'this problem'}
          intervals={settings.revisionIntervals}
          initialDueAt={selectedRevision.dueAt}
          initialIntervalIndex={selectedRevision.intervalIndex}
          onClose={() => {
            setRescheduleOpen(false);
            setSelectedRevision(null);
          }}
          onSubmit={handleReschedule}
        />
      )}

      <AdvancedNewRevisionDialog
        open={newOpen}
        problems={problems}
        intervals={settings.revisionIntervals}
        onClose={() => setNewOpen(false)}
        onSubmit={handleNewRevision}
      />
    </div>
  );
}
