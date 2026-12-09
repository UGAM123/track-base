import { supabase } from '@/services/supabase/client';

import { DEFAULT_REVISION_INTERVALS } from './lib/revision-schedule';

import type { Tables, TablesInsert } from '@/services/supabase/database.types';
import type {
  AdvancedAttempt,
  AdvancedAttemptInput,
  AdvancedCategory,
  AdvancedCategorySummary,
  AdvancedPhase,
  AdvancedProblem,
  AdvancedProgress,
  AdvancedProgressPatch,
  AdvancedRevision,
  AdvancedRevisionOutcome,
  AdvancedSettings,
  AdvancedSource,
} from './types';

export interface AdvancedSnapshot {
  phases: AdvancedPhase[];
  progress: AdvancedProgress[];
  attempts: AdvancedAttempt[];
  revisions: AdvancedRevision[];
  settings: AdvancedSettings;
}

export interface AdvancedProgressUpdate extends AdvancedProgressPatch {
  status?: AdvancedProgress['status'];
  lastAttemptedAt?: string | null;
  solvedAt?: string | null;
}

function mapCategory(row: Tables<'advanced_problem_categories'>): AdvancedCategory {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
  };
}

function mapSource(row: Tables<'advanced_problem_sources'>): AdvancedSource {
  return {
    id: row.id,
    providerId: row.provider_id,
    externalId: row.external_id,
    url: row.url,
    isPrimary: row.is_primary,
  };
}

function mapProblem(
  row: Tables<'advanced_problems'>,
  categories: AdvancedCategorySummary[],
  sources: AdvancedSource[],
): AdvancedProblem {
  return {
    id: row.id,
    phaseId: row.phase_id,
    slug: row.slug,
    title: row.title,
    platform: row.platform,
    externalId: row.external_id,
    url: row.url,
    platformDifficulty: row.platform_difficulty,
    internalDifficulty: row.internal_difficulty,
    description: row.description,
    techniques: row.techniques,
    prerequisites: row.prerequisites,
    estimatedMinutes: row.estimated_minutes,
    categories,
    sources,
  };
}

function mapProgress(row: Tables<'advanced_problem_progress'>): AdvancedProgress {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    problemId: row.problem_id,
    status: row.status,
    approach: row.approach,
    solution: row.solution,
    notes: row.notes,
    timeComplexity: row.time_complexity,
    spaceComplexity: row.space_complexity,
    timeSpentMinutes: row.time_spent_minutes,
    hintsUsed: row.hints_used,
    solvedIndependently: row.solved_independently,
    lastAttemptedAt: row.last_attempted_at,
    solvedAt: row.solved_at,
    updatedAt: row.updated_at,
  };
}

function mapAttempt(row: Tables<'advanced_problem_attempts'>): AdvancedAttempt {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    problemId: row.problem_id,
    outcome: row.outcome,
    approach: row.approach,
    solution: row.solution,
    notes: row.notes,
    timeComplexity: row.time_complexity,
    spaceComplexity: row.space_complexity,
    timeSpentMinutes: row.time_spent_minutes,
    hintsUsed: row.hints_used,
    solvedIndependently: row.solved_independently,
    attemptedAt: row.attempted_at,
  };
}

