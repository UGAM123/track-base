import { lazy } from 'react';

import {
  LOGIC_PUZZLE_DESCRIPTION,
  LOGIC_PUZZLE_FEATURES,
  LOGIC_PUZZLE_SUMMARY,
  LOGIC_PUZZLE_TRACKER_ID,
  LOGIC_PUZZLE_TRACKER_NAME,
  LOGIC_PUZZLE_TRACKER_ROUTE,
} from './constants';

import type { TrackerModuleDefinition } from '@/features/trackers/types';

const LogicPuzzleTrackerLayout = lazy(() =>
  import('./pages/LogicPuzzleTrackerLayout').then((module) => ({
    default: module.LogicPuzzleTrackerLayout,
  })),
);

/**
 * Independent Logic Puzzle Tracker module. Shares only the core shell, auth,
 * theme, and Supabase client with other trackers.
 */
export const logicPuzzleTrackerModule: TrackerModuleDefinition = {
  id: LOGIC_PUZZLE_TRACKER_ID,
  name: LOGIC_PUZZLE_TRACKER_NAME,
  summary: LOGIC_PUZZLE_SUMMARY,
  description: LOGIC_PUZZLE_DESCRIPTION,
  category: 'learning',
  icon: 'target',
  route: LOGIC_PUZZLE_TRACKER_ROUTE,
  features: LOGIC_PUZZLE_FEATURES,
  component: LogicPuzzleTrackerLayout,
};
