import { describe, expect, it } from 'vitest';

import { trackerModules, getTrackerModule, getTrackerModuleByRoute } from './registry';

describe('tracker registry', () => {
  it('registers the DSA learning tracker', () => {
    const module = getTrackerModule('dsa-learning');

    expect(module).toBeDefined();
    expect(module?.name).toBe('DSA Learning Tracker');
    expect(module?.category).toBe('learning');
    expect(module?.route).toBe('/trackers/dsa-learning');
  });

  it('registers the Logic Puzzle Tracker as an independent module', () => {
    const module = getTrackerModule('logic-puzzles');

    expect(module).toBeDefined();
    expect(module?.name).toBe('Logic Puzzle Tracker');
    expect(module?.category).toBe('learning');
    expect(module?.route).toBe('/trackers/logic-puzzles');
  });

  it('can look a module up by route', () => {
    expect(getTrackerModuleByRoute('/trackers/dsa-learning')?.id).toBe('dsa-learning');
    expect(getTrackerModuleByRoute('/trackers/advanced-dsa')?.id).toBe('advanced-dsa');
    expect(getTrackerModuleByRoute('/trackers/logic-puzzles')?.id).toBe('logic-puzzles');
    expect(getTrackerModuleByRoute('/trackers/unknown')).toBeUndefined();
  });

  it('does not return modules that are not registered', () => {
    expect(getTrackerModule('project-tracker')).toBeUndefined();
  });

  it('exposes unique module ids and routes', () => {
    const ids = trackerModules.map((module) => module.id);
    const routes = trackerModules.map((module) => module.route);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(routes).size).toBe(routes.length);
  });
});
