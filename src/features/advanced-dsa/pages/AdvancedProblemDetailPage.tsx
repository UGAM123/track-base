import { useMemo, useState } from 'react';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import {
  ArrowBackRounded,
  EditRounded,
  HistoryRounded,
  OpenInNewRounded,
  ScheduleRounded,
} from '@mui/icons-material';
import { Link, useParams } from 'react-router-dom';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionCard } from '@/components/ui/SectionCard';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useToastStore } from '@/components/feedback/toast-store';
import { formatDate, formatDateTime } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

import { AdvancedAttemptDialog } from '../components/AdvancedAttemptDialog';
import { AdvancedCompleteRevisionDialog } from '../components/AdvancedCompleteRevisionDialog';
import { AdvancedDetailsDialog } from '../components/AdvancedDetailsDialog';
import { AdvancedDifficultyChip, AdvancedStatusChip } from '../components/AdvancedChips';
import {
  AdvancedAttemptHistory,
  AdvancedRevisionHistory,
} from '../components/AdvancedProblemHistory';
import { AdvancedScheduleRevisionDialog } from '../components/AdvancedScheduleRevisionDialog';
import { ADVANCED_ROUTES, ADVANCED_STATUS_LABELS, ADVANCED_STATUS_OPTIONS } from '../constants';
import { buildProblemViews } from '../lib/progress';
import { classifyRevision } from '../lib/revision-schedule';
import { useAdvancedDsaStore } from '../store';

import type { AdvancedAttemptInput, AdvancedRevisionOutcome } from '../types';

const bucketLabel = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
} as const;

