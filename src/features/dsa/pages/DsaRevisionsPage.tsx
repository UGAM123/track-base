import { useEffect, useMemo, useState } from 'react';
import { Button, Chip, TextField } from '@mui/material';
import {
  EventAvailableRounded,
  EventBusyRounded,
  EventRepeatRounded,
  ScheduleRounded,
  TodayRounded,
} from '@mui/icons-material';

import { PageHeader } from '@/components/layout/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { useToastStore } from '@/components/feedback/toast-store';
import { getErrorMessage } from '@/lib/errors';

import { DsaRevisionHistoryList, DsaScheduledRevisionList } from '../components/DsaHistoryLists';
import { DsaCompleteRevisionDialog } from '../components/DsaCompleteRevisionDialog';
import { DsaNewRevisionDialog } from '../components/DsaNewRevisionDialog';
import { DsaScheduleRevisionDialog } from '../components/DsaScheduleRevisionDialog';
import {
  DEFAULT_REVISION_INTERVALS,
  classifyRevision,
  parseRevisionIntervals,
  validateRevisionIntervals,
} from '../lib/revision-schedule';
import { buildProblemViews } from '../lib/progress';
import { useDsaStore } from '../store';

import type { DsaRevision, DsaRevisionOutcome } from '../types';

export function DsaRevisionsPage() {
  const showToast = useToastStore((state) => state.show);

  const roadmap = useDsaStore((state) => state.roadmap);
  const progress = useDsaStore((state) => state.progress);
  const attempts = useDsaStore((state) => state.attempts);
  const revisions = useDsaStore((state) => state.revisions);
  const settings = useDsaStore((state) => state.settings);
  const trackerId = useDsaStore((state) => state.trackerId);
  const scheduleRevision = useDsaStore((state) => state.scheduleRevision);
  const completeRevision = useDsaStore((state) => state.completeRevision);
  const rescheduleRevision = useDsaStore((state) => state.rescheduleRevision);
  const saveSettings = useDsaStore((state) => state.saveSettings);

  const [intervalInput, setIntervalInput] = useState(settings.revisionIntervals.join(', '));
  const [intervalError, setIntervalError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] = useState<DsaRevision | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  useEffect(() => {
    setIntervalInput(settings.revisionIntervals.join(', '));
  }, [settings.revisionIntervals]);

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

  async function handleSaveSettings() {
    const parsed = parseRevisionIntervals(intervalInput);

    if (!parsed) {
      setIntervalError('Enter at least one interval in days.');
      return;
    }

    const validationError = validateRevisionIntervals(parsed);

    if (validationError) {
      setIntervalError(validationError);
      return;
    }

    setSavingSettings(true);
    setIntervalError(null);

    try {
      await saveSettings(parsed);
      showToast('Revision intervals updated.', 'success');
    } catch (error) {
      setIntervalError(getErrorMessage(error, 'Could not update revision intervals.'));
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleNewRevision(
    problemId: string,
    dueAt: string,
    intervalDays: number,
    intervalIndex: number,
  ) {
    await scheduleRevision(problemId, dueAt, intervalDays, intervalIndex);
    showToast('Revision scheduled.', 'success');
  }

  async function handleComplete(outcome: DsaRevisionOutcome, notes: string) {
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
        description="Review solved problems on a schedule you control. Completing a revision advances the interval based on how it felt."
        actions={
          <Button
            variant="contained"
            startIcon={<ScheduleRounded fontSize="small" />}
            onClick={() => setNewOpen(true)}
            disabled={problems.length === 0}
          >
            Schedule revision
          </Button>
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
        title="Revision intervals"
        description="The day offsets used when a problem is solved and after each completed revision."
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {settings.revisionIntervals.map((interval, index) => (
                <Chip
                  key={`${interval}-${index}`}
                  size="small"
                  label={`${index + 1}. ${interval}d`}
                  color={index === 0 ? 'primary' : 'default'}
                  variant={index === 0 ? 'filled' : 'outlined'}
                />
              ))}
            </div>
            <TextField
              fullWidth
              size="small"
              label="Intervals in days"
              value={intervalInput}
              onChange={(event) => {
                setIntervalInput(event.target.value);
                setIntervalError(null);
              }}
              error={Boolean(intervalError)}
              helperText={
                intervalError ??
                'Comma-separated ascending days, for example 1, 3, 7, 14, 30. Changes apply to future revisions.'
              }
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="small"
              color="inherit"
              onClick={() => {
                setIntervalInput(DEFAULT_REVISION_INTERVALS.join(', '));
                setIntervalError(null);
              }}
              disabled={savingSettings}
            >
              Use defaults
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={() => void handleSaveSettings()}
              disabled={savingSettings}
              startIcon={<EventRepeatRounded fontSize="small" />}
            >
              Save intervals
            </Button>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Scheduled revisions"
        description="Every active review across your problem log, ordered by due date."
        action={
          <Button size="small" onClick={() => setNewOpen(true)} disabled={problems.length === 0}>
            Schedule
          </Button>
        }
      >
        <DsaScheduledRevisionList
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
        <DsaRevisionHistoryList revisions={history} problemTitles={problemTitles} />
      </SectionCard>

      {selectedRevision && !rescheduleOpen && (
        <DsaCompleteRevisionDialog
          open
          problemTitle={problemTitles.get(selectedRevision.problemId) ?? 'this problem'}
          onClose={() => setSelectedRevision(null)}
          onSubmit={handleComplete}
        />
      )}

      {selectedRevision && rescheduleOpen && (
        <DsaScheduleRevisionDialog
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

      <DsaNewRevisionDialog
        open={newOpen}
        problems={problems}
        intervals={settings.revisionIntervals}
        onClose={() => setNewOpen(false)}
        onSubmit={handleNewRevision}
      />
    </div>
  );
}
