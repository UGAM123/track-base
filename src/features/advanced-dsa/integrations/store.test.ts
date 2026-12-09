import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdvancedDsaStore } from '../store';
import * as api from './api';
import * as registry from './registry';
import { useAdvancedIntegrationStore } from './store';

import type {
  AdvancedIntegrationAccount,
  AdvancedIntegrationImport,
  AdvancedIntegrationSyncRun,
} from './api';
import type { CodingPlatformProvider } from './types';

vi.mock('./api');

const baseAccount: AdvancedIntegrationAccount = {
  id: 'adv-acc-1',
  userTrackerId: 'tracker-adv-1',
  providerId: 'leetcode',
  username: 'alice',
  displayName: 'Alice',
  profileUrl: 'https://leetcode.com/u/alice/',
  autoSync: true,
  lastProfileSyncAt: null,
  lastSyncedAt: null,
};

const sampleRun: AdvancedIntegrationSyncRun = {
  id: 'adv-run-1',
  providerId: 'leetcode',
  kind: 'submissions',
  status: 'success',
  message: '',
  errorCode: null,
  importedCount: 0,
  matchedCount: 0,
  startedAt: '2026-12-09T10:00:00.000Z',
  finishedAt: null,
};

const pendingMatchedImport: AdvancedIntegrationImport = {
  id: 'adv-imp-1',
  syncRunId: 'adv-run-1',
  providerId: 'leetcode',
  externalId: 'sub-1192',
  slug: 'critical-connections-in-a-network',
  title: 'Critical Connections in a Network',
  number: '1192',
  difficulty: 'Hard',
  status: 'Accepted',
  language: 'cpp',
  submittedAt: '2026-12-09T10:00:00.000Z',
  matchedProblemId: 'lc-1192',
  matchConfidence: 'exact',
  importStatus: 'pending',
  appliedAt: null,
};

describe('useAdvancedIntegrationStore auto-sync', () => {
  const applyExternalSolves = vi.fn().mockResolvedValue(1);
  const fetchSubmissions = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAdvancedIntegrationStore.getState().reset();

    useAdvancedDsaStore.setState({
      status: 'ready',
      trackerId: 'tracker-adv-1',
      roadmap: [
        {
          id: 'phase-1',
          slug: 'advanced-graphs',
          title: 'Advanced Graphs',
          description: '',
          sortOrder: 1,
          problems: [
            {
              id: 'lc-1192',
              phaseId: 'phase-1',
              slug: 'critical-connections-in-a-network',
              title: 'Critical Connections in a Network',
              platform: 'LeetCode',
              externalId: '1192',
              url: 'https://leetcode.com/problems/critical-connections-in-a-network/',
              platformDifficulty: 'Hard',
              internalDifficulty: 'very_advanced',
              description: '',
              techniques: ['Tarjan'],
              prerequisites: [],
              estimatedMinutes: 90,
              categories: [],
              sources: [],
            },
            {
              id: 'cses-1694',
              phaseId: 'phase-1',
              slug: 'download-speed',
              title: 'Download Speed',
              platform: 'CSES',
              externalId: '1694',
              url: 'https://cses.fi/problemset/task/1694',
              platformDifficulty: 'Unrated',
              internalDifficulty: 'expert',
              description: '',
              techniques: ['Dinic'],
              prerequisites: [],
              estimatedMinutes: 110,
              categories: [],
              sources: [],
            },
          ],
        },
      ],
      applyExternalSolves,
    });

    fetchSubmissions.mockResolvedValue([
      {
        externalId: 'sub-1192',
        slug: 'critical-connections-in-a-network',
        title: 'Critical Connections in a Network',
        number: '1192',
        difficulty: 'Hard',
        status: 'Accepted',
        language: 'cpp',
        submittedAt: '2026-12-09T10:00:00.000Z',
        raw: {},
      },
    ]);

    const mockProvider: CodingPlatformProvider = {
      id: 'leetcode',
      name: 'LeetCode',
      description: '',
      limitations: [],
      capabilities: { profileLookup: true, submissionImport: true },
      profileUrl: (u) => `https://leetcode.com/u/${u}/`,
      lookupProfile: vi.fn(),
      fetchSubmissions,
    };

    vi.spyOn(registry, 'getIntegrationProvider').mockReturnValue(mockProvider);
    vi.mocked(api.createAdvancedSyncRun).mockResolvedValue(sampleRun);
    vi.mocked(api.finishAdvancedSyncRun).mockResolvedValue(sampleRun);
    vi.mocked(api.insertAdvancedImports).mockResolvedValue([pendingMatchedImport]);
    vi.mocked(api.setAdvancedImportsStatus).mockResolvedValue(undefined);
    vi.mocked(api.touchAdvancedAccountSynced).mockResolvedValue({
      ...baseAccount,
      lastSyncedAt: '2026-12-09T10:01:00.000Z',
    });
  });

  it('auto-syncs and marks matched advanced LeetCode problems solved without manual approval', async () => {
    vi.mocked(api.getAdvancedIntegrationSnapshot).mockResolvedValue({
      account: baseAccount,
      imports: [pendingMatchedImport],
      runs: [sampleRun],
    });

    const outcome = await useAdvancedIntegrationStore.getState().autoSyncIfNeeded('tracker-adv-1');

    expect(outcome?.autoApplied).toBe(1);
    expect(outcome?.problemsSolved).toBe(1);
    expect(applyExternalSolves).toHaveBeenCalledWith([
      {
        problemId: 'lc-1192',
        solvedAt: '2026-12-09T10:00:00.000Z',
        note: 'Auto-synced from a public LeetCode submission.',
      },
    ]);
    expect(api.setAdvancedImportsStatus).toHaveBeenCalledWith(['adv-imp-1'], 'applied');
  });

  it('supports manual-only CSES import without requiring a saved username', async () => {
    vi.restoreAllMocks();
    const csesImport: AdvancedIntegrationImport = {
      id: 'adv-imp-cses-1',
      syncRunId: 'adv-run-1',
      providerId: 'cses',
      externalId: 'manual-cses-1694',
      slug: 'cses-1694',
      title: 'CSES Task 1694',
      number: '1694',
      difficulty: null,
      status: 'Accepted',
      language: null,
      submittedAt: '2026-12-09T10:00:00.000Z',
      matchedProblemId: 'cses-1694',
      matchConfidence: 'exact',
      importStatus: 'pending',
      appliedAt: null,
    };

    vi.mocked(api.getAdvancedIntegrationSnapshot).mockResolvedValue({
      account: null,
      imports: [],
      runs: [],
    });
    vi.mocked(api.insertAdvancedImports).mockResolvedValue([csesImport]);

    await useAdvancedIntegrationStore.getState().load('tracker-adv-1', { providerId: 'cses' });

    await expect(useAdvancedIntegrationStore.getState().saveUsername('alice')).rejects.toThrow(
      /manual import only/i,
    );

    const manualOutcome = await useAdvancedIntegrationStore
      .getState()
      .importManual('https://cses.fi/problemset/task/1694');

    expect(manualOutcome.inserted).toBe(1);
    expect(manualOutcome.autoApplied).toBe(0);
    expect(api.insertAdvancedImports).toHaveBeenCalledWith(
      expect.objectContaining({
        providerId: 'cses',
        imports: [
          expect.objectContaining({
            matchedProblemId: 'cses-1694',
            matchConfidence: 'exact',
          }),
        ],
      }),
    );
  });
});
