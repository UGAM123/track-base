import { supabase } from '@/services/supabase/client';

import { normalizePuzzleTitle, slugifyTitle } from './lib/progress';
import { DEFAULT_REVISION_INTERVALS } from './lib/revision-schedule';

import type { Json, Tables, TablesInsert } from '@/services/supabase/database.types';
import type {
  LogicPuzzle,
  LogicPuzzleAttempt,
  LogicPuzzleAttemptInput,
  LogicPuzzleCategory,
  LogicPuzzleCategoryInput,
  LogicPuzzleCategorySummary,
  LogicPuzzleCreateInput,
  LogicPuzzleProgress,
  LogicPuzzleProgressPatch,
  LogicPuzzleRevision,
  LogicPuzzleRevisionOutcome,
  LogicPuzzleSettings,
  LogicPuzzleSource,
} from './types';

export interface LogicPuzzleSnapshot {
  categories: LogicPuzzleCategory[];
  puzzles: LogicPuzzle[];
  progress: LogicPuzzleProgress[];
  attempts: LogicPuzzleAttempt[];
  revisions: LogicPuzzleRevision[];
  settings: LogicPuzzleSettings;
}

export interface LogicPuzzleProgressUpdate extends LogicPuzzleProgressPatch {
  status?: LogicPuzzleProgress['status'];
  lastAttemptedAt?: string | null;
  solvedAt?: string | null;
}

function asRecord(value: Json): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function mapCategory(row: Tables<'logic_puzzle_categories'>): LogicPuzzleCategory {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    isCustom: row.user_tracker_id !== null,
    slug: row.slug,
    title: row.title,
    description: row.description,
    exampleTopics: row.example_topics,
    sortOrder: row.sort_order,
  };
}

function mapSource(row: Tables<'logic_puzzle_sources'>): LogicPuzzleSource {
  return {
    id: row.id,
    sourceId: row.source_id,
    sourceLabel: row.source_label,
    provenance: row.provenance,
    url: row.url,
    attributionNote: row.attribution_note,
    isPrimary: row.is_primary,
  };
}

function mapPuzzle(
  row: Tables<'logic_puzzles'>,
  categories: LogicPuzzleCategorySummary[],
  sources: LogicPuzzleSource[],
): LogicPuzzle {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    isCustom: row.user_tracker_id !== null,
    primaryCategoryId: row.primary_category_id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    statement: row.statement,
    difficulty: row.difficulty,
    puzzleType: row.puzzle_type,
    provenance: row.provenance,
    sourcePlatform: row.source_platform,
    sourceUrl: row.source_url,
    constraintsAssumptions: row.constraints_assumptions,
    expectedAnswerFormat: row.expected_answer_format,
    canonicalAnswer: row.canonical_answer,
    acceptedAnswers: row.accepted_answers,
    hints: row.hints,
    solutionExplanation: row.solution_explanation,
    estimatedMinutes: row.estimated_minutes,
    relatedPuzzleSlugs: row.related_puzzle_slugs,
    tags: row.tags,
    workspaceType: row.workspace_type,
    visualPrompt: row.visual_prompt,
    workspaceConfig: asRecord(row.workspace_config),
    categories,
    sources,
  };
}

function mapProgress(row: Tables<'logic_puzzle_progress'>): LogicPuzzleProgress {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    puzzleId: row.puzzle_id,
    status: row.status,
    reasoningDraft: row.reasoning_draft,
    workspaceState: asRecord(row.workspace_state),
    submittedAnswer: row.submitted_answer,
    isCorrect: row.is_correct,
    hintsRevealed: row.hints_revealed,
    hintsUsed: row.hints_used,
    timeSpentMinutes: row.time_spent_minutes,
    solvedIndependently: row.solved_independently,
    solutionRevealed: row.solution_revealed,
    notes: row.notes,
    lastAttemptedAt: row.last_attempted_at,
    solvedAt: row.solved_at,
    updatedAt: row.updated_at,
  };
}

