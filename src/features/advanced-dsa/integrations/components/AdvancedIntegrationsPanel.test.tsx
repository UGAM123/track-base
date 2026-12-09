import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdvancedDsaStore } from '../../store';
import { useAdvancedIntegrationStore } from '../store';
import { AdvancedIntegrationsPanel } from './AdvancedIntegrationsPanel';

describe('AdvancedIntegrationsPanel', () => {
  beforeEach(() => {
    useAdvancedDsaStore.setState({
      status: 'ready',
      trackerId: 'tracker-adv-1',
      roadmap: [
        {
          id: 'phase-1',
          slug: 'advanced-graph-algorithms',
          title: 'Advanced Graph Algorithms',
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
            {
              id: 'cf-1082g',
              phaseId: 'phase-1',
              slug: 'petya-and-graph',
              title: 'Petya and Graph',
              platform: 'Codeforces',
              externalId: '1082G',
              url: 'https://codeforces.com/problemset/problem/1082/G',
              platformDifficulty: '2400',
              internalDifficulty: 'expert',
              description: '',
              techniques: ['Min cut'],
              prerequisites: [],
              estimatedMinutes: 150,
              categories: [],
              sources: [],
            },
          ],
        },
      ],
    });

    useAdvancedIntegrationStore.setState({
      status: 'ready',
      error: null,
      trackerId: 'tracker-adv-1',
      providerId: 'leetcode',
      account: null,
      profile: null,
      imports: [],
      runs: [],
      busy: null,
      load: vi.fn().mockResolvedValue(undefined),
    });
  });

  it('renders LeetCode sync controls and warns that non-LeetCode problems are tracked manually', () => {
    render(<AdvancedIntegrationsPanel />);

    expect(screen.getByText('LeetCode integration')).toBeInTheDocument();
    expect(
      screen.getByText('Some questions in this roadmap are not from LeetCode.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Codeforces \(1\) and CSES \(1\)/)).toBeInTheDocument();
    expect(screen.getByLabelText('LeetCode username')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Manual import/i })).toBeEnabled();
  });
});
