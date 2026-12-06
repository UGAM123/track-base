import type { ComponentType } from 'react';

export type TrackerCategory =
  'learning' | 'projects' | 'certifications' | 'reading' | 'goals' | 'general';

export const TRACKER_CATEGORY_LABELS: Record<TrackerCategory, string> = {
  learning: 'Learning',
  projects: 'Projects',
  certifications: 'Certifications',
  reading: 'Reading',
  goals: 'Goals',
  general: 'General',
};

export type TrackerIconName = 'code' | 'book' | 'briefcase' | 'award' | 'target' | 'layers';

export interface TrackerDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: TrackerIconName;
  isActive: boolean;
}

export interface UserTracker {
  id: string;
  userId: string;
  trackerId: string;
  displayName: string | null;
  isArchived: boolean;
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TrackerModuleDefinition {
  id: string;
  name: string;
  summary: string;
  description: string;
  category: TrackerCategory;
  icon: TrackerIconName;
  route: string;
  features: string[];
  component: ComponentType;
}

export function toTrackerIconName(value: string): TrackerIconName {
  switch (value) {
    case 'code':
    case 'book':
    case 'briefcase':
    case 'award':
    case 'target':
    case 'layers':
      return value;
    default:
      return 'layers';
  }
}
