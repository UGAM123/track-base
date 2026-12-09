import { advancedDsaTrackerModule } from '@/features/advanced-dsa/module';
import { dsaTrackerModule } from '@/features/dsa/module';
import { logicPuzzleTrackerModule } from '@/features/logic-puzzles/module';

import type { TrackerModuleDefinition } from './types';

/**
 * Composition root for tracker modules.
 *
 * To add a tracker: implement the module under `src/features/<tracker>`, export
 * a `TrackerModuleDefinition`, and register it here. Core pages never import
 * tracker-specific business logic.
 */
export const trackerModules: readonly TrackerModuleDefinition[] = [
  dsaTrackerModule,
  advancedDsaTrackerModule,
  logicPuzzleTrackerModule,
];

const modulesById = new Map(trackerModules.map((module) => [module.id, module]));

export function getTrackerModule(trackerId: string): TrackerModuleDefinition | undefined {
  return modulesById.get(trackerId);
}

export function getTrackerModuleByRoute(route: string): TrackerModuleDefinition | undefined {
  return trackerModules.find((module) => module.route === route);
}
