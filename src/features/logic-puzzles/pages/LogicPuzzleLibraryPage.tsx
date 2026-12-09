import { useEffect, useMemo, useState } from 'react';
import { AddRounded, ClearRounded, ExploreRounded } from '@mui/icons-material';
import { Button, Chip, MenuItem, TextField } from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useToastStore } from '@/components/feedback/toast-store';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { SurfaceCard } from '@/components/ui/SurfaceCard';

import { LogicCreatePuzzleDialog } from '../components/LogicCreatePuzzleDialog';
import { LogicExternalSourcesDialog } from '../components/LogicExternalSourcesDialog';
import {
  LogicDifficultyChip,
  LogicProvenanceChip,
  LogicStatusChip,
} from '../components/LogicPuzzleChips';
import {
  LOGIC_PUZZLE_DIFFICULTIES,
  LOGIC_PUZZLE_DIFFICULTY_LABELS,
  LOGIC_PUZZLE_PROVENANCE_LABELS,
  LOGIC_PUZZLE_PROVENANCE_OPTIONS,
  LOGIC_PUZZLE_ROUTES,
  LOGIC_PUZZLE_STATUS_LABELS,
  LOGIC_PUZZLE_STATUS_OPTIONS,
  LOGIC_PUZZLE_TYPE_LABELS,
} from '../constants';
import { DEFAULT_PUZZLE_LIBRARY_FILTERS, filterPuzzleViews } from '../lib/filters';
import { buildPuzzleViews } from '../lib/progress';
import { useLogicPuzzleStore } from '../store';

import type { DataTableColumn } from '@/components/ui/DataTable';
import type { LogicPuzzleLibraryFilters } from '../lib/filters';
import type {
  LogicPuzzleCreateInput,
  LogicPuzzleDifficulty,
  LogicPuzzleProvenance,
  LogicPuzzleStatus,
  LogicPuzzleView,
} from '../types';