function mapAttempt(row: Tables<'logic_puzzle_attempts'>): LogicPuzzleAttempt {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    puzzleId: row.puzzle_id,
    outcome: row.outcome,
    reasoning: row.reasoning,
    submittedAnswer: row.submitted_answer,
    isCorrect: row.is_correct,
    hintsUsed: row.hints_used,
    timeSpentMinutes: row.time_spent_minutes,
    solvedIndependently: row.solved_independently,
    notes: row.notes,
    attemptedAt: row.attempted_at,
  };
}

function mapRevision(row: Tables<'logic_puzzle_revisions'>): LogicPuzzleRevision {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    puzzleId: row.puzzle_id,
    dueAt: row.due_at,
    intervalDays: row.interval_days,
    intervalIndex: row.interval_index,
    status: row.status,
    outcome: row.outcome,
    notes: row.notes,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

function mapSettings(row: Tables<'logic_puzzle_settings'>): LogicPuzzleSettings {
  return {
    revisionIntervals:
      row.revision_intervals.length > 0 ? row.revision_intervals : DEFAULT_REVISION_INTERVALS,
  };
}

function buildUniqueSlug(title: string, takenSlugs: ReadonlySet<string>): string {
  const base = slugifyTitle(title);

  if (!takenSlugs.has(base)) {
    return base;
  }

  let suffix = 2;
  while (takenSlugs.has(`${base}-${suffix}`)) {
    suffix += 1;
  }

  return `${base}-${suffix}`;
}

export async function getLogicPuzzleCatalog(userTrackerId: string): Promise<{
  categories: LogicPuzzleCategory[];
  puzzles: LogicPuzzle[];
}> {
  const scopeFilter = `user_tracker_id.is.null,user_tracker_id.eq.${userTrackerId}`;

  const [categoriesResult, puzzlesResult, mappingsResult, sourcesResult] = await Promise.all([
    supabase
      .from('logic_puzzle_categories')
      .select('*')
      .or(scopeFilter)
      .order('sort_order')
      .order('title'),
    supabase.from('logic_puzzles').select('*').or(scopeFilter).order('title'),
    supabase.from('logic_puzzle_category_mapping').select('*').order('sort_order'),
    supabase.from('logic_puzzle_sources').select('*').order('is_primary', { ascending: false }),
  ]);

  const error =
    categoriesResult.error ?? puzzlesResult.error ?? mappingsResult.error ?? sourcesResult.error;

  if (error) {
    throw error;
  }

  const categories = (categoriesResult.data ?? []).map(mapCategory);
  const categoriesById = new Map(categories.map((cat) => [cat.id, cat]));

  const categoryIdsByPuzzle = new Map<string, string[]>();
  for (const mapping of mappingsResult.data ?? []) {
    const bucket = categoryIdsByPuzzle.get(mapping.puzzle_id) ?? [];
    bucket.push(mapping.category_id);
    categoryIdsByPuzzle.set(mapping.puzzle_id, bucket);
  }

  const sourcesByPuzzle = new Map<string, LogicPuzzleSource[]>();
  for (const sourceRow of sourcesResult.data ?? []) {
    const bucket = sourcesByPuzzle.get(sourceRow.puzzle_id) ?? [];
    bucket.push(mapSource(sourceRow));
    sourcesByPuzzle.set(sourceRow.puzzle_id, bucket);
  }

  const puzzles = (puzzlesResult.data ?? []).map((row) => {
    const mappedCategoryIds = new Set<string>([
      row.primary_category_id,
      ...(categoryIdsByPuzzle.get(row.id) ?? []),
    ]);

    const summaryList: LogicPuzzleCategorySummary[] = [...mappedCategoryIds]
      .map((categoryId) => categoriesById.get(categoryId))
      .filter((cat): cat is LogicPuzzleCategory => Boolean(cat))
      .map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        title: cat.title,
        isCustom: cat.isCustom,
      }));

    return mapPuzzle(row, summaryList, sourcesByPuzzle.get(row.id) ?? []);
  });

  return { categories, puzzles };
}

