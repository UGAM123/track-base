import { supabase } from '@/services/supabase/client';

import { DEFAULT_REVISION_INTERVALS } from './lib/revision-schedule';

import type { Tables, TablesInsert } from '@/services/supabase/database.types';
import type {
  DsaAttempt,
  DsaAttemptOutcome,
  DsaPhase,
  DsaProblem,
  DsaProgress,
  DsaRevision,
  DsaRevisionOutcome,
  DsaSettings,
  DsaTopic,
  DsaTopicSummary,
} from './types';

export interface DsaProgressSnapshot {
  progress: DsaProgress[];
  attempts: DsaAttempt[];
  revisions: DsaRevision[];
  settings: DsaSettings;
}

export interface DsaProgressUpdate {
  status?: DsaProgress['status'];
  notes?: string;
  approach?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  lastAttemptedAt?: string | null;
  solvedAt?: string | null;
}

function mapProblem(row: Tables<'dsa_problems'>): DsaProblem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    platform: row.platform,
    problemNumber: row.problem_number,
    url: row.url,
    difficulty: row.difficulty,
  };
}

function mapProgress(row: Tables<'dsa_user_progress'>): DsaProgress {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    problemId: row.problem_id,
    status: row.status,
    notes: row.notes,
    approach: row.approach,
    timeComplexity: row.time_complexity,
    spaceComplexity: row.space_complexity,
    lastAttemptedAt: row.last_attempted_at,
    solvedAt: row.solved_at,
    updatedAt: row.updated_at,
  };
}

function mapAttempt(row: Tables<'dsa_attempts'>): DsaAttempt {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    problemId: row.problem_id,
    outcome: row.outcome,
    notes: row.notes,
    attemptedAt: row.attempted_at,
  };
}

function mapRevision(row: Tables<'dsa_revisions'>): DsaRevision {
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

function mapSettings(row: Tables<'dsa_settings'>): DsaSettings {
  return {
    revisionIntervals:
      row.revision_intervals.length > 0 ? row.revision_intervals : DEFAULT_REVISION_INTERVALS,
  };
}

/**
 * Loads the global roadmap in a small number of flat queries and assembles the
 * phase → topic → problem hierarchy in memory. This keeps the query shape
 * simple and avoids deeply nested PostgREST selects.
 */
export async function getRoadmap(): Promise<DsaPhase[]> {
  const [phasesResult, topicsResult, problemsResult, linksResult, prerequisitesResult] =
    await Promise.all([
      supabase.from('dsa_phases').select('*').order('sort_order').order('title'),
      supabase.from('dsa_topics').select('*').order('sort_order').order('title'),
      supabase.from('dsa_problems').select('*').order('title'),
      supabase.from('dsa_topic_problems').select('*').order('sort_order'),
      supabase.from('dsa_topic_prerequisites').select('*'),
    ]);

  const error =
    phasesResult.error ??
    topicsResult.error ??
    problemsResult.error ??
    linksResult.error ??
    prerequisitesResult.error;

  if (error) {
    throw error;
  }

  const phaseRows = phasesResult.data ?? [];
  const topicRows = topicsResult.data ?? [];
  const problemRows = problemsResult.data ?? [];
  const linkRows = linksResult.data ?? [];
  const prerequisiteRows = prerequisitesResult.data ?? [];

  const problemById = new Map(problemRows.map((row) => [row.id, mapProblem(row)]));

  const topics: DsaTopic[] = topicRows.map((row) => ({
    id: row.id,
    phaseId: row.phase_id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
    prerequisites: [],
    problems: [],
  }));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));

  for (const link of linkRows) {
    const topic = topicById.get(link.topic_id);
    const problem = problemById.get(link.problem_id);

    if (topic && problem) {
      topic.problems.push({ problem, sortOrder: link.sort_order });
    }
  }

  for (const topic of topics) {
    topic.problems.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  for (const link of prerequisiteRows) {
    const topic = topicById.get(link.topic_id);
    const prerequisite = topicById.get(link.prerequisite_topic_id);

    if (topic && prerequisite) {
      const summary: DsaTopicSummary = {
        id: prerequisite.id,
        slug: prerequisite.slug,
        title: prerequisite.title,
      };
      topic.prerequisites.push(summary);
    }
  }

  const topicsByPhase = new Map<string, DsaTopic[]>();

  for (const topic of topics) {
    const bucket = topicsByPhase.get(topic.phaseId) ?? [];
    bucket.push(topic);
    topicsByPhase.set(topic.phaseId, bucket);
  }

  return phaseRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
    topics: (topicsByPhase.get(row.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder),
  }));
}

