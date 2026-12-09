import { useMemo, useState } from 'react';
import { AddRounded, ArrowForwardRounded, DeleteOutlineRounded } from '@mui/icons-material';
import { Button, Chip, IconButton, Tooltip } from '@mui/material';
import { Link } from 'react-router-dom';

import { useToastStore } from '@/components/feedback/toast-store';
import { PageHeader } from '@/components/layout/PageHeader';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { getErrorMessage } from '@/lib/errors';

import { LogicCreateCategoryDialog } from '../components/LogicCreateCategoryDialog';
import { LogicCreatePuzzleDialog } from '../components/LogicCreatePuzzleDialog';
import { LogicDifficultyChip, LogicStatusChip } from '../components/LogicPuzzleChips';
import { LOGIC_PUZZLE_ROUTES } from '../constants';
import { buildPuzzleViews, getCategoryProgressList } from '../lib/progress';
import { useLogicPuzzleStore } from '../store';

import type {
  LogicPuzzleCategory,
  LogicPuzzleCategoryInput,
  LogicPuzzleCreateInput,
} from '../types';

export function LogicCategoriesPage() {
  const showToast = useToastStore((state) => state.show);

  const categories = useLogicPuzzleStore((state) => state.categories);
  const puzzles = useLogicPuzzleStore((state) => state.puzzles);
  const progress = useLogicPuzzleStore((state) => state.progress);
  const attempts = useLogicPuzzleStore((state) => state.attempts);
  const revisions = useLogicPuzzleStore((state) => state.revisions);
  const trackerId = useLogicPuzzleStore((state) => state.trackerId);
  const addCustomCategory = useLogicPuzzleStore((state) => state.addCustomCategory);
  const removeCustomCategory = useLogicPuzzleStore((state) => state.removeCustomCategory);
  const addCustomPuzzle = useLogicPuzzleStore((state) => state.addCustomPuzzle);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [puzzleDialogOpen, setPuzzleDialogOpen] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<LogicPuzzleCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const views = useMemo(
    () => buildPuzzleViews(categories, puzzles, trackerId ?? '', progress, revisions, attempts),
    [categories, puzzles, trackerId, progress, revisions, attempts],
  );

  const categoryProgress = useMemo(
    () => getCategoryProgressList(categories, puzzles, progress),
    [categories, puzzles, progress],
  );

  const progressByCategoryId = useMemo(
    () => new Map(categoryProgress.map((item) => [item.categoryId, item])),
    [categoryProgress],
  );

  const puzzlesByCategoryId = useMemo(() => {
    const map = new Map<string, typeof views>();
    for (const view of views) {
      const ids = new Set([view.primaryCategoryId, ...view.categories.map((cat) => cat.id)]);
      for (const id of ids) {
        const bucket = map.get(id) ?? [];
        bucket.push(view);
        map.set(id, bucket);
      }
    }
    return map;
  }, [views]);

  const handleAddCategory = async (input: LogicPuzzleCategoryInput) => {
    await addCustomCategory(input);
    showToast('New reasoning category added.', 'success');
  };

  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeCustomCategory(deleteTarget.id);
      showToast(`Removed category "${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
    } catch (error) {
      showToast(
        getErrorMessage(
          error,
          'Could not delete this category. Reassign or remove any custom puzzles in it first.',
        ),
        'error',
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleAddPuzzle = async (input: LogicPuzzleCreateInput) => {
    await addCustomPuzzle(input);
    showToast('Custom logic puzzle created.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configurable taxonomy"
        title="Categories"
        description="Explore the eight core reasoning domains or add your own custom puzzle categories as your practice expands."
        actions={
          <>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddRounded fontSize="small" />}
              onClick={() => {
                setTargetCategoryId(undefined);
                setPuzzleDialogOpen(true);
              }}
            >
              Add puzzle
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddRounded fontSize="small" />}
              onClick={() => setCategoryDialogOpen(true)}
            >
              Add category
            </Button>
          </>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          title="No categories found"
          description="Apply the database seed migration or create your first custom category."
          action={
            <Button variant="contained" size="small" onClick={() => setCategoryDialogOpen(true)}>
              Add category
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {categories.map((category) => {
            const stats = progressByCategoryId.get(category.id);
            const categoryPuzzles = puzzlesByCategoryId.get(category.id) ?? [];

            return (
              <SurfaceCard key={category.id} className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink">{category.title}</h2>
                        {category.isCustom && (
                          <Chip
                            label="Custom"
                            size="small"
                            color="primary"
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.65rem' }}
                          />
                        )}
                      </div>
                      {category.description && (
                        <p className="mt-1 text-xs leading-5 text-muted">{category.description}</p>
                      )}
                    </div>

                    {category.isCustom && (
                      <Tooltip title="Delete custom category">
                        <IconButton
                          size="small"
                          aria-label={`Delete ${category.title}`}
                          onClick={() => setDeleteTarget(category)}
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </div>

                  {category.exampleTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {category.exampleTopics.map((topic) => (
                        <Chip
                          key={topic}
                          label={topic}
                          size="small"
                          variant="outlined"
                          sx={{ height: 22, fontSize: '0.6875rem' }}
                        />
                      ))}
                    </div>
                  )}

                  <ProgressBar
                    label="Mastery"
                    value={stats?.solvedPercent ?? 0}
                    helper={`${stats?.solved ?? 0} of ${stats?.total ?? 0} solved${
                      (stats?.needsRevision ?? 0) > 0
                        ? ` · ${stats?.needsRevision} need revision`
                        : ''
                    }`}
                  />

                  {categoryPuzzles.length > 0 && (
                    <div className="space-y-1.5 border-t border-line pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                        Puzzles in this category ({categoryPuzzles.length})
                      </p>
                      <div className="space-y-1.5">
                        {categoryPuzzles.slice(0, 4).map((puzzle) => (
                          <Link
                            key={puzzle.id}
                            to={`${LOGIC_PUZZLE_ROUTES.puzzles}/${puzzle.id}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-line bg-elevated/35 px-3 py-2 text-xs transition-colors hover:border-line-strong hover:bg-elevated"
                          >
                            <span className="truncate font-medium text-ink">{puzzle.title}</span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <LogicDifficultyChip difficulty={puzzle.difficulty} />
                              <LogicStatusChip status={puzzle.progress.status} />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Button
                    size="small"
                    color="inherit"
                    startIcon={<AddRounded fontSize="small" />}
                    onClick={() => {
                      setTargetCategoryId(category.id);
                      setPuzzleDialogOpen(true);
                    }}
                  >
                    Add puzzle here
                  </Button>
                  <Button
                    component={Link}
                    to={`${LOGIC_PUZZLE_ROUTES.puzzles}?category=${category.id}`}
                    size="small"
                    endIcon={<ArrowForwardRounded fontSize="small" />}
                  >
                    Filter in library ({categoryPuzzles.length})
                  </Button>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      <LogicCreateCategoryDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        onSubmit={handleAddCategory}
      />

      <LogicCreatePuzzleDialog
        open={puzzleDialogOpen}
        categories={categories}
        defaultCategoryId={targetCategoryId}
        onClose={() => setPuzzleDialogOpen(false)}
        onSubmit={handleAddPuzzle}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete custom category?"
        description={
          <>
            Delete <strong className="text-ink">{deleteTarget?.title}</strong>? Custom categories
            can only be removed when no puzzles use them as their primary category.
          </>
        }
        confirmLabel="Delete category"
        destructive
        loading={deleting}
        onConfirm={() => void handleDeleteCategory()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
