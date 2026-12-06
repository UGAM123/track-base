import { useMemo, useState } from 'react';
import { Button, Chip, InputAdornment, MenuItem, TextField } from '@mui/material';
import { RestartAltRounded, SearchRounded } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { formatDate } from '@/lib/format';

import { DsaDifficultyChip, DsaStatusChip } from '../components/DsaChips';
import {
  DSA_DIFFICULTIES,
  DSA_DIFFICULTY_LABELS,
  DSA_ROUTES,
  DSA_STATUS_LABELS,
  DSA_STATUS_OPTIONS,
} from '../constants';
import { buildProblemViews } from '../lib/progress';
import { getRoadmapPlatforms } from '../lib/roadmap';
import { useDsaStore } from '../store';

import type { DataTableColumn } from '@/components/ui/DataTable';
import type { DsaProblemStatus, DsaProblemView } from '../types';

type ProblemSort = 'title' | 'difficulty' | 'status' | 'recent' | 'attempts';

const difficultyRank = { easy: 0, medium: 1, hard: 2 } as const;
const statusRank: Record<DsaProblemStatus, number> = {
  solved: 0,
  needs_revision: 1,
  attempted: 2,
  not_started: 3,
};

interface ProblemFilters {
  search: string;
  difficulty: DsaProblemView['difficulty'] | 'all';
  status: DsaProblemStatus | 'all';
  platform: string | 'all';
  sort: ProblemSort;
}

const defaultFilters: ProblemFilters = {
  search: '',
  difficulty: 'all',
  status: 'all',
  platform: 'all',
  sort: 'title',
};

export function DsaProblemsPage() {
  const navigate = useNavigate();
  const roadmap = useDsaStore((state) => state.roadmap);
  const progress = useDsaStore((state) => state.progress);
  const revisions = useDsaStore((state) => state.revisions);
  const attempts = useDsaStore((state) => state.attempts);
  const trackerId = useDsaStore((state) => state.trackerId);

  const [filters, setFilters] = useState<ProblemFilters>(defaultFilters);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const views = useMemo(
    () => buildProblemViews(roadmap, trackerId ?? '', progress, revisions, attempts),
    [roadmap, trackerId, progress, revisions, attempts],
  );
  const platforms = useMemo(() => getRoadmapPlatforms(roadmap), [roadmap]);

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const matching = views.filter((view) => {
      if (filters.difficulty !== 'all' && view.difficulty !== filters.difficulty) {
        return false;
      }

      if (filters.platform !== 'all' && view.platform !== filters.platform) {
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
        (view.problemNumber?.toLowerCase().includes(query) ?? false) ||
        view.topics.some((topic) => topic.title.toLowerCase().includes(query))
      );
    });

    return matching.sort((a, b) => {
      switch (filters.sort) {
        case 'difficulty':
          return (
            difficultyRank[a.difficulty] - difficultyRank[b.difficulty] ||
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

  const columns: DataTableColumn<DsaProblemView>[] = useMemo(
    () => [
      {
        id: 'problem',
        header: 'Problem',
        render: (row) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{row.title}</p>
            <p className="mt-0.5 text-[11px] text-subtle">
              {row.platform}
              {row.problemNumber ? ` · #${row.problemNumber}` : ''}
            </p>
          </div>
        ),
      },
      {
        id: 'difficulty',
        header: 'Difficulty',
        width: '110px',
        render: (row) => <DsaDifficultyChip difficulty={row.difficulty} />,
      },
      {
        id: 'topics',
        header: 'Topics',
        hideBelow: 'lg',
        render: (row) => (
          <div className="flex flex-wrap gap-1">
            {row.topics.slice(0, 2).map((topic) => (
              <Chip
                key={topic.id}
                label={topic.title}
                size="small"
                variant="outlined"
                sx={{ height: 22, fontSize: '0.6875rem' }}
              />
            ))}
            {row.topics.length > 2 && (
              <Chip
                label={`+${row.topics.length - 2}`}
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
        render: (row) => <DsaStatusChip status={row.progress.status} />,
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
    filters.sort !== 'title';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Problem log"
        title="Problems"
        description="Search, filter, and sort every roadmap problem. Open a problem to manage notes, attempts, and revisions."
      />

      <div className="space-y-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <TextField
            size="small"
            fullWidth
            placeholder="Search by title, topic, or number"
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
            label="Difficulty"
            value={filters.difficulty}
            onChange={(event) =>
              updateFilters({
                difficulty: event.target.value as ProblemFilters['difficulty'],
              })
            }
          >
            <MenuItem value="all">All difficulties</MenuItem>
            {DSA_DIFFICULTIES.map((difficulty) => (
              <MenuItem key={difficulty} value={difficulty}>
                {DSA_DIFFICULTY_LABELS[difficulty]}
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
            {DSA_STATUS_OPTIONS.map((status) => (
              <MenuItem key={status} value={status}>
                {DSA_STATUS_LABELS[status]}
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
        <DataTable<DsaProblemView>
          columns={columns}
          rows={paged}
          getRowId={(row) => row.id}
          onRowClick={(row) => navigate(`${DSA_ROUTES.problems}/${row.id}`)}
          emptyTitle={hasFilters ? 'No problems match' : 'No problems available'}
          emptyDescription={
            hasFilters
              ? 'Adjust the search or filters to find the problem you want.'
              : 'Apply the DSA roadmap seed migration to load the problem list.'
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
