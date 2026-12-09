import { useMemo, useState } from 'react';
import { Button, Chip, InputAdornment, MenuItem, TextField } from '@mui/material';
import { RestartAltRounded, SearchRounded } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { formatDate } from '@/lib/format';

import { AdvancedDifficultyChip, AdvancedStatusChip } from '../components/AdvancedChips';
import {
  ADVANCED_DIFFICULTIES,
  ADVANCED_DIFFICULTY_LABELS,
  ADVANCED_ROUTES,
  ADVANCED_STATUS_LABELS,
  ADVANCED_STATUS_OPTIONS,
} from '../constants';
import {
  buildProblemViews,
  collectCategories,
  collectPlatforms,
  collectTechniques,
} from '../lib/progress';
import { useAdvancedDsaStore } from '../store';

import type { DataTableColumn } from '@/components/ui/DataTable';
import type { AdvancedProblemStatus, AdvancedProblemView } from '../types';

type ProblemSort = 'title' | 'difficulty' | 'status' | 'recent' | 'attempts';

const difficultyRank = { advanced: 0, very_advanced: 1, expert: 2 } as const;
const statusRank: Record<AdvancedProblemStatus, number> = {
  solved: 0,
  needs_revision: 1,
  attempted: 2,
  not_started: 3,
};

interface ProblemFilters {
  search: string;
  difficulty: AdvancedProblemView['internalDifficulty'] | 'all';
  status: AdvancedProblemStatus | 'all';
  platform: string | 'all';
  category: string | 'all';
  technique: string | 'all';
  sort: ProblemSort;
}

const defaultFilters: ProblemFilters = {
  search: '',
  difficulty: 'all',
  status: 'all',
  platform: 'all',
  category: 'all',
  technique: 'all',
  sort: 'title',
};

