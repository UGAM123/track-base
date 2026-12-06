import { supabase } from '@/services/supabase/client';

import type { Tables } from '@/services/supabase/database.types';
import type { Profile, ProfileUpdate, ThemeMode, UserSettings, UserSettingsUpdate } from './types';

function mapProfile(row: Tables<'profiles'>): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    timezone: row.timezone,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSettings(row: Tables<'user_settings'>): UserSettings {
  return {
    theme: row.theme,
    weekStartsOn: row.week_starts_on,
    dailyGoalMinutes: row.daily_goal_minutes,
    emailNotifications: row.email_notifications,
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapProfile(data) : null;
}

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapSettings(data) : null;
}

export async function updateProfile(userId: string, patch: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: patch.displayName,
      bio: patch.bio,
      timezone: patch.timezone,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapProfile(data);
}

export async function updateUserSettings(
  userId: string,
  patch: UserSettingsUpdate,
): Promise<UserSettings> {
  const payload: {
    theme?: ThemeMode;
    week_starts_on?: number;
    daily_goal_minutes?: number;
    email_notifications?: boolean;
  } = {};

  if (patch.theme !== undefined) payload.theme = patch.theme;
  if (patch.weekStartsOn !== undefined) payload.week_starts_on = patch.weekStartsOn;
  if (patch.dailyGoalMinutes !== undefined) payload.daily_goal_minutes = patch.dailyGoalMinutes;
  if (patch.emailNotifications !== undefined)
    payload.email_notifications = patch.emailNotifications;

  const { data, error } = await supabase
    .from('user_settings')
    .update(payload)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return mapSettings(data);
}