export function LogicPuzzleLibraryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((state) => state.show);

  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);
  const trackerId = useLogicPuzzleStore((state) => state.trackerId);
  const addCustomPuzzle = useLogicPuzzleStore((state) => state.addCustomPuzzle);

  const initialCategoryParam = searchParams.get('category') ?? 'all';
  const [filters, setFilters] = useState<LogicPuzzleLibraryFilters>({
    ...DEFAULT_PUZZLE_LIBRARY_FILTERS,
    categoryId: initialCategoryParam,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [createOpen, setCreateOpen] = useState(false);
  const [createProvenance, setCreateProvenance] = useState<LogicPuzzleProvenance>('original');
  const [sourcesOpen, setSourcesOpen] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && paramCat !== filters.categoryId) {
      setFilters((prev) => ({ ...prev, categoryId: paramCat }));
      setPage(0);
    }
  }, [searchParams, filters.categoryId]);

  const views = useMemo(
    () => buildPuzzleViews(categories, puzzles, trackerId ?? '', progress, revisions, attempts),
    [categories, puzzles, trackerId, progress, revisions, attempts],
  );

  const filtered = useMemo(() => filterPuzzleViews(views, filters), [views, filters]);

  const paginatedRows = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage],
  );

  const availableTypes = useMemo(() => {
    const types = new Set(puzzles.map((p) => p.puzzleType));
    return [...types].sort();
  }, [puzzles]);

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.status !== 'all' ||
    filters.puzzleType !== 'all' ||
    filters.provenance !== 'all';

  const resetFilters = () => {
    setFilters(DEFAULT_PUZZLE_LIBRARY_FILTERS);
    setPage(0);
    if (searchParams.has('category')) {
      setSearchParams({});
    }
  };

  const handleCreatePuzzle = async (input: LogicPuzzleCreateInput) => {
    await addCustomPuzzle(input);
    showToast('Custom logic puzzle added to your library.', 'success');
  };

  const columns: DataTableColumn<LogicPuzzleView>[] = [
    {
      id: 'puzzle',
      header: 'Puzzle',
      render: (row) => (
        <div className="min-w-0 py-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{row.title}</span>
            {row.isCustom && (
              <Chip
                label="Custom"
                size="small"
                color="primary"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.65rem' }}
              />
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{row.summary || row.statement}</p>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      hideBelow: 'md',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Chip
            label={row.primaryCategoryTitle}
            size="small"
            variant="outlined"
            sx={{ height: 22, fontSize: '0.6875rem' }}
          />
          {row.categories.length > 1 && (
            <Chip
              label={`+${row.categories.length - 1}`}
              size="small"
              variant="outlined"
              sx={{ height: 22, fontSize: '0.6875rem' }}
            />
          )}
        </div>
      ),
    },
    {
      id: 'difficulty',
      header: 'Difficulty',
      width: '130px',
      render: (row) => <LogicDifficultyChip difficulty={row.difficulty} />,
    },
    {
      id: 'status',
      header: 'Status',
      width: '145px',
      render: (row) => <LogicStatusChip status={row.progress.status} />,
    },
    {
      id: 'source',
      header: 'Provenance',
      hideBelow: 'lg',
      width: '175px',
      render: (row) => <LogicProvenanceChip provenance={row.provenance} />,
    },
    {
      id: 'effort',
      header: 'Activity',
      hideBelow: 'xl',
      align: 'right',
      width: '130px',
      render: (row) => (
        <div className="text-right text-xs text-muted">
          <div>{row.attemptCount} attempts</div>
          <div className="text-[11px] text-subtle">
            {row.estimatedMinutes ? `~${row.estimatedMinutes} min` : '—'}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Curated & custom collection"
        title="Puzzle Library"
        description="Explore classic interview riddles, knights-and-knaves, weighing trees, constraint grids, and mathematical deduction—or add your own."
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ExploreRounded fontSize="small" />}
              onClick={() => setSourcesOpen(true)}
            >
              External sources
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddRounded fontSize="small" />}
              onClick={() => {
                setCreateProvenance('original');
                setCreateOpen(true);
              }}
            >
              New puzzle
            </Button>
          </>
        }
      />

      <SurfaceCard className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <TextField
            size="small"
            label="Search puzzles"
            placeholder="Title, clue, tag, type…"
            value={filters.query}
            onChange={(event) => {
              setFilters((prev) => ({ ...prev, query: event.target.value }));
              setPage(0);
            }}
          />

          <TextField
            select
            size="small"
            label="Category"
            value={filters.categoryId}
            onChange={(event) => {
              const nextCat = event.target.value;
              setFilters((prev) => ({ ...prev, categoryId: nextCat }));
              setPage(0);
            }}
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
            label="Difficulty"
            value={filters.difficulty}
            onChange={(event) => {
              setFilters((prev) => ({
                ...prev,
                difficulty: event.target.value as LogicPuzzleDifficulty | 'all',
              }));
              setPage(0);
            }}
          >
            <MenuItem value="all">All difficulties</MenuItem>
            {LOGIC_PUZZLE_DIFFICULTIES.map((difficulty) => (
              <MenuItem key={difficulty} value={difficulty}>
                {LOGIC_PUZZLE_DIFFICULTY_LABELS[difficulty]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Status"
            value={filters.status}
            onChange={(event) => {
              setFilters((prev) => ({
                ...prev,
                status: event.target.value as LogicPuzzleStatus | 'all',
              }));
              setPage(0);
            }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {LOGIC_PUZZLE_STATUS_OPTIONS.map((status) => (
              <MenuItem key={status} value={status}>
                {LOGIC_PUZZLE_STATUS_LABELS[status]}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Puzzle type"
            value={filters.puzzleType}
            onChange={(event) => {
              setFilters((prev) => ({ ...prev, puzzleType: event.target.value }));
              setPage(0);
            }}
          >
            <MenuItem value="all">All types</MenuItem>
            {availableTypes.map((typeKey) => (
              <MenuItem key={typeKey} value={typeKey}>
                {LOGIC_PUZZLE_TYPE_LABELS[typeKey] ?? typeKey}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Provenance"
            value={filters.provenance}
            onChange={(event) => {
              setFilters((prev) => ({
                ...prev,
                provenance: event.target.value as LogicPuzzleProvenance | 'all',
              }));
              setPage(0);
            }}
          >
            <MenuItem value="all">All origins</MenuItem>
            {LOGIC_PUZZLE_PROVENANCE_OPTIONS.map((prov) => (
              <MenuItem key={prov} value={prov}>
                {LOGIC_PUZZLE_PROVENANCE_LABELS[prov]}
              </MenuItem>
            ))}
          </TextField>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Showing <strong className="text-ink">{filtered.length}</strong> of {views.length}{' '}
            puzzles
          </span>
          {hasActiveFilters && (
            <Button
              size="small"
              color="inherit"
              startIcon={<ClearRounded fontSize="small" />}
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          )}
        </div>
      </SurfaceCard>

      <SurfaceCard className="overflow-hidden p-0">
        <DataTable
          columns={columns}
          rows={paginatedRows}
          getRowId={(row) => row.id}
          onRowClick={(row) => navigate(`${LOGIC_PUZZLE_ROUTES.puzzles}/${row.id}`)}
          emptyTitle="No matching logic puzzles"
          emptyDescription="Adjust your search filters or create a custom puzzle."
          emptyAction={
            hasActiveFilters ? (
              <Button size="small" variant="outlined" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
          pagination={{
            count: filtered.length,
            page,
            rowsPerPage,
            rowsPerPageOptions: [10, 25, 50],
            onPageChange: setPage,
            onRowsPerPageChange: (next) => {
              setRowsPerPage(next);
              setPage(0);
            },
          }}
        />
      </SurfaceCard>

      <LogicCreatePuzzleDialog
        open={createOpen}
        categories={categories}
        defaultProvenance={createProvenance}
        defaultCategoryId={filters.categoryId !== 'all' ? filters.categoryId : undefined}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreatePuzzle}
      />

      <LogicExternalSourcesDialog
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        onAddExternalPuzzle={() => {
          setCreateProvenance('external_reference');
          setCreateOpen(true);
        }}
      />
    </div>
  );
}