export function AdvancedProblemsPage() {
  const navigate = useNavigate();
  const roadmap = useAdvancedDsaStore((state) => state.roadmap);
  const progress = useAdvancedDsaStore((state) => state.progress);
  const revisions = useAdvancedDsaStore((state) => state.revisions);
  const attempts = useAdvancedDsaStore((state) => state.attempts);
  const trackerId = useAdvancedDsaStore((state) => state.trackerId);

  const [filters, setFilters] = useState<ProblemFilters>(defaultFilters);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const views = useMemo(
    () => buildProblemViews(roadmap, trackerId ?? '', progress, revisions, attempts),
    [roadmap, trackerId, progress, revisions, attempts],
  );
  const platforms = useMemo(() => collectPlatforms(roadmap), [roadmap]);
  const categories = useMemo(() => collectCategories(roadmap), [roadmap]);
  const techniques = useMemo(() => collectTechniques(roadmap), [roadmap]);

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const matching = views.filter((view) => {
      if (filters.difficulty !== 'all' && view.internalDifficulty !== filters.difficulty) {
        return false;
      }

      if (filters.platform !== 'all' && view.platform !== filters.platform) {
        return false;
      }

      if (
        filters.category !== 'all' &&
        !view.categories.some((category) => category.id === filters.category)
      ) {
        return false;
      }

      if (filters.technique !== 'all' && !view.techniques.includes(filters.technique)) {
        return false;
      }

      if (filters.status !== 'all' && view.progress.status !== filters.status) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        view.title.toLowerCase().includes(query) ||
        view.slug.toLowerCase().includes(query) ||
        view.platform.toLowerCase().includes(query) ||
        view.externalId.toLowerCase().includes(query) ||
        view.phaseTitle.toLowerCase().includes(query) ||
        view.techniques.some((technique) => technique.toLowerCase().includes(query)) ||
        view.categories.some((category) => category.title.toLowerCase().includes(query))
      );
    });

    return matching.sort((a, b) => {
      switch (filters.sort) {
        case 'difficulty':
          return (
            difficultyRank[a.internalDifficulty] - difficultyRank[b.internalDifficulty] ||
            a.title.localeCompare(b.title)
          );
        case 'status':
          return (
            statusRank[a.progress.status] - statusRank[b.progress.status] ||
            a.title.localeCompare(b.title)
          );
        case 'recent': {
          const aTime = a.progress.lastAttemptedAt
            ? new Date(a.progress.lastAttemptedAt).getTime()
            : 0;
          const bTime = b.progress.lastAttemptedAt
            ? new Date(b.progress.lastAttemptedAt).getTime()
            : 0;
          return bTime - aTime || a.title.localeCompare(b.title);
        }
        case 'attempts':
          return b.attemptCount - a.attemptCount || a.title.localeCompare(b.title);
        default:
          return a.title.localeCompare(b.title);
      }
    });
  }, [views, filters]);

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage],
  );

  const columns: DataTableColumn<AdvancedProblemView>[] = useMemo(
    () => [
      {
        id: 'problem',
        header: 'Problem',
        render: (row) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{row.title}</p>
            <p className="mt-0.5 text-[11px] text-subtle">
              {row.platform} · {row.externalId} · {row.phaseTitle}
            </p>
          </div>
        ),
      },
      {
        id: 'difficulty',
        header: 'Difficulty',
        width: '140px',
        render: (row) => <AdvancedDifficultyChip difficulty={row.internalDifficulty} />,
      },
      {
        id: 'categories',
        header: 'Categories',
        hideBelow: 'lg',
        render: (row) => (
          <div className="flex flex-wrap gap-1">
            {row.categories.slice(0, 2).map((category) => (
              <Chip
                key={category.id}
                label={category.title}
                size="small"
                variant="outlined"
                sx={{ height: 22, fontSize: '0.6875rem' }}
              />
            ))}
            {row.categories.length > 2 && (
              <Chip
                label={`+${row.categories.length - 2}`}
                size="small"
                variant="outlined"
                sx={{ height: 22, fontSize: '0.6875rem' }}
              />
            )}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        width: '140px',
        render: (row) => <AdvancedStatusChip status={row.progress.status} />,
      },
      {
        id: 'revision',
        header: 'Next revision',
        width: '130px',
        hideBelow: 'md',
        render: (row) =>
          row.nextRevision ? (
            <span className="text-xs text-muted">{formatDate(row.nextRevision.dueAt)}</span>
          ) : (
            <span className="text-xs text-subtle">—</span>
          ),
      },
      {
        id: 'attempts',
        header: 'Attempts',
        width: '90px',
        align: 'center',
        hideBelow: 'sm',
        render: (row) => (
          <span className="text-xs tabular-nums text-muted">{row.attemptCount}</span>
        ),
      },
    ],
    [],
  );

  function updateFilters(patch: Partial<ProblemFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
  }

  const hasFilters =
    filters.search !== '' ||
    filters.difficulty !== 'all' ||
    filters.status !== 'all' ||
    filters.platform !== 'all' ||
    filters.category !== 'all' ||
    filters.technique !== 'all' ||
    filters.sort !== 'title';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Problem library"
        title="Problems"
        description="Search and filter the advanced library by category, internal difficulty, platform, status, and technique."
      />

      <div className="space-y-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <TextField
            size="small"
            fullWidth
            placeholder="Search by title, technique, category, or id"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            size="small"
            label="Internal difficulty"
            value={filters.difficulty}
            onChange={(event) =>
              updateFilters({
                difficulty: event.target.value as ProblemFilters['difficulty'],
              })
            }
          >
            <MenuItem value="all">All difficulties</MenuItem>
            {ADVANCED_DIFFICULTIES.map((difficulty) => (
              <MenuItem key={difficulty} value={difficulty}>
                {ADVANCED_DIFFICULTY_LABELS[difficulty]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Status"
            value={filters.status}
            onChange={(event) =>
              updateFilters({ status: event.target.value as ProblemFilters['status'] })
            }
          >
            <MenuItem value="all">All statuses</MenuItem>
            {ADVANCED_STATUS_OPTIONS.map((status) => (
              <MenuItem key={status} value={status}>
                {ADVANCED_STATUS_LABELS[status]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Platform"
            value={filters.platform}
            onChange={(event) => updateFilters({ platform: event.target.value })}
          >
            <MenuItem value="all">All platforms</MenuItem>
            {platforms.map((platform) => (
              <MenuItem key={platform} value={platform}>
                {platform}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Category"
            value={filters.category}
            onChange={(event) => updateFilters({ category: event.target.value })}
          >
            <MenuItem value="all">All categories</MenuItem>
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.title}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Technique"
            value={filters.technique}
            onChange={(event) => updateFilters({ technique: event.target.value })}
          >
            <MenuItem value="all">All techniques</MenuItem>
            {techniques.map((technique) => (
              <MenuItem key={technique} value={technique}>
                {technique}
              </MenuItem>
            ))}
          </TextField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <TextField
              select
              size="small"
              label="Sort by"
              value={filters.sort}
              onChange={(event) => updateFilters({ sort: event.target.value as ProblemSort })}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="title">Title</MenuItem>
              <MenuItem value="difficulty">Difficulty</MenuItem>
              <MenuItem value="status">Status</MenuItem>
              <MenuItem value="recent">Recently attempted</MenuItem>
              <MenuItem value="attempts">Most attempts</MenuItem>
            </TextField>
            <p className="text-xs text-muted">
              {filtered.length} {filtered.length === 1 ? 'problem' : 'problems'}
            </p>
          </div>
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => {
              setFilters(defaultFilters);
              setPage(0);
            }}
            disabled={!hasFilters}
          >
            Reset filters
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <DataTable<AdvancedProblemView>
          columns={columns}
          rows={paged}
          getRowId={(row) => row.id}
          onRowClick={(row) => navigate(`${ADVANCED_ROUTES.problems}/${row.id}`)}
          emptyTitle={hasFilters ? 'No problems match' : 'No problems available'}
          emptyDescription={
            hasFilters
              ? 'Adjust the search or filters to find the problem you want.'
              : 'Apply the advanced roadmap seed migration to load the problem library.'
          }
          emptyAction={
            hasFilters ? (
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  setFilters(defaultFilters);
                  setPage(0);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
          pagination={{
            count: filtered.length,
            page,
            rowsPerPage,
            onPageChange: setPage,
            onRowsPerPageChange: (nextRowsPerPage) => {
              setRowsPerPage(nextRowsPerPage);
              setPage(0);
            },
          }}
        />
      </div>
    </div>
  );
}