async function ensureSettings(userTrackerId: string): Promise<LogicPuzzleSettings> {
  const existing = await supabase
    .from('logic_puzzle_settings')
    .select('*')
    .eq('user_tracker_id', userTrackerId)
    .maybeSingle();

  if (existing.error) {
    throw existing.error;
  }

  if (existing.data) {
    return mapSettings(existing.data);
  }

  const created = await supabase
    .from('logic_puzzle_settings')
    .insert({ user_tracker_id: userTrackerId })
    .select('*')
    .single();

  if (created.error) {
    throw created.error;
  }

  return mapSettings(created.data);
}

export async function getLogicPuzzleSnapshot(userTrackerId: string): Promise<LogicPuzzleSnapshot> {
  const [catalog, progressResult, attemptsResult, revisionsResult, settings] = await Promise.all([
    getLogicPuzzleCatalog(userTrackerId),
    supabase.from('logic_puzzle_progress').select('*').eq('user_tracker_id', userTrackerId),
    supabase
      .from('logic_puzzle_attempts')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .order('attempted_at', { ascending: false }),
    supabase
      .from('logic_puzzle_revisions')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .order('due_at', { ascending: true }),
    ensureSettings(userTrackerId),
  ]);

  const error = progressResult.error ?? attemptsResult.error ?? revisionsResult.error;
  if (error) {
    throw error;
  }

  return {
    categories: catalog.categories,
    puzzles: catalog.puzzles,
    progress: (progressResult.data ?? []).map(mapProgress),
    attempts: (attemptsResult.data ?? []).map(mapAttempt),
    revisions: (revisionsResult.data ?? []).map(mapRevision),
    settings,
  };
}

export async function createCustomCategory(
  userTrackerId: string,
  input: LogicPuzzleCategoryInput,
  existingCategories: LogicPuzzleCategory[],
): Promise<LogicPuzzleCategory> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Category title is required.');
  }

  const duplicate = existingCategories.some(
    (cat) => cat.title.trim().toLowerCase() === trimmedTitle.toLowerCase(),
  );
  if (duplicate) {
    throw new Error('A category with that title already exists.');
  }

  const takenSlugs = new Set(existingCategories.map((cat) => cat.slug));
  const slug = buildUniqueSlug(trimmedTitle, takenSlugs);
  const maxOrder = existingCategories.reduce((max, cat) => Math.max(max, cat.sortOrder), 0);

  const { data, error } = await supabase
    .from('logic_puzzle_categories')
    .insert({
      user_tracker_id: userTrackerId,
      slug,
      title: trimmedTitle,
      description: input.description.trim(),
      example_topics: input.exampleTopics.map((item) => item.trim()).filter(Boolean),
      sort_order: maxOrder + 1,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapCategory(data);
}

export async function deleteCustomCategory(categoryId: string): Promise<void> {
  const { error } = await supabase.from('logic_puzzle_categories').delete().eq('id', categoryId);

  if (error) {
    throw error;
  }
}

export async function createCustomPuzzle(
  userTrackerId: string,
  input: LogicPuzzleCreateInput,
  existingPuzzles: LogicPuzzle[],
): Promise<void> {
  const trimmedTitle = input.title.trim();
  const trimmedStatement = input.statement.trim();

  if (!trimmedTitle) {
    throw new Error('Puzzle title is required.');
  }

  if (!trimmedStatement) {
    throw new Error('Complete puzzle statement is required.');
  }

  const normalizedNewTitle = normalizePuzzleTitle(trimmedTitle);
  const duplicateTitle = existingPuzzles.some(
    (puzzle) => normalizePuzzleTitle(puzzle.title) === normalizedNewTitle,
  );
  if (duplicateTitle) {
    throw new Error('A puzzle with an equivalent title already exists in your library.');
  }

  const cleanUrl = input.sourceUrl?.trim() ? input.sourceUrl.trim() : null;
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Source URL must start with http:// or https://.');
  }

  const takenSlugs = new Set(existingPuzzles.map((puzzle) => puzzle.slug));
  const slug = buildUniqueSlug(trimmedTitle, takenSlugs);

  const { data: createdPuzzle, error: puzzleError } = await supabase
    .from('logic_puzzles')
    .insert({
      user_tracker_id: userTrackerId,
      primary_category_id: input.primaryCategoryId,
      slug,
      title: trimmedTitle,
      summary: input.summary.trim(),
      statement: trimmedStatement,
      difficulty: input.difficulty,
      puzzle_type: input.puzzleType.trim() || 'deduction',
      provenance: input.provenance,
      source_platform: input.sourcePlatform.trim() || 'Custom Entry',
      source_url: cleanUrl,
      constraints_assumptions: input.constraintsAssumptions
        .map((item) => item.trim())
        .filter(Boolean),
      expected_answer_format: input.expectedAnswerFormat.trim(),
      canonical_answer: input.canonicalAnswer.trim(),
      accepted_answers: input.acceptedAnswers.map((item) => item.trim()).filter(Boolean),
      hints: input.hints.map((item) => item.trim()).filter(Boolean),
      solution_explanation: input.solutionExplanation.trim(),
      estimated_minutes: input.estimatedMinutes,
      tags: input.tags.map((item) => item.trim().toLowerCase()).filter(Boolean),
      workspace_type: input.workspaceType,
      visual_prompt: input.visualPrompt?.trim() ? input.visualPrompt.trim() : null,
      workspace_config: {},
    })
    .select('*')
    .single();

  if (puzzleError) {
    throw puzzleError;
  }

  const categoryIds = [
    ...new Set([input.primaryCategoryId, ...(input.additionalCategoryIds ?? [])]),
  ];

  const mappingRows: TablesInsert<'logic_puzzle_category_mapping'>[] = categoryIds.map(
    (categoryId, index) => ({
      puzzle_id: createdPuzzle.id,
      category_id: categoryId,
      sort_order: index,
    }),
  );

  const { error: mappingError } = await supabase
    .from('logic_puzzle_category_mapping')
    .insert(mappingRows);

  if (mappingError) {
    throw mappingError;
  }

  const { error: sourceError } = await supabase.from('logic_puzzle_sources').insert({
    puzzle_id: createdPuzzle.id,
    source_id: cleanUrl ? 'external-link' : 'custom-authored',
    source_label: input.sourcePlatform.trim() || 'Custom Entry',
    provenance: input.provenance,
    url: cleanUrl,
    attribution_note:
      input.provenance === 'external_reference'
        ? 'User-saved external puzzle reference; personal reasoning tracked privately in TrackBase.'
        : 'User-authored logic puzzle created manually in TrackBase.',
    is_primary: true,
  });

  if (sourceError) {
    throw sourceError;
  }
}

