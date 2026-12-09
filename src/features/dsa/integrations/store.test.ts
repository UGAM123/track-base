import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDsaStore } from '../store';
import * as api from './api';
import * as registry from './registry';
import { useIntegrationStore } from './store';

import type { IntegrationAccount, IntegrationImport, IntegrationSyncRun } from './api';
import type { CodingPlatformProvider } from './types';

vi.mock('./api');

const baseAccount: IntegrationAccount = {
  id: 'acc-1',
  userTrackerId: 'tracker-1',
  providerId: 'leetcode',
  username: 'alice',
  displayName: 'Alice',
  profileUrl: 'https://leetcode.com/u/alice/',
  autoSync: false,
  lastProfileSyncAt: null,
  lastSyncedAt: null,
};

const sampleRun: IntegrationSyncRun = {
  id: 'run-1',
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

const pendingMatchedImport: IntegrationImport = {
  id: 'imp-1',
  syncRunId: 'run-1',
  providerId: 'leetcode',
  externalId: 'sub-1',
  slug: 'two-sum',
  title: 'Two Sum',
  number: '1',
  difficulty: 'Easy',
  status: 'Accepted',
  language: 'typescript',
  submittedAt: '2026-12-09T10:00:00.000Z',
  matchedProblemId: 'prob-1',
  matchConfidence: 'exact',
  importStatus: 'pending',
  appliedAt: null,
};

describe('useIntegrationStore auto-sync', () => {
  const applyExternalSolves = vi.fn().mockResolvedValue(1);
  const fetchSubmissions = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useIntegrationStore.getState().reset();

    useDsaStore.setState({
      status: 'ready',
      trackerId: 'tracker-1',
      roadmap: [
        {
          id: 'phase-1',
          slug: 'foundations',
          title: 'Foundations',
          description: '',
          sortOrder: 1,
          topics: [
            {
              id: 'topic-1',
              phaseId: 'phase-1',
              slug: 'arrays',
              title: 'Arrays',
              description: '',
              sortOrder: 1,
              prerequisites: [],
              problems: [
                {
                  sortOrder: 1,
                  problem: {
                    id: 'prob-1',
                    slug: 'two-sum',
                    title: 'Two Sum',
                    platform: 'LeetCode',
                    problemNumber: '1',
                    url: 'https://leetcode.com/problems/two-sum/',
                    difficulty: 'easy',
                  },
                },
              ],
            },
          ],
        },
      ],
      applyExternalSolves,
    });

    fetchSubmissions.mockResolvedValue([
      {
        externalId: 'sub-1',
        slug: 'two-sum',
        title: 'Two Sum',
        number: '1',
        difficulty: 'Easy',
        status: 'Accepted',
        language: 'typescript',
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
    vi.mocked(api.createSyncRun).mockResolvedValue(sampleRun);
    vi.mocked(api.finishSyncRun).mockResolvedValue(sampleRun);
    vi.mocked(api.insertImports).mockResolvedValue([pendingMatchedImport]);
    vi.mocked(api.setImportsStatus).mockResolvedValue(undefined);
    vi.mocked(api.touchAccountSynced).mockImplementation(async () => ({
      ...baseAccount,
      autoSync: useIntegrationStore.getState().account?.autoSync ?? false,
      lastSyncedAt: '2026-12-09T10:01:00.000Z',
    }));
  });

  it('keeps imports pending for user approval when autoSync is disabled', async () => {
    vi.mocked(api.getIntegrationSnapshot).mockResolvedValue({
      account: { ...baseAccount, autoSync: false },
      imports: [pendingMatchedImport],
      runs: [sampleRun],
    });

    await useIntegrationStore.getState().load('tracker-1');
    const outcome = await useIntegrationStore.getState().syncSubmissions();

    expect(outcome.inserted).toBe(1);
    expect(outcome.autoApplied).toBe(0);
    expect(outcome.problemsSolved).toBe(0);
    expect(applyExternalSolves).not.toHaveBeenCalled();
    expect(api.setImportsStatus).not.toHaveBeenCalled();
  });

  it('automatically marks matched problems solved without user approval when autoSync is enabled', async () => {
    const autoAccount = { ...baseAccount, autoSync: true };
    vi.mocked(api.getIntegrationSnapshot)
      .mockResolvedValueOnce({
        account: autoAccount,
        imports: [],
        runs: [],
      })
      .mockResolvedValueOnce({
        account: autoAccount,
        imports: [pendingMatchedImport],
        runs: [sampleRun],
      })
      .mockResolvedValueOnce({
        account: autoAccount,
        imports: [
          {
            ...pendingMatchedImport,
            importStatus: 'applied',
            appliedAt: '2026-12-09T10:01:00.000Z',
          },
        ],
        runs: [sampleRun],
      });

    await useIntegrationStore.getState().load('tracker-1');
    const outcome = await useIntegrationStore.getState().syncSubmissions();

    expect(outcome.autoApplied).toBe(1);
    expect(outcome.problemsSolved).toBe(1);
    expect(applyExternalSolves).toHaveBeenCalledWith([
      {
        problemId: 'prob-1',
        solvedAt: '2026-12-09T10:00:00.000Z',
        note: 'Auto-synced from a public platform submission.',
      },
    ]);
    expect(api.setImportsStatus).toHaveBeenCalledWith(['imp-1'], 'applied');
  });

  it('enables autoSync via setAutoSync and immediately syncs the set username', async () => {
    const autoAccount = { ...baseAccount, autoSync: true };
    vi.mocked(api.updateAccountAutoSync).mockResolvedValue(autoAccount);
    vi.mocked(api.getIntegrationSnapshot).mockResolvedValue({
      account: autoAccount,
      imports: [pendingMatchedImport],
      runs: [sampleRun],
    });

    useIntegrationStore.setState({
      status: 'ready',
      trackerId: 'tracker-1',
      account: { ...baseAccount, autoSync: false },
    });

    const outcome = await useIntegrationStore.getState().setAutoSync(true);

    expect(api.updateAccountAutoSync).toHaveBeenCalledWith('acc-1', true);
    expect(fetchSubmissions).toHaveBeenCalledWith('alice', 100);
    expect(outcome?.problemsSolved).toBe(1);
    expect(applyExternalSolves).toHaveBeenCalledTimes(1);
  });

  it('runs background autoSyncIfNeeded once within the cooldown window when enabled', async () => {
    const autoAccount = { ...baseAccount, autoSync: true };
    vi.mocked(api.getIntegrationSnapshot).mockResolvedValue({
      account: autoAccount,
      imports: [pendingMatchedImport],
      runs: [sampleRun],
    });

    const first = await useIntegrationStore.getState().autoSyncIfNeeded('tracker-1');
    const second = await useIntegrationStore.getState().autoSyncIfNeeded('tracker-1');

    expect(first?.problemsSolved).toBe(1);
    expect(second).toBeNull();
    expect(fetchSubmissions).toHaveBeenCalledTimes(1);
  });
});
