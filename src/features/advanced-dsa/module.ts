import { lazy } from 'react';

import {
  ADVANCED_DSA_DESCRIPTION,
  ADVANCED_DSA_FEATURES,
  ADVANCED_DSA_SUMMARY,
  ADVANCED_DSA_TRACKER_ID,
  ADVANCED_DSA_TRACKER_NAME,
  ADVANCED_DSA_TRACKER_ROUTE,
} from './constants';

import type { TrackerModuleDefinition } from '@/features/trackers/types';

const AdvancedDsaTrackerLayout = lazy(() =>
  import('./pages/AdvancedDsaTrackerLayout').then((module) => ({
    default: module.AdvancedDsaTrackerLayout,
  })),
);

/**
 * Independent advanced DSA tracker. It shares only the platform shell, auth,
 * theme, and Supabase infrastructure with the fundamentals tracker.
 */
export const advancedDsaTrackerModule: TrackerModuleDefinition = {
  id: ADVANCED_DSA_TRACKER_ID,
  name: ADVANCED_DSA_TRACKER_NAME,
  summary: ADVANCED_DSA_SUMMARY,
  description: ADVANCED_DSA_DESCRIPTION,
  category: 'learning',
  icon: 'layers',
  route: ADVANCED_DSA_TRACKER_ROUTE,
  features: ADVANCED_DSA_FEATURES,
  component: AdvancedDsaTrackerLayout,
};
