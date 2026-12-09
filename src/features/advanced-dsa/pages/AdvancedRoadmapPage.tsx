import { useMemo, useState } from 'react';
import { Button } from '@mui/material';
import { RestartAltRounded } from '@mui/icons-material';

import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

import { AdvancedRoadmapFilterBar } from '../components/AdvancedRoadmapFilterBar';
import { AdvancedRoadmapView } from '../components/AdvancedRoadmapView';
import { collectCategories, collectPlatforms, collectTechniques } from '../lib/progress';
import {
  countRoadmapProblems,
  DEFAULT_ADVANCED_ROADMAP_FILTERS,
  filterAdvancedRoadmap,
} from '../lib/roadmap';
import { useAdvancedDsaStore } from '../store';

import type { AdvancedRoadmapFilters } from '../lib/roadmap';

export function AdvancedRoadmapPage() {
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const [filters, setFilters] = useState<AdvancedRoadmapFilters>(DEFAULT_ADVANCED_ROADMAP_FILTERS);

  const filteredRoadmap = useMemo(
    () => filterAdvancedRoadmap(roadmap, progress, filters),
    [roadmap, progress, filters],
  );
  const platforms = useMemo(() => collectPlatforms(roadmap), [roadmap]);
  const categories = useMemo(() => collectCategories(roadmap), [roadmap]);
  const techniques = useMemo(() => collectTechniques(roadmap), [roadmap]);
  const totalProblems = useMemo(() => countRoadmapProblems(roadmap), [roadmap]);
  const visibleProblems = useMemo(() => countRoadmapProblems(filteredRoadmap), [filteredRoadmap]);

  function updateFilters(patch: Partial<AdvancedRoadmapFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Study path"
        title="Roadmap"
        description={`${roadmap.length} advanced phases · ${totalProblems} curated problems. Work top to bottom, or filter to one pattern or provider.`}
      />

      <AdvancedRoadmapFilterBar
        filters={filters}
        platforms={platforms}
        categories={categories}
        techniques={techniques}
        onChange={updateFilters}
        onReset={() => setFilters(DEFAULT_ADVANCED_ROADMAP_FILTERS)}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted">
          Showing {visibleProblems} of {totalProblems} problems
        </p>
      </div>

      {filteredRoadmap.length > 0 ? (
        <AdvancedRoadmapView phases={filteredRoadmap} progressByProblemId={progress} />
      ) : (
        <EmptyState
          title="No roadmap matches"
          description="Try a different search term or clear the filters to see the full advanced path."
          action={
            <Button
              variant="outlined"
              size="small"
              startIcon={<RestartAltRounded fontSize="small" />}
              onClick={() => setFilters(DEFAULT_ADVANCED_ROADMAP_FILTERS)}
            >
              Reset filters
            </Button>
          }
        />
      )}
    </div>
  );
}
