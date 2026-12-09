import { supabase } from '@/services/supabase/client';

import type { Enums, Json, Tables, TablesInsert } from '@/services/supabase/database.types';
import type { ImportMatchConfidence } from './lib/matcher';
import type { ExternalSubmission } from './types';

export interface AdvancedIntegrationAccount {
  id: string;
  userTrackerId: string;
  providerId: string;
  username: string;
  displayName: string;
  profileUrl: string | null;
  autoSync: boolean;
  lastProfileSyncAt: string | null;
  lastSyncedAt: string | null;
}

export interface AdvancedIntegrationImport {
  id: string;
  syncRunId: string | null;
  providerId: string;
  externalId: string;
  slug: string;
  title: string;
  number: string | null;
  difficulty: string | null;
  status: string;
  language: string | null;
  submittedAt: string;
  matchedProblemId: string | null;
  matchConfidence: ImportMatchConfidence;
  importStatus: Enums<'advanced_integration_import_status'>;
  appliedAt: string | null;
}

export interface AdvancedIntegrationSyncRun {
  id: string;
  providerId: string;
  kind: string;
  status: Enums<'advanced_integration_sync_status'>;
  message: string;
  errorCode: string | null;
  importedCount: number;
  matchedCount: number;
  startedAt: string;
  finishedAt: string | null;
}

export interface AdvancedIntegrationSnapshot {
  account: AdvancedIntegrationAccount | null;
  imports: AdvancedIntegrationImport[];
  runs: AdvancedIntegrationSyncRun[];
}

function mapAccount(row: Tables<'advanced_integration_accounts'>): AdvancedIntegrationAccount {
  return {
    id: row.id,
    userTrackerId: row.user_tracker_id,
    providerId: row.provider_id,
    username: row.external_username,
    displayName: row.display_name,
    profileUrl: row.profile_url,
    autoSync: Boolean(row.auto_sync),
    lastProfileSyncAt: row.last_profile_sync_at,
    lastSyncedAt: row.last_synced_at,
  };
}

function mapImport(row: Tables<'advanced_integration_imports'>): AdvancedIntegrationImport {
  return {
    id: row.id,
    syncRunId: row.sync_run_id,
    providerId: row.provider_id,
    externalId: row.external_id,
    slug: row.problem_slug,
    title: row.problem_title,
    number: row.problem_number,
    difficulty: row.difficulty,
    status: row.status,
    language: row.language,
    submittedAt: row.submitted_at,
    matchedProblemId: row.matched_problem_id,
    matchConfidence: row.match_confidence,
    importStatus: row.import_status,
    appliedAt: row.applied_at,
  };
}

function mapSyncRun(row: Tables<'advanced_integration_sync_runs'>): AdvancedIntegrationSyncRun {
  return {
    id: row.id,
    providerId: row.provider_id,
    kind: row.kind,
    status: row.status,
    message: row.message,
    errorCode: row.error_code,
    importedCount: row.imported_count,
    matchedCount: row.matched_count,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  };
}

export async function listAdvancedIntegrationAccounts(
  userTrackerId: string,
): Promise<AdvancedIntegrationAccount[]> {
  const { data, error } = await supabase
    .from('advanced_integration_accounts')
    .select('*')
    .eq('user_tracker_id', userTrackerId);

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapAccount);
}

export async function getAdvancedIntegrationSnapshot(
  userTrackerId: string,
  providerId: string,
): Promise<AdvancedIntegrationSnapshot> {
  const [accountResult, importsResult, runsResult] = await Promise.all([
    supabase
      .from('advanced_integration_accounts')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .eq('provider_id', providerId)
      .maybeSingle(),
    supabase
      .from('advanced_integration_imports')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .eq('provider_id', providerId)
      .order('submitted_at', { ascending: false })
      .limit(100),
    supabase
      .from('advanced_integration_sync_runs')
      .select('*')
      .eq('user_tracker_id', userTrackerId)
      .eq('provider_id', providerId)
      .order('started_at', { ascending: false })
      .limit(20),
  ]);

  const error = accountResult.error ?? importsResult.error ?? runsResult.error;

  if (error) {
    throw error;
  }

  return {
    account: accountResult.data ? mapAccount(accountResult.data) : null,
    imports: (importsResult.data ?? []).map(mapImport),
    runs: (runsResult.data ?? []).map(mapSyncRun),
  };
}

