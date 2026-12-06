import { supabase } from '@/services/supabase/client';

import type { Tables } from '@/services/supabase/database.types';
import { toTrackerIconName } from './types';

import type { TrackerDefinition, UserTracker } from './types';

function mapDefinition(row: Tables<'tracker_definitions'>): TrackerDefinition {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    icon: toTrackerIconName(row.icon),
    isActive: row.is_active,
  };
}

function mapUserTracker(row: Tables<'user_trackers'>): UserTracker {
  return {
    id: row.id,
    userId: row.user_id,
    trackerId: row.tracker_id,
    displayName: row.display_name,
    isArchived: row.is_archived,
    settings:
      typeof row.settings === 'object' && row.settings !== null && !Array.isArray(row.settings)
        ? (row.settings as Record<string, unknown>)
        : {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTrackerDefinitions(): Promise<TrackerDefinition[]> {
  const { data, error } = await supabase
    .from('tracker_definitions')
    .select('*')
    .eq('is_active', true)
    .order('name');

  if (error) {
    throw error;
  }

  return data.map(mapDefinition);
}

export async function listUserTrackers(): Promise<UserTracker[]> {
  const { data, error } = await supabase
    .from('user_trackers')
    .select('*')
    .eq('is_archived', false)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data.map(mapUserTracker);
}

export async function ensureUserTracker(userId: string, trackerId: string): Promise<UserTracker> {
  const { data, error } = await supabase
    .from('user_trackers')
    .upsert(
      {
        user_id: userId,
        tracker_id: trackerId,
        is_archived: false,
      },
      { onConflict: 'user_id,tracker_id' },
    )
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapUserTracker(data);
}

export async function deleteUserTracker(userTrackerId: string): Promise<void> {
  const { error } = await supabase.from('user_trackers').delete().eq('id', userTrackerId);

  if (error) {
    throw error;
  }
}
