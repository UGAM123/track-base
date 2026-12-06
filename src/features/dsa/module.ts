import { lazy } from 'react';

import {
  DSA_DESCRIPTION,
  DSA_FEATURES,
  DSA_SUMMARY,
  DSA_TRACKER_ID,
  DSA_TRACKER_NAME,
  DSA_TRACKER_ROUTE,
} from './constants';

import type { TrackerModuleDefinition } from '@/features/trackers/types';

const DsaTrackerLayout = lazy(() =>
  import('./pages/DsaTrackerLayout').then((module) => ({ default: module.DsaTrackerLayout })),
);

/**
 * The module's public contract with the core platform. Everything DSA-specific
 * lives behind this entry point.
 */
export const dsaTrackerModule: TrackerModuleDefinition = {
  id: DSA_TRACKER_ID,
  name: DSA_TRACKER_NAME,
  summary: DSA_SUMMARY,
  description: DSA_DESCRIPTION,
  category: 'learning',
  icon: 'code',
  route: DSA_TRACKER_ROUTE,
  features: DSA_FEATURES,
  component: DsaTrackerLayout,
};