export async function saveAdvancedIntegrationAccount(input: {
  userTrackerId: string;
  providerId: string;
  username: string;
  displayName?: string;
  profileUrl?: string | null;
  autoSync?: boolean;
}): Promise<AdvancedIntegrationAccount> {
  const { data, error } = await supabase
    .from('advanced_integration_accounts')
    .upsert(
      {
        user_tracker_id: input.userTrackerId,
        provider_id: input.providerId,
        external_username: input.username,
        display_name: input.displayName ?? '',
        profile_url: input.profileUrl ?? null,
        ...(input.autoSync !== undefined ? { auto_sync: input.autoSync } : {}),
      },
      { onConflict: 'user_tracker_id,provider_id' },
    )
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

export async function updateAdvancedAccountAutoSync(
  accountId: string,
  autoSync: boolean,
): Promise<AdvancedIntegrationAccount> {
  const { data, error } = await supabase
    .from('advanced_integration_accounts')
    .update({ auto_sync: autoSync })
    .eq('id', accountId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

export async function updateAdvancedAccountProfile(
  accountId: string,
  profile: { displayName: string; profileUrl: string | null },
): Promise<AdvancedIntegrationAccount> {
  const { data, error } = await supabase
    .from('advanced_integration_accounts')
    .update({
      display_name: profile.displayName,
      profile_url: profile.profileUrl,
      last_profile_sync_at: new Date().toISOString(),
    })
    .eq('id', accountId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

export async function touchAdvancedAccountSynced(
  accountId: string,
): Promise<AdvancedIntegrationAccount> {
  const { data, error } = await supabase
    .from('advanced_integration_accounts')
    .update({ last_synced_at: new Date().toISOString() })
    .eq('id', accountId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

export async function createAdvancedSyncRun(input: {
  userTrackerId: string;
  providerId: string;
  kind: 'profile' | 'submissions' | 'manual';
}): Promise<AdvancedIntegrationSyncRun> {
  const { data, error } = await supabase
    .from('advanced_integration_sync_runs')
    .insert({
      user_tracker_id: input.userTrackerId,
      provider_id: input.providerId,
      kind: input.kind,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapSyncRun(data);
}

export async function finishAdvancedSyncRun(
  runId: string,
  input: {
    status: Enums<'advanced_integration_sync_status'>;
    message: string;
    errorCode?: string | null;
    importedCount?: number;
    matchedCount?: number;
  },
): Promise<AdvancedIntegrationSyncRun> {
  const { data, error } = await supabase
    .from('advanced_integration_sync_runs')
    .update({
      status: input.status,
      message: input.message,
      error_code: input.errorCode ?? null,
      imported_count: input.importedCount ?? 0,
      matched_count: input.matchedCount ?? 0,
      finished_at: new Date().toISOString(),
    })
    .eq('id', runId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapSyncRun(data);
}

export interface AdvancedImportInsert {
  submission: ExternalSubmission;
  matchedProblemId: string | null;
  matchConfidence: ImportMatchConfidence;
}

export async function insertAdvancedImports(input: {
  userTrackerId: string;
  providerId: string;
  syncRunId: string;
  imports: AdvancedImportInsert[];
}): Promise<AdvancedIntegrationImport[]> {
  if (input.imports.length === 0) {
    return [];
  }

  const rows: TablesInsert<'advanced_integration_imports'>[] = input.imports.map((item) => ({
    user_tracker_id: input.userTrackerId,
    sync_run_id: input.syncRunId,
    provider_id: input.providerId,
    external_id: item.submission.externalId,
    problem_slug: item.submission.slug,
    problem_title: item.submission.title,
    problem_number: item.submission.number,
    difficulty: item.submission.difficulty,
    status: item.submission.status,
    language: item.submission.language,
    submitted_at: item.submission.submittedAt,
    matched_problem_id: item.matchedProblemId,
    match_confidence: item.matchConfidence,
    raw: item.submission.raw as Json,
  }));

  const { data, error } = await supabase
    .from('advanced_integration_imports')
    .upsert(rows, {
      onConflict: 'user_tracker_id,provider_id,external_id',
      ignoreDuplicates: true,
    })
    .select('*');

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapImport);
}

export async function updateAdvancedImportMatch(
  importId: string,
  matchedProblemId: string | null,
): Promise<AdvancedIntegrationImport> {
  const { data, error } = await supabase
    .from('advanced_integration_imports')
    .update({
      matched_problem_id: matchedProblemId,
      match_confidence: matchedProblemId ? 'manual' : 'none',
    })
    .eq('id', importId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapImport(data);
}

export async function setAdvancedImportsStatus(
  importIds: string[],
  status: Extract<Enums<'advanced_integration_import_status'>, 'applied' | 'ignored'>,
): Promise<void> {
  if (importIds.length === 0) {
    return;
  }

  const { error } = await supabase
    .from('advanced_integration_imports')
    .update({
      import_status: status,
      applied_at: status === 'applied' ? new Date().toISOString() : null,
    })
    .in('id', importIds);

  if (error) {
    throw error;
  }
}
