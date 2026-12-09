import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDsaStore } from '../../store';
import { useIntegrationStore } from '../store';
import { DsaIntegrationsPanel } from './DsaIntegrationsPanel';

describe('DsaIntegrationsPanel auto-sync', () => {
  const saveUsername = vi.fn();
  const setAutoSync = vi.fn();
  const syncSubmissions = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    useDsaStore.setState({
      status: 'ready',
      trackerId: 'tracker-dsa-1',
      roadmap: [],
    });

    useIntegrationStore.setState({
      status: 'ready',
      error: null,
      trackerId: 'tracker-dsa-1',
      providerId: 'leetcode',
      account: null,
      profile: null,
      imports: [],
      runs: [],
      busy: null,
      load: vi.fn().mockResolvedValue(undefined),
      saveUsername,
      setAutoSync,
      syncSubmissions,
    });
  });

  it('allows enabling auto-sync before saving a username and immediately syncs on save', async () => {
    saveUsername.mockResolvedValue({
      id: 'acc-1',
      userTrackerId: 'tracker-dsa-1',
      providerId: 'leetcode',
      username: 'alice',
      displayName: '',
      profileUrl: 'https://leetcode.com/u/alice/',
      autoSync: true,
      lastProfileSyncAt: null,
      lastSyncedAt: null,
    });
    syncSubmissions.mockResolvedValue({
      inserted: 2,
      matched: 2,
      unmatched: 0,
      autoApplied: 2,
      problemsSolved: 2,
    });

    render(<DsaIntegrationsPanel />);

    fireEvent.change(screen.getByLabelText('LeetCode username'), {
      target: { value: 'alice' },
    });
    fireEvent.click(screen.getByRole('switch', { name: /Auto-sync solved problems/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save username/i }));

    await waitFor(() => {
      expect(saveUsername).toHaveBeenCalledWith('alice', { autoSync: true });
      expect(syncSubmissions).toHaveBeenCalledTimes(1);
    });
  });

  it('toggles auto-sync on a saved account via setAutoSync', async () => {
    useIntegrationStore.setState({
      account: {
        id: 'acc-1',
        userTrackerId: 'tracker-dsa-1',
        providerId: 'leetcode',
        username: 'alice',
        displayName: 'Alice',
        profileUrl: 'https://leetcode.com/u/alice/',
        autoSync: false,
        lastProfileSyncAt: null,
        lastSyncedAt: null,
      },
    });
    setAutoSync.mockResolvedValue({
      inserted: 1,
      matched: 1,
      unmatched: 0,
      autoApplied: 1,
      problemsSolved: 1,
    });

    render(<DsaIntegrationsPanel />);

    fireEvent.click(screen.getByRole('switch', { name: /Auto-sync solved problems/i }));

    await waitFor(() => {
      expect(setAutoSync).toHaveBeenCalledWith(true);
    });
  });

  it('displays the ~20 recent AC limit note and opens the JSON steps popup on info button click', () => {
    render(<DsaIntegrationsPanel />);

    expect(
      screen.getAllByText(/~20 most recent accepted submissions/i).length,
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(
      screen.getByRole('button', { name: /How to get your full LeetCode solved JSON/i }),
    );

    expect(screen.getByText(/Import full LeetCode history \(beyond 20 AC\)/i)).toBeInTheDocument();
    expect(screen.getByText(/leetcode\.com\/api\/problems\/all\//i)).toBeInTheDocument();
  });
});
