import { Accordion, AccordionDetails, AccordionSummary, IconButton, Tooltip } from '@mui/material';
import { ExpandMoreRounded, OpenInNewRounded } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { ProgressBar } from '@/components/ui/ProgressBar';

import { ADVANCED_ROUTES } from '../constants';
import { completionPercent, getPhaseProblemIds, statusFor } from '../lib/progress';
import { AdvancedDifficultyChip, AdvancedStatusChip } from './AdvancedChips';

import type { AdvancedPhase, AdvancedProblem, AdvancedProgress } from '../types';

interface AdvancedRoadmapViewProps {
  phases: AdvancedPhase[];
  progressByProblemId: Map<string, AdvancedProgress>;
}

export function AdvancedRoadmapView({ phases, progressByProblemId }: AdvancedRoadmapViewProps) {
  return (
    <div className="space-y-3">
      {phases.map((phase) => (
        <AdvancedPhaseSection
          key={phase.id}
          phase={phase}
          progressByProblemId={progressByProblemId}
        />
      ))}
    </div>
  );
}

function AdvancedPhaseSection({
  phase,
  progressByProblemId,
}: {
  phase: AdvancedPhase;
  progressByProblemId: Map<string, AdvancedProgress>;
}) {
  const problemIds = getPhaseProblemIds(phase);
  const solved = problemIds.filter(
    (problemId) => statusFor(progressByProblemId, problemId) === 'solved',
  ).length;
  const percent = completionPercent(solved, problemIds.length);

  return (
    <Accordion
      defaultExpanded
      disableGutters
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '16px !important',
        bgcolor: 'background.paper',
        backgroundImage: 'none',
        '&::before': { display: 'none' },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreRounded />}
        sx={{ px: { xs: 2, sm: 2.5 }, '& .MuiAccordionSummary-content': { my: 1.75 } }}
      >
        <div className="min-w-0 flex-1 pr-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-ink">{phase.title}</h2>
            <span className="text-xs text-subtle">
              {problemIds.length} {problemIds.length === 1 ? 'problem' : 'problems'}
            </span>
          </div>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-muted">{phase.description}</p>
          <ProgressBar
            label={`${solved} of ${problemIds.length} solved`}
            value={percent}
            className="mt-3 max-w-md"
          />
        </div>
      </AccordionSummary>

      <AccordionDetails sx={{ px: { xs: 2, sm: 2.5 }, pt: 0, pb: 2.5 }}>
        <ol className="divide-y divide-line border-t border-line">
          {phase.problems.map((problem, index) => (
            <AdvancedRoadmapProblemRow
              key={problem.id}
              problem={problem}
              index={index + 1}
              status={statusFor(progressByProblemId, problem.id)}
            />
          ))}
        </ol>
      </AccordionDetails>
    </Accordion>
  );
}

function AdvancedRoadmapProblemRow({
  problem,
  index,
  status,
}: {
  problem: AdvancedProblem;
  index: number;
  status: AdvancedProgress['status'];
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold tabular-nums text-subtle">
        {index}
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={`${ADVANCED_ROUTES.problems}/${problem.id}`}
          className="block truncate text-sm font-medium text-ink hover:text-brand-strong"
        >
          {problem.title}
        </Link>
        <p className="mt-0.5 text-[11px] text-subtle">
          {problem.platform} · {problem.externalId}
          {problem.categories.length > 0
            ? ` · ${problem.categories.map((category) => category.title).join(', ')}`
            : ''}
        </p>
      </div>
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        <AdvancedDifficultyChip difficulty={problem.internalDifficulty} />
        <AdvancedStatusChip status={status} />
      </div>
      {problem.url && (
        <Tooltip title="Open problem">
          <IconButton
            size="small"
            component="a"
            href={problem.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${problem.title} in a new tab`}
          >
            <OpenInNewRounded fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </li>
  );
}