function mapRevision(row: Tables<'advanced_problem_revisions'>): AdvancedRevision {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    problemId: row.problem_id,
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

function mapSettings(row: Tables<'advanced_settings'>): AdvancedSettings {
  return {
    revisionIntervals:
      row.revision_intervals.length > 0 ? row.revision_intervals : DEFAULT_REVISION_INTERVALS,
  };
}

/**
 * Loads the global advanced roadmap in a small number of flat queries and
 * assembles phases → problems → categories/sources in memory.
 */
export async function getAdvancedRoadmap(): Promise<AdvancedPhase[]> {
  const [phasesResult, problemsResult, categoriesResult, mappingResult, sourcesResult] =
    await Promise.all([
      supabase.from('advanced_phases').select('*').order('sort_order').order('title'),
      supabase.from('advanced_problems').select('*').order('title'),
      supabase.from('advanced_problem_categories').select('*').order('sort_order').order('title'),
      supabase.from('advanced_problem_category_mapping').select('*').order('sort_order'),
      supabase
        .from('advanced_problem_sources')
        .select('*')
        .order('is_primary', { ascending: false }),
    ]);

  const error =
    phasesResult.error ??
    problemsResult.error ??
    categoriesResult.error ??
    mappingResult.error ??
    sourcesResult.error;

  if (error) {
    throw error;
  }

  const phaseRows = phasesResult.data ?? [];
  const problemRows = problemsResult.data ?? [];
  const categoryRows = categoriesResult.data ?? [];
  const mappingRows = mappingResult.data ?? [];
  const sourceRows = sourcesResult.data ?? [];

  const categoriesById = new Map(categoryRows.map((row) => [row.id, mapCategory(row)]));
  const categoryIdsByProblem = new Map<string, string[]>();

  for (const mapping of mappingRows) {
    const bucket = categoryIdsByProblem.get(mapping.problem_id) ?? [];
    bucket.push(mapping.category_id);
    categoryIdsByProblem.set(mapping.problem_id, bucket);
  }

  const sourcesByProblem = new Map<string, AdvancedSource[]>();

  for (const source of sourceRows) {
    const bucket = sourcesByProblem.get(source.problem_id) ?? [];
    bucket.push(mapSource(source));
    sourcesByProblem.set(source.problem_id, bucket);
  }

  const problemsByPhase = new Map<string, AdvancedProblem[]>();

  for (const row of problemRows) {
    const categories: AdvancedCategorySummary[] = (categoryIdsByProblem.get(row.id) ?? [])
      .map((categoryId) => categoriesById.get(categoryId))
      .filter((category): category is AdvancedCategory => Boolean(category))
      .map((category) => ({ id: category.id, slug: category.slug, title: category.title }));

    const problem = mapProblem(row, categories, sourcesByProblem.get(row.id) ?? []);
    const bucket = problemsByPhase.get(row.phase_id) ?? [];
    bucket.push(problem);
    problemsByPhase.set(row.phase_id, bucket);
  }

  return phaseRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
    problems: (problemsByPhase.get(row.id) ?? []).sort((a, b) => a.title.localeCompare(b.title)),
  }));
}

async function ensureSettings(userTrackerId: string): Promise<AdvancedSettings> {
  const existing = await supabase
    .from('advanced_settings')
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
    .from('advanced_settings')
    .insert({ user_tracker_id: userTrackerId })
    .select('*')
    .single();

  if (created.error) {
    throw created.error;
  }

  return mapSettings(created.data);
}

export async function getAdvancedSnapshot(userTrackerId: string): Promise<AdvancedSnapshot> {
  const [phases, progressResult, attemptsResult, revisionsResult, settings] = await Promise.all([
    getAdvancedRoadmap(),
    supabase.from('advanced_problem_progress').select('*').eq('user_tracker_id', userTrackerId),
    supabase
      .from('advanced_problem_attempts')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .order('attempted_at', { ascending: false }),
    supabase
      .from('advanced_problem_revisions')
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
    phases,
    progress: (progressResult.data ?? []).map(mapProgress),
    attempts: (attemptsResult.data ?? []).map(mapAttempt),
    revisions: (revisionsResult.data ?? []).map(mapRevision),
    settings,
  };
}

export async function upsertAdvancedProgress(
  userTrackerId: string,
  problemId: string,
  patch: AdvancedProgressUpdate,
): Promise<AdvancedProgress> {
  const payload: TablesInsert<'advanced_problem_progress'> = {
    user_tracker_id: userTrackerId,
    problem_id: problemId,
  };

  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.approach !== undefined) payload.approach = patch.approach;
  if (patch.solution !== undefined) payload.solution = patch.solution;
  if (patch.notes !== undefined) payload.notes = patch.notes;
  if (patch.timeComplexity !== undefined) payload.time_complexity = patch.timeComplexity;
  if (patch.spaceComplexity !== undefined) payload.space_complexity = patch.spaceComplexity;
  if (patch.timeSpentMinutes !== undefined) {
    payload.time_spent_minutes = patch.timeSpentMinutes;
  }
  if (patch.hintsUsed !== undefined) payload.hints_used = patch.hintsUsed;
  if (patch.solvedIndependently !== undefined) {
    payload.solved_independently = patch.solvedIndependently;
  }
  if (patch.lastAttemptedAt !== undefined) {
    payload.last_attempted_at = patch.lastAttemptedAt;
  }
  if (patch.solvedAt !== undefined) payload.solved_at = patch.solvedAt;

  const { data, error } = await supabase
    .from('advanced_problem_progress')
    .upsert(payload, { onConflict: 'user_tracker_id,problem_id' })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapProgress(data);
}

