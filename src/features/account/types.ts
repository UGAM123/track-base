import type { Enums } from '@/services/supabase/database.types';

export type ThemeMode = Enums<'app_theme'>;

export interface Profile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  theme: ThemeMode;
  weekStartsOn: number;
  dailyGoalMinutes: number;
  emailNotifications: boolean;
}

export interface ProfileUpdate {
  displayName: string;
  bio: string;
  timezone: string;
}

export type UserSettingsUpdate = Partial<UserSettings>;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'dark',
  weekStartsOn: 1,
  dailyGoalMinutes: 30,
  emailNotifications: false,
};

export const DEFAULT_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
