import { useEffect, useMemo, useState } from 'react';
import {
  ArrowBackRounded,
  CheckCircleOutlineRounded,
  DeleteOutlineRounded,
  HistoryRounded,
  LightbulbOutlined,
  LockOpenRounded,
  OpenInNewRounded,
  SaveOutlined,
  ScheduleRounded,
  VisibilityOffOutlined,
} from '@mui/icons-material';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useToastStore } from '@/components/feedback/toast-store';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionCard } from '@/components/ui/SectionCard';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatDateTime } from '@/lib/format';

import { LogicAttemptDialog } from '../components/LogicAttemptDialog';
import { LogicInteractiveWorkspace } from '../components/LogicInteractiveWorkspace';
import {
  LogicAttemptOutcomeChip,
  LogicCorrectnessChip,
  LogicDifficultyChip,
  LogicProvenanceChip,
  LogicStatusChip,
} from '../components/LogicPuzzleChips';
import {
  LogicCompleteRevisionDialog,
  LogicScheduleRevisionDialog,
} from '../components/LogicRevisionDialogs';
import {
  LOGIC_PUZZLE_ROUTES,
  LOGIC_PUZZLE_STATUS_LABELS,
  LOGIC_PUZZLE_STATUS_OPTIONS,
  LOGIC_PUZZLE_TYPE_LABELS,
  LOGIC_PUZZLE_WORKSPACE_LABELS,
} from '../constants';
import {
  canRevealNextHint,
  evaluatePuzzleAnswer,
  getVisibleHints,
  hasRecordedReasoningBeforeSolution,
} from '../lib/hints';
import { buildPuzzleViews } from '../lib/progress';
import { classifyRevision } from '../lib/revision-schedule';
import { useLogicPuzzleStore } from '../store';

import type {
  LogicPuzzleAttemptInput,
  LogicPuzzleAttemptOutcome,
  LogicPuzzleRevisionOutcome,
  LogicPuzzleStatus,
} from '../types';

const bucketLabels = {
  overdue: 'Overdue',
  today: 'Due today',
  upcoming: 'Upcoming',
} as const;