export function AdvancedProblemDetailPage() {
  const { problemId } = useParams<{ problemId: string }>();
  const showToast = useToastStore((state) => state.show);

  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const attempts = useAdvancedDsaStore((state) => state.attempts);
  const revisions = useAdvancedDsaStore((state) => state.revisions);
  const settings = useAdvancedDsaStore((state) => state.settings);
  const trackerId = useAdvancedDsaStore((state) => state.trackerId);
  const updateStatus = useAdvancedDsaStore((state) => state.updateStatus);
  const saveDetails = useAdvancedDsaStore((state) => state.saveDetails);
  const recordAttempt = useAdvancedDsaStore((state) => state.recordAttempt);
  const scheduleRevision = useAdvancedDsaStore((state) => state.scheduleRevision);
  const completeRevision = useAdvancedDsaStore((state) => state.completeRevision);
  const rescheduleRevision = useAdvancedDsaStore((state) => state.rescheduleRevision);

  const [attemptOpen, setAttemptOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const views = useMemo(
    () => buildProblemViews(roadmap, trackerId ?? '', progress, revisions, attempts),
    [roadmap, trackerId, progress, revisions, attempts],
  );
  const problem = views.find((view) => view.id === problemId) ?? null;

  const problemAttempts = useMemo(
    () =>
      attempts
        .filter((attempt) => attempt.problemId === problemId)
        .sort((a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()),
    [attempts, problemId],
  );
  const problemRevisions = useMemo(
    () =>
      revisions
        .filter((revision) => revision.problemId === problemId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [revisions, problemId],
  );

  if (!problem) {
    return (
      <div className="space-y-5">
        <Button
          component={Link}
          to={ADVANCED_ROUTES.problems}
          variant="outlined"
          startIcon={<ArrowBackRounded fontSize="small" />}
        >
          All problems
        </Button>
        <EmptyState
          title="Problem not found"
          description="This problem is not part of the advanced roadmap, or it may have been removed."
        />
      </div>
    );
  }

  const { progress: problemProgress } = problem;
  const nextRevision = problem.nextRevision;
  const intervalDays = nextRevision?.intervalDays ?? settings.revisionIntervals[0] ?? 1;
  const attemptInitial: Partial<AdvancedAttemptInput> = {
    approach: problemProgress.approach,
    solution: problemProgress.solution,
    notes: problemProgress.notes,
    timeComplexity: problemProgress.timeComplexity,
    spaceComplexity: problemProgress.spaceComplexity,
    timeSpentMinutes: problemProgress.timeSpentMinutes,
    hintsUsed: problemProgress.hintsUsed,
    solvedIndependently: problemProgress.solvedIndependently,
  };

  async function changeStatus(nextStatus: (typeof ADVANCED_STATUS_OPTIONS)[number]) {
    if (!problem || nextStatus === problem.progress.status) {
      return;
    }

    setStatusSaving(true);

    try {
      await updateStatus(problem.id, nextStatus);
      showToast(`Status updated to ${ADVANCED_STATUS_LABELS[nextStatus]}.`, 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not update the problem status.'), 'error');
    } finally {
      setStatusSaving(false);
      setResetOpen(false);
    }
  }

  async function handleAttempt(input: AdvancedAttemptInput) {
    if (!problem) {
      return;
    }

    await recordAttempt(problem.id, input);
    showToast(
      input.outcome === 'solved' ? 'Attempt logged. A revision is scheduled.' : 'Attempt logged.',
      'success',
    );
  }

  async function handleSaveDetails(patch: Parameters<typeof saveDetails>[1]) {
    if (!problem) {
      return;
    }

    await saveDetails(problem.id, patch);
    showToast('Problem details saved.', 'success');
  }

  async function handleSchedule(dueAt: string, days: number, index: number) {
    if (!problem) {
      return;
    }

    await scheduleRevision(problem.id, dueAt, days, index);
    showToast('Revision scheduled.', 'success');
  }

  async function handleComplete(outcome: AdvancedRevisionOutcome, notes: string) {
    if (!nextRevision) {
      return;
    }

    const plan = await completeRevision(nextRevision, outcome, notes);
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
    if (!nextRevision) {
      return;
    }

    await rescheduleRevision(nextRevision.id, dueAt, index);
    showToast(`Revision moved to ${formatDateTime(dueAt)} (${days}d interval).`, 'success');
  }

  return (
    <div className="space-y-5">
      <div>
        <Button
          component={Link}
          to={ADVANCED_ROUTES.problems}
          variant="outlined"
          size="small"
          startIcon={<ArrowBackRounded fontSize="small" />}
        >
          All problems
        </Button>
      </div>

      <SurfaceCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <AdvancedDifficultyChip difficulty={problem.internalDifficulty} />
              <AdvancedStatusChip status={problemProgress.status} />
              <span className="text-[11px] text-subtle">
                {problem.platform} · {problem.externalId}
                {problem.platformDifficulty ? ` · ${problem.platformDifficulty}` : ''}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{problem.title}</h1>
            <p className="mt-1 text-xs text-subtle">{problem.phaseTitle}</p>
            {problem.categories.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {problem.categories.map((category) => (
                  <Chip
                    key={category.id}
                    label={category.title}
                    size="small"
                    variant="outlined"
                    sx={{ height: 22, fontSize: '0.6875rem' }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              size="small"
              startIcon={<HistoryRounded />}
              onClick={() => setAttemptOpen(true)}
            >
              Log attempt
            </Button>
            <Button size="small" startIcon={<EditRounded />} onClick={() => setDetailsOpen(true)}>
              Edit details
            </Button>
            {problem.url && (
              <Button
                size="small"
                variant="contained"
                startIcon={<OpenInNewRounded />}
                component="a"
                href={problem.url}
                target="_blank"
                rel="noreferrer"
              >
                Open problem
              </Button>
            )}
          </div>
        </div>

        {problem.description && (
          <p className="mt-4 text-sm leading-6 text-muted">{problem.description}</p>
        )}

        {(problem.techniques.length > 0 || problem.prerequisites.length > 0) && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {problem.techniques.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                  Techniques
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {problem.techniques.map((technique) => (
                    <Chip
                      key={technique}
                      label={technique}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.6875rem' }}
                    />
                  ))}
                </div>
              </div>
            )}
            {problem.prerequisites.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                  Prerequisites
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {problem.prerequisites.map((prerequisite) => (
                    <Chip
                      key={prerequisite}
                      label={prerequisite}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.6875rem' }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Status
            </p>
            <TextField
              select
              size="small"
              fullWidth
              value={problemProgress.status}
              disabled={statusSaving}
              onChange={(event) => {
                const nextStatus = event.target.value as (typeof ADVANCED_STATUS_OPTIONS)[number];
                if (nextStatus === 'not_started') {
                  setResetOpen(true);
                  return;
                }
                void changeStatus(nextStatus);
              }}
              sx={{ mt: 1 }}
            >
              {ADVANCED_STATUS_OPTIONS.map((status) => (
                <MenuItem key={status} value={status}>
                  {ADVANCED_STATUS_LABELS[status]}
                </MenuItem>
              ))}
            </TextField>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Last attempted
            </p>
            <p className="mt-2 text-sm text-ink">
              {problemProgress.lastAttemptedAt
                ? formatDateTime(problemProgress.lastAttemptedAt)
                : 'Not attempted yet'}
            </p>
            <p className="mt-1 text-[11px] text-subtle">{problem.attemptCount} total attempts</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Solved
            </p>
            <p className="mt-2 text-sm text-ink">
              {problemProgress.solvedAt ? formatDate(problemProgress.solvedAt) : '—'}
            </p>
            <p className="mt-1 text-[11px] text-subtle">
              {problem.estimatedMinutes
                ? `~${problem.estimatedMinutes} min estimate`
                : 'No estimate'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Next revision
            </p>
            <p className="mt-2 text-sm text-ink">
              {nextRevision ? formatDateTime(nextRevision.dueAt) : 'Not scheduled'}
            </p>
            {nextRevision && (
              <p className="mt-1 text-[11px] text-subtle">
                {bucketLabel[classifyRevision(nextRevision.dueAt)]} · day{' '}
                {nextRevision.intervalIndex + 1} · {nextRevision.intervalDays}d
              </p>
            )}
          </div>
        </div>
      </SurfaceCard>

      {problemProgress.status === 'not_started' && problem.attemptCount > 0 && (
        <Alert severity="info">
          Attempts are already logged for this problem. Choose a status above to resume tracking it.
        </Alert>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <SectionCard
            title="Approach"
            description="The pattern, invariants, and reasoning you want to remember."
            action={
              <Button
                size="small"
                startIcon={<EditRounded fontSize="small" />}
                onClick={() => setDetailsOpen(true)}
              >
                Edit
              </Button>
            }
          >
            {problemProgress.approach ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
                {problemProgress.approach}
              </p>
            ) : (
              <p className="text-sm text-subtle">No approach recorded yet.</p>
            )}
          </SectionCard>

          <SectionCard
            title="Final solution"
            description="Key code shape or algorithm outline."
            action={
              <Button
                size="small"
                startIcon={<EditRounded fontSize="small" />}
                onClick={() => setDetailsOpen(true)}
              >
                Edit
              </Button>
            }
          >
            {problemProgress.solution ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
                {problemProgress.solution}
              </p>
            ) : (
              <p className="text-sm text-subtle">No final solution recorded yet.</p>
            )}
          </SectionCard>

          <SectionCard
            title="Notes"
            description="Edge cases, mistakes, and reminders for the next attempt."
            action={
              <Button
                size="small"
                startIcon={<EditRounded fontSize="small" />}
                onClick={() => setDetailsOpen(true)}
              >
                Edit
              </Button>
            }
          >
            {problemProgress.notes ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
                {problemProgress.notes}
              </p>
            ) : (
              <p className="text-sm text-subtle">No notes yet.</p>
            )}
          </SectionCard>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SurfaceCard>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                Time complexity
              </p>
              <p className="mt-2 font-mono text-lg text-ink">
                {problemProgress.timeComplexity || '—'}
              </p>
            </SurfaceCard>
            <SurfaceCard>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                Space complexity
              </p>
              <p className="mt-2 font-mono text-lg text-ink">
                {problemProgress.spaceComplexity || '—'}
              </p>
            </SurfaceCard>
            <SurfaceCard>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                Time spent
              </p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {problemProgress.timeSpentMinutes !== null
                  ? `${problemProgress.timeSpentMinutes} min`
                  : '—'}
              </p>
            </SurfaceCard>
            <SurfaceCard>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                Hints used
              </p>
              <p className="mt-2 text-lg font-semibold text-ink">{problemProgress.hintsUsed}</p>
            </SurfaceCard>
          </div>

          <SectionCard
            title="Attempt history"
            description="Every logged attempt, newest first. Attempts are immutable."
            action={
              <Button
                size="small"
                startIcon={<HistoryRounded fontSize="small" />}
                onClick={() => setAttemptOpen(true)}
              >
                Log attempt
              </Button>
            }
          >
            <AdvancedAttemptHistory attempts={problemAttempts} />
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard
            title="Revision schedule"
            description={`Day ${nextRevision ? nextRevision.intervalIndex + 1 : 1} · ${intervalDays}d interval`}
            action={
              <Button
                size="small"
                startIcon={<ScheduleRounded fontSize="small" />}
                onClick={() => setScheduleOpen(true)}
              >
                {nextRevision ? 'Schedule new' : 'Schedule'}
              </Button>
            }
          >
            {nextRevision ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-brand/20 bg-brand/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">
                      {formatDateTime(nextRevision.dueAt)}
                    </p>
                    <span className="rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand-strong">
                      {bucketLabel[classifyRevision(nextRevision.dueAt)]}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Revision {nextRevision.intervalIndex + 1} · {nextRevision.intervalDays} day
                    interval
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="contained" size="small" onClick={() => setCompleteOpen(true)}>
                    Complete revision
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<ScheduleRounded fontSize="small" />}
                    onClick={() => setRescheduleOpen(true)}
                  >
                    Reschedule
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  No revision is scheduled. Mark the problem solved to schedule one automatically,
                  or choose a date now.
                </p>
                <Button variant="outlined" size="small" onClick={() => setScheduleOpen(true)}>
                  Schedule revision
                </Button>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Revision history"
            description="Completed and earlier scheduled reviews."
          >
            <AdvancedRevisionHistory revisions={problemRevisions} />
          </SectionCard>

          {problem.sources.length > 0 && (
            <SectionCard title="Provider sources" description="Public references for this problem.">
              <ul className="space-y-2">
                {problem.sources.map((source) => (
                  <li
                    key={source.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium capitalize text-ink">{source.providerId}</p>
                      <p className="truncate text-[11px] text-subtle">{source.externalId}</p>
                    </div>
                    {source.url && (
                      <Button
                        size="small"
                        variant="outlined"
                        endIcon={<OpenInNewRounded fontSize="small" />}
                        component="a"
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>
      </div>

      <AdvancedAttemptDialog
        open={attemptOpen}
        problemTitle={problem.title}
        initial={attemptInitial}
        onClose={() => setAttemptOpen(false)}
        onSubmit={handleAttempt}
      />

      <AdvancedDetailsDialog
        open={detailsOpen}
        progress={problemProgress}
        onClose={() => setDetailsOpen(false)}
        onSubmit={handleSaveDetails}
      />

      <AdvancedScheduleRevisionDialog
        open={scheduleOpen}
        title={nextRevision ? 'Replace scheduled revision' : 'Schedule revision'}
        problemTitle={problem.title}
        intervals={settings.revisionIntervals}
        initialIntervalIndex={nextRevision?.intervalIndex ?? 0}
        onClose={() => setScheduleOpen(false)}
        onSubmit={handleSchedule}
      />

      <AdvancedScheduleRevisionDialog
        open={rescheduleOpen}
        title="Reschedule revision"
        submitLabel="Reschedule"
        problemTitle={problem.title}
        intervals={settings.revisionIntervals}
        initialDueAt={nextRevision?.dueAt}
        initialIntervalIndex={nextRevision?.intervalIndex ?? 0}
        onClose={() => setRescheduleOpen(false)}
        onSubmit={handleReschedule}
      />

      {nextRevision && (
        <AdvancedCompleteRevisionDialog
          open={completeOpen}
          problemTitle={problem.title}
          onClose={() => setCompleteOpen(false)}
          onSubmit={handleComplete}
        />
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset problem status?"
        description="This clears the solved and last-attempted dates and skips any scheduled revision. Attempt history and notes are kept."
        confirmLabel="Reset status"
        destructive
        loading={statusSaving}
        onConfirm={() => void changeStatus('not_started')}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