export async function createAdvancedAttempt(
  userTrackerId: string,
  problemId: string,
  input: AdvancedAttemptInput,
  attemptedAt?: string,
): Promise<AdvancedAttempt> {
  const { data, error } = await supabase
    .from('advanced_problem_attempts')
    .insert({
      user_tracker_id: userTrackerId,
      problem_id: problemId,
      outcome: input.outcome,
      approach: input.approach,
      solution: input.solution,
      notes: input.notes,
      time_complexity: input.timeComplexity,
      space_complexity: input.spaceComplexity,
      time_spent_minutes: input.timeSpentMinutes,
      hints_used: input.hintsUsed,
      solved_independently: input.solvedIndependently,
      ...(attemptedAt ? { attempted_at: attemptedAt } : {}),
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAttempt(data);
}

export interface AdvancedScheduledRevisionInput {
  userTrackerId: string;
  problemId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
}

/**
 * Creates or replaces the single active scheduled revision for a problem. The
 * partial unique index on (user_tracker_id, problem_id) where status is
 * scheduled guarantees at most one.
 */
export async function saveAdvancedScheduledRevision(
  input: AdvancedScheduledRevisionInput,
): Promise<AdvancedRevision> {
  const existing = await supabase
    .from('advanced_problem_revisions')
    .select('id')
    .eq('user_tracker_id', input.userTrackerId)
    .eq('problem_id', input.problemId)
    .eq('status', 'scheduled')
    .maybeSingle();

  if (existing.error) {
    throw existing.error;
  }

  if (existing.data) {
    const { data, error } = await supabase
      .from('advanced_problem_revisions')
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
    .from('advanced_problem_revisions')
    .insert({
      user_tracker_id: input.userTrackerId,
      problem_id: input.problemId,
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

export async function skipAdvancedScheduledRevision(
  userTrackerId: string,
  problemId: string,
): Promise<void> {
  const { error } = await supabase
    .from('advanced_problem_revisions')
    .update({ status: 'skipped' })
    .eq('user_tracker_id', userTrackerId)
    .eq('problem_id', problemId)
    .eq('status', 'scheduled');

  if (error) {
    throw error;
  }
}

export async function completeAdvancedRevision(
  revisionId: string,
  outcome: AdvancedRevisionOutcome,
  notes: string,
): Promise<AdvancedRevision> {
  const { data, error } = await supabase
    .from('advanced_problem_revisions')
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

export async function rescheduleAdvancedRevision(
  revisionId: string,
  dueAt: string,
  intervalDays: number,
  intervalIndex: number,
): Promise<AdvancedRevision> {
  const { data, error } = await supabase
    .from('advanced_problem_revisions')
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

export async function updateAdvancedRevisionSettings(
  userTrackerId: string,
  revisionIntervals: number[],
): Promise<AdvancedSettings> {
  const { data, error } = await supabase
    .from('advanced_settings')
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
