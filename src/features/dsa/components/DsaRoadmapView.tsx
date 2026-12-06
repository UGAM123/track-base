import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import { ExpandMoreRounded, OpenInNewRounded } from '@mui/icons-material';
import { Link } from 'react-router-dom';

import { ProgressBar } from '@/components/ui/ProgressBar';

import { DSA_ROUTES } from '../constants';
import { getPhaseProblemIds, getTopicProgress, statusFor } from '../lib/progress';
import { DsaDifficultyChip, DsaStatusChip } from './DsaChips';

import type { DsaPhase, DsaProblem, DsaProgress, DsaTopic } from '../types';

interface DsaRoadmapViewProps {
  phases: DsaPhase[];
  progressByProblemId: Map<string, DsaProgress>;
}

export function DsaRoadmapView({ phases, progressByProblemId }: DsaRoadmapViewProps) {
  return (
    <div className="space-y-3">
      {phases.map((phase) => (
        <DsaPhaseSection key={phase.id} phase={phase} progressByProblemId={progressByProblemId} />
      ))}
    </div>
  );
}

function DsaPhaseSection({
  phase,
  progressByProblemId,
}: {
  phase: DsaPhase;
  progressByProblemId: Map<string, DsaProgress>;
}) {
  const problemIds = getPhaseProblemIds(phase);
  const solved = problemIds.filter(
    (problemId) => statusFor(progressByProblemId, problemId) === 'solved',
  ).length;
  const percent = problemIds.length === 0 ? 0 : Math.round((solved / problemIds.length) * 100);
  const topicCount = phase.topics.length;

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
              {topicCount} {topicCount === 1 ? 'topic' : 'topics'} · {problemIds.length} problems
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
        <div className="space-y-3">
          {phase.topics.map((topic) => (
            <DsaTopicSection
              key={topic.id}
              topic={topic}
              progressByProblemId={progressByProblemId}
            />
          ))}
        </div>
      </AccordionDetails>
    </Accordion>
  );
}

function DsaTopicSection({
  topic,
  progressByProblemId,
}: {
  topic: DsaTopic;
  progressByProblemId: Map<string, DsaProgress>;
}) {
  const progress = getTopicProgress(topic, progressByProblemId);

  return (
    <section className="rounded-xl border border-line bg-elevated/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{topic.title}</h3>
            <span className="text-[11px] text-subtle">
              {progress.total} {progress.total === 1 ? 'problem' : 'problems'}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted">{topic.description}</p>
          {topic.prerequisites.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-subtle">
                Prerequisites
              </span>
              {topic.prerequisites.map((prerequisite) => (
                <Chip
                  key={prerequisite.id}
                  label={prerequisite.title}
                  size="small"
                  variant="outlined"
                  sx={{ height: 22, fontSize: '0.6875rem' }}
                />
              ))}
            </div>
          )}
        </div>
        <div className="w-full sm:w-48 sm:shrink-0">
          <ProgressBar
            label={`${progress.solved}/${progress.total} solved`}
            value={progress.percent}
            helper={
              progress.needsRevision > 0
                ? `${progress.needsRevision} need revision`
                : `${progress.attempted} in progress`
            }
          />
        </div>
      </div>

      <ol className="mt-4 divide-y divide-line border-t border-line">
        {topic.problems.map((item, index) => (
          <DsaRoadmapProblemRow
            key={item.problem.id}
            problem={item.problem}
            index={index + 1}
            status={statusFor(progressByProblemId, item.problem.id)}
          />
        ))}
      </ol>
    </section>
  );
}

function DsaRoadmapProblemRow({
  problem,
  index,
  status,
}: {
  problem: DsaProblem;
  index: number;
  status: DsaProgress['status'];
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold tabular-nums text-subtle">
        {index}
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={`${DSA_ROUTES.problems}/${problem.id}`}
          className="block truncate text-sm font-medium text-ink hover:text-brand-strong"
        >
          {problem.title}
        </Link>
        <p className="mt-0.5 text-[11px] text-subtle">
          {problem.platform}
          {problem.problemNumber ? ` · #${problem.problemNumber}` : ''}
        </p>
      </div>
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        <DsaDifficultyChip difficulty={problem.difficulty} />
        <DsaStatusChip status={status} />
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