export async function deleteCustomPuzzle(puzzleId: string): Promise<void> {
  const { error } = await supabase.from('logic_puzzles').delete().eq('id', puzzleId);

  if (error) {
    throw error;
  }
}

export async function upsertLogicPuzzleProgress(
  userTrackerId: string,
  puzzleId: string,
  patch: LogicPuzzleProgressUpdate,
): Promise<LogicPuzzleProgress> {
  const payload: TablesInsert<'logic_puzzle_progress'> = {
    user_tracker_id: userTrackerId,
    puzzle_id: puzzleId,
  };

  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.reasoningDraft !== undefined) payload.reasoning_draft = patch.reasoningDraft;
  if (patch.workspaceState !== undefined) payload.workspace_state = patch.workspaceState as Json;
  if (patch.submittedAnswer !== undefined) payload.submitted_answer = patch.submittedAnswer;
  if (patch.isCorrect !== undefined) payload.is_correct = patch.isCorrect;
  if (patch.hintsRevealed !== undefined) payload.hints_revealed = patch.hintsRevealed;
  if (patch.hintsUsed !== undefined) payload.hints_used = patch.hintsUsed;
  if (patch.timeSpentMinutes !== undefined) payload.time_spent_minutes = patch.timeSpentMinutes;
  if (patch.solvedIndependently !== undefined) {
    payload.solved_independently = patch.solvedIndependently;
  }
  if (patch.solutionRevealed !== undefined) payload.solution_revealed = patch.solutionRevealed;
  if (patch.notes !== undefined) payload.notes = patch.notes;
  if (patch.lastAttemptedAt !== undefined) payload.last_attempted_at = patch.lastAttemptedAt;
  if (patch.solvedAt !== undefined) payload.solved_at = patch.solvedAt;

  const { data, error } = await supabase
    .from('logic_puzzle_progress')
    .upsert(payload, { onConflict: 'user_tracker_id,puzzle_id' })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapProgress(data);
}

