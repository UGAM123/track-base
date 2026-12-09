import { useMemo, useState } from 'react';
import {
  CheckCircleRounded,
  ClearRounded,
  HistoryRounded,
  PsychologyRounded,
  TimerRounded,
} from '@mui/icons-material';
import { Button, Chip, MenuItem, TextField } from '@mui/material';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { formatDateTime } from '@/lib/format';

import { LogicAttemptOutcomeChip, LogicCorrectnessChip } from '../components/LogicPuzzleChips';
import {
  LOGIC_PUZZLE_ATTEMPT_OUTCOMES,
  LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS,
  LOGIC_PUZZLE_ROUTES,
} from '../constants';
import { getAttemptAnalytics } from '../lib/analytics';
import { DEFAULT_ATTEMPT_FILTERS, filterAttempts } from '../lib/filters';
import { useLogicPuzzleStore } from '../store';

import type { LogicPuzzleAttemptFilters } from '../lib/filters';
import type { LogicPuzzleAttemptOutcome } from '../types';

export function LogicAttemptsPage() {
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const attempts = useLogicPuzzleStore((state) => state.attempts);

  const [filters, setFilters] = useState<LogicPuzzleAttemptFilters>(DEFAULT_ATTEMPT_FILTERS);

  const puzzlesById = useMemo(
    () => new Map(puzzles.map((puzzle) => [puzzle.id, puzzle])),
    [puzzles],
  );

  const stats = useMemo(() => getAttemptAnalytics(attempts), [attempts]);

  const filteredAttempts = useMemo(
    () => filterAttempts(attempts, puzzlesById, filters),
    [attempts, puzzlesById, filters],
  );

  const hasFilters =
    filters.query.trim() !== '' ||
    filters.outcome !== 'all' ||
    filters.independence !== 'all' ||
    filters.correctness !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reasoning journal"
        title="My Attempts"
        description="Review your recorded reasoning processes, final answers, hints used, and takeaways across every logic puzzle attempt."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Logged attempts"
          value={stats.total}
          hint={`${stats.solved} solved · ${stats.needsRevision} flagged for revision`}
          icon={<HistoryRounded fontSize="small" />}
          tone="brand"
        />
        <StatCard
          label="Independent solves"
          value={stats.independentSolves}
          hint={`${stats.independentSolveRate}% of solved attempts used no hints`}
          icon={<PsychologyRounded fontSize="small" />}
          tone="success"
        />
        <StatCard
          label="Evaluated accuracy"
          value={stats.evaluatedCount > 0 ? `${stats.accuracyRate}%` : '—'}
          hint={
            stats.evaluatedCount > 0
              ? `${stats.correctCount} correct of ${stats.evaluatedCount} self-evaluated`
              : 'Evaluate answers when logging attempts'
          }
          icon={<CheckCircleRounded fontSize="small" />}
          tone="neutral"
        />
        <StatCard
          label="Reasoning time"
          value={stats.totalMinutes > 0 ? `${stats.totalMinutes} min` : '—'}
          hint={
            stats.averageMinutes > 0
              ? `~${stats.averageMinutes} min avg · ${stats.averageHints} avg hints`
              : `${stats.totalHints} total hints used`
          }
          icon={<TimerRounded fontSize="small" />}
          tone="neutral"
        />
      </div>

      <SurfaceCard className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            size="small"
            label="Search reasoning & notes"
            placeholder="Puzzle title, invariant, takeaway…"
            value={filters.query}
            onChange={(event) => setFilters((prev) => ({ ...prev, query: event.target.value }))}
          />

          <TextField
            select
            size="small"
            label="Outcome"
            value={filters.outcome}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                outcome: event.target.value as LogicPuzzleAttemptOutcome | 'all',
              }))
            }
          >
            <MenuItem value="all">All outcomes</MenuItem>
            {LOGIC_PUZZLE_ATTEMPT_OUTCOMES.map((outcome) => (
              <MenuItem key={outcome} value={outcome}>
                {LOGIC_PUZZLE_ATTEMPT_OUTCOME_LABELS[outcome]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Independence"
            value={filters.independence}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                independence: event.target.value as LogicPuzzleAttemptFilters['independence'],
              }))
            }
          >
            <MenuItem value="all">All attempts</MenuItem>
            <MenuItem value="independent">Solved independently</MenuItem>
            <MenuItem value="with_assistance">Used hints or guidance</MenuItem>
          </TextField>

          <TextField
            select
            size="small"
            label="Correctness"
            value={filters.correctness}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                correctness: event.target.value as LogicPuzzleAttemptFilters['correctness'],
              }))
            }
          >
            <MenuItem value="all">All evaluations</MenuItem>
            <MenuItem value="correct">Correct</MenuItem>
            <MenuItem value="incorrect">Incorrect</MenuItem>
            <MenuItem value="ungraded">Not evaluated</MenuItem>
          </TextField>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between text-xs text-muted">
            <span>
              Showing {filteredAttempts.length} of {attempts.length} attempts
            </span>
            <Button
              size="small"
              color="inherit"
              startIcon={<ClearRounded fontSize="small" />}
              onClick={() => setFilters(DEFAULT_ATTEMPT_FILTERS)}
            >
              Reset filters
            </Button>
          </div>
        )}
      </SurfaceCard>

      {filteredAttempts.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            title={attempts.length === 0 ? 'No attempts recorded yet' : 'No matching attempts'}
            description={
              attempts.length === 0
                ? 'Solve a logic puzzle and save your reasoning process to start building your journal.'
                : 'Try broadening your search or clearing the active filters.'
            }
            action={
              attempts.length === 0 ? (
                <Button
                  component={Link}
                  to={LOGIC_PUZZLE_ROUTES.puzzles}
                  variant="contained"
                  size="small"
                >
                  Open puzzle library
                </Button>
              ) : undefined
            }
          />
        </SurfaceCard>
      ) : (
        <div className="space-y-4">
          {filteredAttempts.map((attempt) => {
            const puzzle = puzzlesById.get(attempt.puzzleId);
            return (
              <SurfaceCard key={attempt.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${attempt.puzzleId}`}
                      className="text-base font-semibold text-ink hover:text-brand-strong"
                    >
                      {puzzle?.title ?? 'Logic Puzzle'}
                    </Link>
                    <p className="mt-0.5 text-xs text-subtle">
                      {formatDateTime(attempt.attemptedAt)}
                      {attempt.timeSpentMinutes !== null
                        ? ` · ${attempt.timeSpentMinutes} min spent`
                        : ''}
                      {` · ${attempt.hintsUsed} ${attempt.hintsUsed === 1 ? 'hint' : 'hints'} used`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <LogicAttemptOutcomeChip outcome={attempt.outcome} />
                    <LogicCorrectnessChip isCorrect={attempt.isCorrect} />
                    <Chip
                      label={attempt.solvedIndependently ? 'Independent' : 'Assisted'}
                      size="small"
                      color={attempt.solvedIndependently ? 'success' : 'default'}
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.6875rem' }}
                    />
                  </div>
                </div>

                {attempt.reasoning && (
                  <div className="rounded-xl border border-line bg-elevated/40 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                      Reasoning & Approach
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-ink">
                      {attempt.reasoning}
                    </p>
                  </div>
                )}

                {(attempt.submittedAnswer || attempt.notes) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {attempt.submittedAnswer && (
                      <div className="rounded-xl border border-line bg-canvas/40 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                          Final Answer
                        </p>
                        <p className="mt-1 text-xs leading-5 text-ink">{attempt.submittedAnswer}</p>
                      </div>
                    )}
                    {attempt.notes && (
                      <div className="rounded-xl border border-line bg-canvas/40 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                          Notes & Lessons Learned
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-muted">
                          {attempt.notes}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