export function LogicPuzzleDetailPage() {
  const { puzzleId } = useParams<{ puzzleId: string }>();
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.show);

  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);
  const settings = useLogicPuzzleStore((state) => state.settings);
  const trackerId = useLogicPuzzleStore((state) => state.trackerId);

  const updateStatus = useLogicPuzzleStore((state) => state.updateStatus);
  const saveWorkspaceDraft = useLogicPuzzleStore((state) => state.saveWorkspaceDraft);
  const revealNextHint = useLogicPuzzleStore((state) => state.revealNextHint);
  const markSolutionRevealed = useLogicPuzzleStore((state) => state.markSolutionRevealed);
  const recordAttempt = useLogicPuzzleStore((state) => state.recordAttempt);
  const removeCustomPuzzle = useLogicPuzzleStore((state) => state.removeCustomPuzzle);
  const scheduleRevision = useLogicPuzzleStore((state) => state.scheduleRevision);
  const completeRevision = useLogicPuzzleStore((state) => state.completeRevision);
  const rescheduleRevision = useLogicPuzzleStore((state) => state.rescheduleRevision);

  const views = useMemo(
    () => buildPuzzleViews(categories, puzzles, trackerId ?? '', progress, revisions, attempts),
    [categories, puzzles, trackerId, progress, revisions, attempts],
  );

  const puzzle = useMemo(
    () => views.find((item) => item.id === puzzleId) ?? null,
    [views, puzzleId],
  );

  const puzzleBySlug = useMemo(() => new Map(views.map((item) => [item.slug, item])), [views]);

  const puzzleAttempts = useMemo(
    () =>
      attempts
        .filter((attempt) => attempt.puzzleId === puzzleId)
        .sort((a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()),
    [attempts, puzzleId],
  );

  const [draftReasoning, setDraftReasoning] = useState('');
  const [draftAnswer, setDraftAnswer] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [workspaceState, setWorkspaceState] = useState<Record<string, unknown>>({});
  const [draftDirty, setDraftDirty] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [revealingHint, setRevealingHint] = useState(false);

  // Never auto-reveal solution when opening or switching puzzles!
  const [solutionVisible, setSolutionVisible] = useState(false);
  const [confirmEarlyReveal, setConfirmEarlyReveal] = useState(false);

  const [attemptOpen, setAttemptOpen] = useState(false);
  const [defaultAttemptOutcome, setDefaultAttemptOutcome] =
    useState<LogicPuzzleAttemptOutcome>('solved');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [completeRevisionOpen, setCompleteRevisionOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setSolutionVisible(false);
    setConfirmEarlyReveal(false);
    setDraftDirty(false);

    if (puzzle) {
      setDraftReasoning(puzzle.progress.reasoningDraft);
      setDraftAnswer(puzzle.progress.submittedAnswer);
      setDraftNotes(puzzle.progress.notes);
      setWorkspaceState(puzzle.progress.workspaceState);
    }
    // Intentionally re-initialize local workspace fields when switching puzzles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzleId]);

  if (!puzzle) {
    return (
      <div className="space-y-5">
        <Button
          component={Link}
          to={LOGIC_PUZZLE_ROUTES.puzzles}
          variant="outlined"
          size="small"
          startIcon={<ArrowBackRounded fontSize="small" />}
        >
          Puzzle Library
        </Button>
        <EmptyState
          title="Puzzle not found"
          description="This logic puzzle does not exist or may have been removed."
        />
      </div>
    );
  }

  const { progress: puzzleProgress } = puzzle;
  const visibleHints = getVisibleHints(puzzle.hints, puzzleProgress.hintsRevealed);
  const hasMoreHints = canRevealNextHint(puzzle.hints, puzzleProgress.hintsRevealed);
  const answerEvaluation = evaluatePuzzleAnswer(
    draftAnswer,
    puzzle.canonicalAnswer,
    puzzle.acceptedAnswers,
  );
  const hasReasoningRecorded = hasRecordedReasoningBeforeSolution(
    draftReasoning || puzzleProgress.reasoningDraft,
    puzzleAttempts.length,
  );

  const relatedPuzzles = puzzle.relatedPuzzleSlugs
    .map((slug) => puzzleBySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const nextRevision = puzzle.nextRevision;

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      await saveWorkspaceDraft(puzzle.id, {
        reasoningDraft: draftReasoning,
        submittedAnswer: draftAnswer,
        notes: draftNotes,
        workspaceState,
      });
      setDraftDirty(false);
      showToast('Reasoning workspace saved.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not save reasoning draft.'), 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRevealHint = async () => {
    setRevealingHint(true);
    try {
      const count = await revealNextHint(puzzle.id);
      showToast(`Hint ${count} of ${puzzle.hints.length} unlocked.`, 'info');
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not unlock the next hint.'), 'error');
    } finally {
      setRevealingHint(false);
    }
  };

  const handleRequestSolutionReveal = () => {
    if (!hasReasoningRecorded && !confirmEarlyReveal) {
      setConfirmEarlyReveal(true);
      return;
    }

    setSolutionVisible(true);
    setConfirmEarlyReveal(false);
    void markSolutionRevealed(puzzle.id);
  };

  const handleStatusChange = async (nextStatus: LogicPuzzleStatus) => {
    if (nextStatus === puzzleProgress.status) {
      return;
    }

    setStatusSaving(true);
    try {
      if (draftDirty) {
        await saveWorkspaceDraft(puzzle.id, {
          reasoningDraft: draftReasoning,
          submittedAnswer: draftAnswer,
          notes: draftNotes,
          workspaceState,
        });
        setDraftDirty(false);
      }

      await updateStatus(puzzle.id, nextStatus);
      showToast(`Status updated to ${LOGIC_PUZZLE_STATUS_LABELS[nextStatus]}.`, 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not update puzzle status.'), 'error');
    } finally {
      setStatusSaving(false);
      setResetOpen(false);
    }
  };

  const handleLogAttempt = async (input: LogicPuzzleAttemptInput) => {
    await saveWorkspaceDraft(puzzle.id, { workspaceState });
    await recordAttempt(puzzle.id, input);
    setDraftReasoning(input.reasoning);
    setDraftAnswer(input.submittedAnswer);
    setDraftNotes(input.notes);
    setDraftDirty(false);
    showToast(
      input.outcome === 'solved'
        ? 'Attempt logged and first spaced-repetition review scheduled!'
        : 'Reasoning attempt logged.',
      'success',
    );
  };

  const handleDeleteCustom = async () => {
    setDeleting(true);
    try {
      await removeCustomPuzzle(puzzle.id);
      showToast('Custom puzzle deleted.', 'success');
      navigate(LOGIC_PUZZLE_ROUTES.puzzles);
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not delete the custom puzzle.'), 'error');
      setDeleting(false);
    }
  };

  const openAttemptModal = (outcome: LogicPuzzleAttemptOutcome) => {
    setDefaultAttemptOutcome(outcome);
    setAttemptOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          component={Link}
          to={LOGIC_PUZZLE_ROUTES.puzzles}
          variant="outlined"
          size="small"
          startIcon={<ArrowBackRounded fontSize="small" />}
        >
          Puzzle Library
        </Button>

        {puzzle.isCustom && (
          <Button
            color="error"
            size="small"
            startIcon={<DeleteOutlineRounded fontSize="small" />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete custom puzzle
          </Button>
        )}
      </div>

      <SurfaceCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <LogicDifficultyChip difficulty={puzzle.difficulty} />
              <LogicStatusChip status={puzzleProgress.status} />
              <LogicProvenanceChip provenance={puzzle.provenance} />
              <Chip
                label={LOGIC_PUZZLE_TYPE_LABELS[puzzle.puzzleType] ?? puzzle.puzzleType}
                size="small"
                variant="outlined"
                sx={{ height: 22, fontSize: '0.6875rem' }}
              />
            </div>

            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{puzzle.title}</h1>
            <p className="mt-1 text-xs text-subtle">
              {puzzle.sourcePlatform}
              {puzzle.estimatedMinutes ? ` · ~${puzzle.estimatedMinutes} min target` : ''}
            </p>

            {puzzle.categories.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {puzzle.categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.title}
                    size="small"
                    variant="outlined"
                    component={Link}
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}?category=${cat.id}`}
                    clickable
                    sx={{ height: 22, fontSize: '0.6875rem' }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              size="small"
              variant="outlined"
              startIcon={<HistoryRounded fontSize="small" />}
              onClick={() => openAttemptModal('attempted')}
            >
              Log attempt
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<CheckCircleOutlineRounded fontSize="small" />}
              onClick={() => openAttemptModal('solved')}
            >
              Submit & mark solved
            </Button>
            {puzzle.sourceUrl && (
              <Button
                size="small"
                variant="outlined"
                endIcon={<OpenInNewRounded fontSize="small" />}
                component="a"
                href={puzzle.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Source link
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Status
            </p>
            <TextField
              select
              size="small"
              fullWidth
              value={puzzleProgress.status}
              disabled={statusSaving}
              onChange={(event) => {
                const next = event.target.value as LogicPuzzleStatus;
                if (next === 'not_started') {
                  setResetOpen(true);
                  return;
                }
                void handleStatusChange(next);
              }}
              sx={{ mt: 1 }}
            >
              {LOGIC_PUZZLE_STATUS_OPTIONS.map((status) => (
                <MenuItem key={status} value={status}>
                  {LOGIC_PUZZLE_STATUS_LABELS[status]}
                </MenuItem>
              ))}
            </TextField>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Attempts & Hints
            </p>
            <p className="mt-2 text-sm text-ink">
              {puzzle.attemptCount} {puzzle.attemptCount === 1 ? 'attempt' : 'attempts'} logged
            </p>
            <p className="mt-1 text-[11px] text-subtle">
              {puzzleProgress.hintsRevealed} of {puzzle.hints.length} hints unlocked
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              Solved
            </p>
            <p className="mt-2 text-sm text-ink">
              {puzzleProgress.solvedAt ? formatDate(puzzleProgress.solvedAt) : 'Not solved yet'}
            </p>
            <p className="mt-1 text-[11px] text-subtle">
              {puzzleProgress.lastAttemptedAt
                ? `Last active ${formatDateTime(puzzleProgress.lastAttemptedAt)}`
                : 'No attempts yet'}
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
                {bucketLabels[classifyRevision(nextRevision.dueAt)]} · step{' '}
                {nextRevision.intervalIndex + 1} ({nextRevision.intervalDays}d)
              </p>
            )}
          </div>
        </div>
      </SurfaceCard>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* 1. Problem Statement & Constraints */}
          <SectionCard
            title="Puzzle statement"
            description="Read every condition carefully before making assumptions."
          >
            <div className="space-y-4">
              <div className="whitespace-pre-wrap text-sm leading-7 text-ink">
                {puzzle.statement}
              </div>

              {puzzle.visualPrompt && (
                <div className="overflow-x-auto rounded-xl border border-line bg-canvas/70 p-3.5 font-mono text-xs leading-6 text-brand-strong">
                  <pre className="m-0 whitespace-pre">{puzzle.visualPrompt}</pre>
                </div>
              )}

              {puzzle.constraintsAssumptions.length > 0 && (
                <div className="rounded-xl border border-line bg-elevated/40 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                    Constraints & assumptions
                  </p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-5 text-muted">
                    {puzzle.constraintsAssumptions.map((constraint) => (
                      <li key={constraint}>{constraint}</li>
                    ))}
                  </ul>
                </div>
              )}

              {puzzle.expectedAnswerFormat && (
                <div className="rounded-xl border border-brand/20 bg-brand/5 px-3.5 py-2.5 text-xs text-muted">
                  <strong className="text-ink">Expected answer format: </strong>
                  {puzzle.expectedAnswerFormat}
                </div>
              )}
            </div>
          </SectionCard>

          {/* 2. Interactive Scratchpad (when applicable) */}
          {puzzle.workspaceType !== 'none' && (
            <SectionCard
              title={LOGIC_PUZZLE_WORKSPACE_LABELS[puzzle.workspaceType]}
              description="Interactive scratchpad to organize states, eliminations, or transfers."
            >
              <LogicInteractiveWorkspace
                workspaceType={puzzle.workspaceType}
                config={puzzle.workspaceConfig}
                state={workspaceState}
                onChange={(next) => {
                  setWorkspaceState(next);
                  setDraftDirty(true);
                }}
                onAppendToReasoning={(snippet) => {
                  setDraftReasoning((prev) =>
                    prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet,
                  );
                  setDraftDirty(true);
                }}
              />
            </SectionCard>
          )}

          {/* 3. Structured Reasoning & Final Answer Workspace */}
          <SectionCard
            title="Your reasoning workspace"
            description="Write down your deduction process before checking the solution. Your draft saves privately to your tracker."
            action={
              <Button
                size="small"
                variant={draftDirty ? 'contained' : 'outlined'}
                startIcon={<SaveOutlined fontSize="small" />}
                disabled={savingDraft}
                onClick={() => void handleSaveDraft()}
              >
                {savingDraft ? 'Saving…' : draftDirty ? 'Save draft' : 'Saved'}
              </Button>
            }
          >
            <div className="flex flex-col gap-4">
              <TextField
                label="Structured reasoning & deduction steps"
                placeholder="1. Key invariant or observation...\n2. Elimination of impossible cases...\n3. Why no better bound or alternative exists..."
                multiline
                minRows={6}
                fullWidth
                value={draftReasoning}
                onChange={(event) => {
                  setDraftReasoning(event.target.value);
                  setDraftDirty(true);
                }}
              />

              <TextField
                label="Your final answer"
                placeholder={
                  puzzle.expectedAnswerFormat ||
                  'Enter your concluded value, strategy, or verdict...'
                }
                size="small"
                fullWidth
                value={draftAnswer}
                onChange={(event) => {
                  setDraftAnswer(event.target.value);
                  setDraftDirty(true);
                }}
              />

              {draftAnswer.trim() && (
                <Alert
                  severity={answerEvaluation === 'matched' ? 'success' : 'info'}
                  sx={{ py: 0.5 }}
                >
                  {answerEvaluation === 'matched'
                    ? 'Your final answer matches the expected key! Make sure your logical proof handles every case, then log your solved attempt.'
                    : 'Answer recorded. Logic puzzles accept many equivalent wordings—log an attempt or compare your reasoning against the explanation when ready.'}
                </Alert>
              )}

              <TextField
                label="Personal notes & takeaways (optional)"
                placeholder="Patterns noticed, false starts to watch out for next time..."
                multiline
                minRows={2}
                fullWidth
                value={draftNotes}
                onChange={(event) => {
                  setDraftNotes(event.target.value);
                  setDraftDirty(true);
                }}
              />

              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button variant="contained" size="small" onClick={() => openAttemptModal('solved')}>
                  Mark Solved & Log Attempt
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  color="warning"
                  onClick={() => openAttemptModal('needs_revision')}
                >
                  Flag Needs Revision
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => openAttemptModal('attempted')}
                >
                  Save Partial Attempt
                </Button>
              </div>
            </div>
          </SectionCard>

          {/* 4. Gated Solution & Explanation (never auto-revealed) */}
          <SectionCard
            title="Solution & explanation"
            description="Hidden by default so you can develop your own deduction first."
            action={
              solutionVisible ? (
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<VisibilityOffOutlined fontSize="small" />}
                  onClick={() => setSolutionVisible(false)}
                >
                  Hide solution
                </Button>
              ) : undefined
            }
          >
            {!solutionVisible ? (
              <div className="space-y-3">
                {confirmEarlyReveal ? (
                  <Alert
                    severity="warning"
                    action={
                      <div className="flex gap-1.5">
                        <Button
                          size="small"
                          color="inherit"
                          onClick={() => setConfirmEarlyReveal(false)}
                        >
                          Write reasoning first
                        </Button>
                        <Button
                          size="small"
                          color="warning"
                          variant="contained"
                          onClick={() => {
                            setSolutionVisible(true);
                            setConfirmEarlyReveal(false);
                            void markSolutionRevealed(puzzle.id);
                          }}
                        >
                          Reveal anyway
                        </Button>
                      </div>
                    }
                  >
                    You haven&apos;t recorded your reasoning yet. Writing down even a partial
                    approach strengthens logical problem-solving far more than reading the answer
                    directly.
                  </Alert>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-elevated/40 p-4">
                    <p className="text-xs leading-5 text-muted">
                      {hasReasoningRecorded
                        ? 'Your reasoning is recorded. Reveal the canonical solution to self-evaluate your proof.'
                        : 'Record your reasoning above (or unlock a progressive hint on the right) before revealing the full proof.'}
                    </p>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<LockOpenRounded fontSize="small" />}
                      onClick={handleRequestSolutionReveal}
                    >
                      Reveal solution
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {puzzle.canonicalAnswer && (
                  <div className="rounded-xl border border-success/30 bg-success/10 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-success">
                      Canonical Answer
                    </p>
                    <p className="mt-1 text-sm font-medium leading-6 text-ink">
                      {puzzle.canonicalAnswer}
                    </p>
                  </div>
                )}

                {puzzle.solutionExplanation ? (
                  <div className="whitespace-pre-wrap text-sm leading-7 text-muted">
                    {puzzle.solutionExplanation}
                  </div>
                ) : (
                  <p className="text-sm text-subtle">
                    No separate explanation stored for this custom puzzle.
                  </p>
                )}
              </div>
            )}
          </SectionCard>

          {/* 5. Attempt History */}
          <SectionCard
            title="Attempt history"
            description="Every logged reasoning attempt on this puzzle, newest first."
            action={
              <Button
                size="small"
                startIcon={<HistoryRounded fontSize="small" />}
                onClick={() => openAttemptModal('attempted')}
              >
                Log attempt
              </Button>
            }
          >
            {puzzleAttempts.length === 0 ? (
              <p className="text-sm text-subtle">No attempts recorded for this puzzle yet.</p>
            ) : (
              <div className="space-y-3">
                {puzzleAttempts.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="space-y-2.5 rounded-xl border border-line bg-elevated/35 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-subtle">
                        {formatDateTime(attempt.attemptedAt)}
                        {attempt.timeSpentMinutes !== null
                          ? ` · ${attempt.timeSpentMinutes} min`
                          : ''}
                        {` · ${attempt.hintsUsed} hints`}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <LogicAttemptOutcomeChip outcome={attempt.outcome} />
                        <LogicCorrectnessChip isCorrect={attempt.isCorrect} />
                        {attempt.solvedIndependently && (
                          <Chip
                            label="Independent"
                            size="small"
                            color="success"
                            variant="outlined"
                            sx={{ height: 22, fontSize: '0.6875rem' }}
                          />
                        )}
                      </div>
                    </div>

                    {attempt.reasoning && (
                      <p className="whitespace-pre-wrap text-xs leading-5 text-ink">
                        {attempt.reasoning}
                      </p>
                    )}

                    {attempt.submittedAnswer && (
                      <p className="text-xs text-muted">
                        <strong className="text-ink">Answer: </strong>
                        {attempt.submittedAnswer}
                      </p>
                    )}

                    {attempt.notes && (
                      <p className="text-xs text-muted">
                        <strong className="text-ink">Takeaway: </strong>
                        {attempt.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          {/* Progressive Hints */}
          <SectionCard
            title="Progressive hints"
            description={
              puzzle.hints.length > 0
                ? `${visibleHints.length} of ${puzzle.hints.length} hint levels unlocked`
                : 'No hints configured for this puzzle'
            }
          >
            {puzzle.hints.length === 0 ? (
              <p className="text-sm text-subtle">
                This custom puzzle has no progressive hints attached.
              </p>
            ) : (
              <div className="space-y-3">
                {visibleHints.length === 0 ? (
                  <p className="text-xs leading-5 text-muted">
                    Stuck after testing a few angles? Unlock progressive hints one level at a time
                    without spoiling the final answer.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {visibleHints.map((hint) => (
                      <div
                        key={hint.level}
                        className="rounded-xl border border-warning/25 bg-warning/5 p-3.5"
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-warning">
                          Hint {hint.level}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-ink">{hint.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {hasMoreHints && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="warning"
                    disabled={revealingHint}
                    startIcon={<LightbulbOutlined fontSize="small" />}
                    onClick={() => void handleRevealHint()}
                  >
                    {revealingHint
                      ? 'Unlocking…'
                      : `Unlock Hint ${visibleHints.length + 1} of ${puzzle.hints.length}`}
                  </Button>
                )}
              </div>
            )}
          </SectionCard>

          {/* Revision Schedule */}
          <SectionCard
            title="Revision schedule"
            description="Spaced-repetition review to reinforce the underlying reasoning pattern."
            action={
              <Button
                size="small"
                startIcon={<ScheduleRounded fontSize="small" />}
                onClick={() => setScheduleOpen(true)}
              >
                {nextRevision ? 'Replace' : 'Schedule'}
              </Button>
            }
          >
            {nextRevision ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-brand/20 bg-brand/5 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">
                      {formatDateTime(nextRevision.dueAt)}
                    </p>
                    <span className="rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand-strong">
                      {bucketLabels[classifyRevision(nextRevision.dueAt)]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Step {nextRevision.intervalIndex + 1} · {nextRevision.intervalDays} day interval
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => setCompleteRevisionOpen(true)}
                  >
                    Complete review
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => setRescheduleOpen(true)}>
                    Reschedule
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs leading-5 text-muted">
                No spaced review is scheduled yet. Marking a puzzle Solved automatically schedules
                its first review, or you can schedule one manually above.
              </p>
            )}
          </SectionCard>

          {/* Tags & Related Puzzles */}
          {puzzle.tags.length > 0 && (
            <SectionCard title="Reasoning tags" description="Core concepts involved.">
              <div className="flex flex-wrap gap-1.5">
                {puzzle.tags.map((tag) => (
                  <Chip
                    key={tag}
                    label={tag}
                    size="small"
                    variant="outlined"
                    sx={{ height: 22, fontSize: '0.6875rem' }}
                  />
                ))}
              </div>
            </SectionCard>
          )}

          {relatedPuzzles.length > 0 && (
            <SectionCard
              title="Related puzzles"
              description="Practice connected invariants and reasoning structures."
            >
              <div className="space-y-2">
                {relatedPuzzles.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${rel.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-elevated/40 p-3 transition-colors hover:border-line-strong hover:bg-elevated"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{rel.title}</p>
                      <p className="text-[11px] text-subtle">{rel.primaryCategoryTitle}</p>
                    </div>
                    <LogicDifficultyChip difficulty={rel.difficulty} />
                  </Link>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Source & Provenance */}
          <SectionCard title="Provenance & attribution" description="Origin of this problem entry.">
            <div className="space-y-2 text-xs leading-5 text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <LogicProvenanceChip provenance={puzzle.provenance} />
                <span className="font-medium text-ink">{puzzle.sourcePlatform}</span>
              </div>
              {puzzle.sources[0]?.attributionNote && <p>{puzzle.sources[0].attributionNote}</p>}
              {puzzle.sourceUrl && (
                <Button
                  size="small"
                  variant="outlined"
                  endIcon={<OpenInNewRounded fontSize="small" />}
                  component="a"
                  href={puzzle.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open original URL
                </Button>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      <LogicAttemptDialog
        open={attemptOpen}
        puzzleTitle={puzzle.title}
        canonicalAnswer={puzzle.canonicalAnswer}
        acceptedAnswers={puzzle.acceptedAnswers}
        hintsRevealed={puzzleProgress.hintsRevealed}
        solutionRevealed={solutionVisible || puzzleProgress.solutionRevealed}
        initial={{
          outcome: defaultAttemptOutcome,
          reasoning: draftReasoning,
          submittedAnswer: draftAnswer,
          isCorrect:
            answerEvaluation === 'matched'
              ? true
              : defaultAttemptOutcome === 'solved'
                ? true
                : puzzleProgress.isCorrect,
          hintsUsed: Math.max(puzzleProgress.hintsUsed, puzzleProgress.hintsRevealed),
          timeSpentMinutes: puzzleProgress.timeSpentMinutes,
          notes: draftNotes,
        }}
        onClose={() => setAttemptOpen(false)}
        onSubmit={handleLogAttempt}
      />

      <LogicScheduleRevisionDialog
        open={scheduleOpen}
        title={nextRevision ? 'Replace scheduled revision' : 'Schedule revision'}
        puzzleTitle={puzzle.title}
        intervals={settings.revisionIntervals}
        initialIntervalIndex={nextRevision?.intervalIndex ?? 0}
        onClose={() => setScheduleOpen(false)}
        onSubmit={async (dueAt, days, index) => {
          await scheduleRevision(puzzle.id, dueAt, days, index);
          showToast('Revision scheduled.', 'success');
        }}
      />

      {nextRevision && (
        <LogicScheduleRevisionDialog
          open={rescheduleOpen}
          title="Reschedule revision"
          submitLabel="Reschedule"
          puzzleTitle={puzzle.title}
          intervals={settings.revisionIntervals}
          initialDueAt={nextRevision.dueAt}
          initialIntervalIndex={nextRevision.intervalIndex}
          onClose={() => setRescheduleOpen(false)}
          onSubmit={async (dueAt, days, index) => {
            await rescheduleRevision(nextRevision.id, dueAt, index);
            showToast(`Revision rescheduled (${days}d interval).`, 'success');
          }}
        />
      )}

      {nextRevision && (
        <LogicCompleteRevisionDialog
          open={completeRevisionOpen}
          puzzleTitle={puzzle.title}
          onClose={() => setCompleteRevisionOpen(false)}
          onSubmit={async (outcome: LogicPuzzleRevisionOutcome, notes: string) => {
            const plan = await completeRevision(nextRevision, outcome, notes);
            showToast(
              plan
                ? `Review completed! Next review in ${plan.intervalDays} ${
                    plan.intervalDays === 1 ? 'day' : 'days'
                  }.`
                : 'Review completed! Spaced-repetition cycle finished.',
              'success',
            );
          }}
        />
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset puzzle status?"
        description="This clears solved and last-attempted timestamps and skips any active scheduled revision. Your past attempts and reasoning notes are preserved."
        confirmLabel="Reset status"
        destructive
        loading={statusSaving}
        onConfirm={() => void handleStatusChange('not_started')}
        onClose={() => setResetOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete custom puzzle?"
        description={
          <>
            Permanently delete <strong className="text-ink">{puzzle.title}</strong> and its
            associated attempts and revisions?
          </>
        }
        confirmLabel="Delete puzzle"
        destructive
        loading={deleting}
        onConfirm={() => void handleDeleteCustom()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