export async function createLogicPuzzleAttempt(
  userTrackerId: string,
  puzzleId: string,
  input: LogicPuzzleAttemptInput,
  attemptedAt?: string,
): Promise<LogicPuzzleAttempt> {
  const { data, error } = await supabase
    .from('logic_puzzle_attempts')
    .insert({
      user_tracker_id: userTrackerId,
      puzzle_id: puzzleId,
      outcome: input.outcome,
      reasoning: input.reasoning,
      submitted_answer: input.submittedAnswer,
      is_correct: input.isCorrect,
      hints_used: input.hintsUsed,
      time_spent_minutes: input.timeSpentMinutes,
      solved_independently: input.solvedIndependently,
      notes: input.notes,
      ...(attemptedAt ? { attempted_at: attemptedAt } : {}),
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAttempt(data);
}

export interface LogicScheduledRevisionInput {
  userTrackerId: string;
  puzzleId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
}

export async function saveLogicPuzzleScheduledRevision(
  input: LogicScheduledRevisionInput,
): Promise<LogicPuzzleRevision> {
  const existing = await supabase
    .from('logic_puzzle_revisions')
    .select('id')
    .eq('user_tracker_id', input.userTrackerId)
    .eq('puzzle_id', input.puzzleId)
    .eq('status', 'scheduled')
    .maybeSingle();

  if (existing.error) {
    throw existing.error;
  }

  if (existing.data) {
    const { data, error } = await supabase
      .from('logic_puzzle_revisions')
      .update({
        due_at: input.dueAt,
        interval_days: input.intervalDays,
        interval_index: input.intervalIndex,
      })
      .eq('id', existing.data.id)
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    return mapRevision(data);
  }

  const { data, error } = await supabase
    .from('logic_puzzle_revisions')
    .insert({
      user_tracker_id: input.userTrackerId,
      puzzle_id: input.puzzleId,
      due_at: input.dueAt,
      interval_days: input.intervalDays,
      interval_index: input.intervalIndex,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapRevision(data);
}

export async function skipLogicPuzzleScheduledRevision(
  userTrackerId: string,
  puzzleId: string,
): Promise<void> {
  const { error } = await supabase
    .from('logic_puzzle_revisions')
    .update({ status: 'skipped' })
    .eq('user_tracker_id', userTrackerId)
    .eq('puzzle_id', puzzleId)
    .eq('status', 'scheduled');

  if (error) {
    throw error;
  }
}

export async function completeLogicPuzzleRevision(
  revisionId: string,
  outcome: LogicPuzzleRevisionOutcome,
  notes: string,
): Promise<LogicPuzzleRevision> {
  const { data, error } = await supabase
    .from('logic_puzzle_revisions')
    .update({
      status: 'completed',
      outcome,
      notes,
      completed_at: new Date().toISOString(),
    })
    .eq('id', revisionId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapRevision(data);
}

export async function rescheduleLogicPuzzleRevision(
  revisionId: string,
  dueAt: string,
  intervalDays: number,
  intervalIndex: number,
): Promise<LogicPuzzleRevision> {
  const { data, error } = await supabase
    .from('logic_puzzle_revisions')
    .update({
      due_at: dueAt,
      interval_days: intervalDays,
      interval_index: intervalIndex,
    })
    .eq('id', revisionId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapRevision(data);
}

export async function updateLogicPuzzleRevisionSettings(
  userTrackerId: string,
  revisionIntervals: number[],
): Promise<LogicPuzzleSettings> {
  const { data, error } = await supabase
    .from('logic_puzzle_settings')
    .upsert(
      {
        user_tracker_id: userTrackerId,
        revision_intervals: revisionIntervals,
      },
      { onConflict: 'user_tracker_id' },
    )
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapSettings(data);
}