async function ensureSettings(userTrackerId: string): Promise<DsaSettings> {
  const existing = await supabase
    .from('dsa_settings')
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
    .from('dsa_settings')
    .insert({ user_tracker_id: userTrackerId })
    .select('*')
    .single();

  if (created.error) {
    throw created.error;
  }

  return mapSettings(created.data);
}

export async function getProgressSnapshot(userTrackerId: string): Promise<DsaProgressSnapshot> {
  const [progressResult, attemptsResult, revisionsResult, settings] = await Promise.all([
    supabase.from('dsa_user_progress').select('*').eq('user_tracker_id', userTrackerId),
    supabase
      .from('dsa_attempts')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .order('attempted_at', { ascending: false }),
    supabase
      .from('dsa_revisions')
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
    progress: (progressResult.data ?? []).map(mapProgress),
    attempts: (attemptsResult.data ?? []).map(mapAttempt),
    revisions: (revisionsResult.data ?? []).map(mapRevision),
    settings,
  };
}

export async function upsertProgress(
  userTrackerId: string,
  problemId: string,
  patch: DsaProgressUpdate,
): Promise<DsaProgress> {
  const payload: TablesInsert<'dsa_user_progress'> = {
    user_tracker_id: userTrackerId,
    problem_id: problemId,
  };

  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.notes !== undefined) payload.notes = patch.notes;
  if (patch.approach !== undefined) payload.approach = patch.approach;
  if (patch.timeComplexity !== undefined) payload.time_complexity = patch.timeComplexity;
  if (patch.spaceComplexity !== undefined) payload.space_complexity = patch.spaceComplexity;
  if (patch.lastAttemptedAt !== undefined) payload.last_attempted_at = patch.lastAttemptedAt;
  if (patch.solvedAt !== undefined) payload.solved_at = patch.solvedAt;

  const { data, error } = await supabase
    .from('dsa_user_progress')
    .upsert(payload, { onConflict: 'user_tracker_id,problem_id' })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapProgress(data);
}

export async function createAttempt(
  userTrackerId: string,
  problemId: string,
  outcome: DsaAttemptOutcome,
  notes: string,
  attemptedAt?: string,
): Promise<DsaAttempt> {
  const { data, error } = await supabase
    .from('dsa_attempts')
    .insert({
      user_tracker_id: userTrackerId,
      problem_id: problemId,
      outcome,
      notes,
      ...(attemptedAt ? { attempted_at: attemptedAt } : {}),
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAttempt(data);
}

export interface ScheduledRevisionInput {
  userTrackerId: string;
  problemId: string;
  dueAt: string;
  intervalDays: number;
  intervalIndex: number;
}

/**
 * Creates or replaces the single active scheduled revision for a problem.
 * The partial unique index on (user_tracker_id, problem_id) where status is
 * scheduled guarantees at most one.
 */
export async function saveScheduledRevision(input: ScheduledRevisionInput): Promise<DsaRevision> {
  const existing = await supabase
    .from('dsa_revisions')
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
      .from('dsa_revisions')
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
    .from('dsa_revisions')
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

export async function skipScheduledRevision(
  userTrackerId: string,
  problemId: string,
): Promise<void> {
  const { error } = await supabase
    .from('dsa_revisions')
    .update({ status: 'skipped' })
    .eq('user_tracker_id', userTrackerId)
    .eq('problem_id', problemId)
    .eq('status', 'scheduled');

  if (error) {
    throw error;
  }
}

export async function completeRevision(
  revisionId: string,
  outcome: DsaRevisionOutcome,
  notes: string,
): Promise<DsaRevision> {
  const { data, error } = await supabase
    .from('dsa_revisions')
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

export async function rescheduleRevision(
  revisionId: string,
  dueAt: string,
  intervalDays: number,
  intervalIndex: number,
): Promise<DsaRevision> {
  const { data, error } = await supabase
    .from('dsa_revisions')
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

export async function updateRevisionSettings(
  userTrackerId: string,
  revisionIntervals: number[],
): Promise<DsaSettings> {
  const { data, error } = await supabase
    .from('dsa_settings')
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
