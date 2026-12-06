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

  it('can look a module up by route', () => {
    expect(getTrackerModuleByRoute('/trackers/dsa-learning')?.id).toBe('dsa-learning');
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
