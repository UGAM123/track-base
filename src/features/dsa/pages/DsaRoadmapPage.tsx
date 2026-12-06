import { useMemo, useState } from 'react';
import { Button } from '@mui/material';
import { RestartAltRounded } from '@mui/icons-material';

import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

import { DsaRoadmapFilterBar } from '../components/DsaRoadmapFilterBar';
import { DsaRoadmapView } from '../components/DsaRoadmapView';
import {
  countRoadmapProblems,
  DEFAULT_ROADMAP_FILTERS,
  filterRoadmap,
  getRoadmapPlatforms,
} from '../lib/roadmap';
import { useDsaStore } from '../store';

import type { DsaRoadmapFilters } from '../lib/roadmap';

export function DsaRoadmapPage() {
  const roadmap = useDsaStore((state) => state.roadmap);
  const progress = useDsaStore((state) => state.progress);
  const [filters, setFilters] = useState<DsaRoadmapFilters>(DEFAULT_ROADMAP_FILTERS);

  const filteredRoadmap = useMemo(
    () => filterRoadmap(roadmap, progress, filters),
    [roadmap, progress, filters],
  );
  const platforms = useMemo(() => getRoadmapPlatforms(roadmap), [roadmap]);
  const totalProblems = useMemo(() => countRoadmapProblems(roadmap), [roadmap]);
  const visibleProblems = useMemo(() => countRoadmapProblems(filteredRoadmap), [filteredRoadmap]);
  const topicCount = useMemo(
    () => roadmap.reduce((count, phase) => count + phase.topics.length, 0),
    [roadmap],
  );

  function updateFilters(patch: Partial<DsaRoadmapFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Study path"
        title="Roadmap"
        description={`${roadmap.length} phases · ${topicCount} topics · ${totalProblems} problems. Work top to bottom, or filter to a specific pattern.`}
      />

      <DsaRoadmapFilterBar
        filters={filters}
        platforms={platforms}
        onChange={updateFilters}
        onReset={() => setFilters(DEFAULT_ROADMAP_FILTERS)}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted">
          Showing {visibleProblems} of {totalProblems} problems
        </p>
      </div>

      {filteredRoadmap.length > 0 ? (
        <DsaRoadmapView phases={filteredRoadmap} progressByProblemId={progress} />
      ) : (
        <EmptyState
          title="No roadmap matches"
          description="Try a different search term or clear the filters to see the full path."
          action={
            <Button
              variant="outlined"
              size="small"
              startIcon={<RestartAltRounded fontSize="small" />}
              onClick={() => setFilters(DEFAULT_ROADMAP_FILTERS)}
            >
              Reset filters
            </Button>
          }
        />
      )}
    </div>
  );
}
