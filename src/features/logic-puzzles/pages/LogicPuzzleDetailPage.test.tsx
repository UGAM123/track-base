import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDefaultPuzzleProgress } from '../lib/progress';
import { useLogicPuzzleStore } from '../store';
import { LogicPuzzleDetailPage } from './LogicPuzzleDetailPage';

describe('LogicPuzzleDetailPage', () => {
  beforeEach(() => {
    useLogicPuzzleStore.getState().reset();
    useLogicPuzzleStore.setState({
      status: 'ready',
      trackerId: 'ut-logic-1',
      categories: [
        {
          id: 'cat-weighing',
          userTrackerId: null,
          isCustom: false,
          slug: 'weighing-and-measurement',
          title: 'Weighing and Measurement',
          description: '',
          exampleTopics: [],
          sortOrder: 1,
        },
      ],
      puzzles: [
        {
          id: 'puz-8balls',
          userTrackerId: null,
          isCustom: false,
          primaryCategoryId: 'cat-weighing',
          slug: 'eight-balls-balance-puzzle',
          title: 'The 8 Balls Puzzle',
          summary: 'Find the single heavier ball.',
          statement: 'You are given 8 identical-looking spheres and a two-pan balance scale.',
          difficulty: 'beginner',
          puzzleType: 'weighing',
          provenance: 'adapted_classic',
          sourcePlatform: 'Interview Logic Classic (Adapted)',
          sourceUrl: null,
          constraintsAssumptions: ['The odd ball is strictly heavier.'],
          expectedAnswerFormat: 'Integer minimum weighings',
          canonicalAnswer: 'SECRET_CANONICAL_2_WEIGHINGS',
          acceptedAnswers: ['2'],
          hints: ['FIRST_HINT_TERNARY', 'SECOND_HINT_SPLIT'],
          solutionExplanation: 'SECRET_EXPLANATION_WEIGH_3_VS_3',
          estimatedMinutes: 10,
          relatedPuzzleSlugs: [],
          tags: ['balance-scale'],
          workspaceType: 'water_jugs',
          visualPrompt: null,
          workspaceConfig: {
            jugA: { label: '3L Jug', capacity: 3 },
            jugB: { label: '5L Jug', capacity: 5 },
            targetLiters: 4,
          },
          categories: [
            {
              id: 'cat-weighing',
              slug: 'weighing-and-measurement',
              title: 'Weighing and Measurement',
              isCustom: false,
            },
          ],
          sources: [],
        },
      ],
      progress: new Map([['puz-8balls', createDefaultPuzzleProgress('ut-logic-1', 'puz-8balls')]]),
      attempts: [],
      revisions: [],
      settings: { revisionIntervals: [1, 3, 7, 14, 30] },
    });
  });

  function renderPage() {
    return render(
      <MemoryRouter initialEntries={['/trackers/logic-puzzles/puzzles/puz-8balls']}>
        <Routes>
          <Route
            path="/trackers/logic-puzzles/puzzles/:puzzleId"
            element={<LogicPuzzleDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('keeps solution and progressive hints hidden when opening a puzzle', () => {
    renderPage();

    expect(screen.getByText('The 8 Balls Puzzle')).toBeInTheDocument();
    expect(screen.queryByText('SECRET_CANONICAL_2_WEIGHINGS')).not.toBeInTheDocument();
    expect(screen.queryByText('SECRET_EXPLANATION_WEIGH_3_VS_3')).not.toBeInTheDocument();
    expect(screen.queryByText('FIRST_HINT_TERNARY')).not.toBeInTheDocument();
  });

  it('warns before revealing solution when no reasoning has been recorded, and reveals cleanly after reasoning is entered', async () => {
    const user = userEvent.setup();
    const markSpy = vi.fn().mockResolvedValue(undefined);
    useLogicPuzzleStore.setState({ markSolutionRevealed: markSpy });

    renderPage();

    // Clicking Reveal solution without reasoning warns first instead of showing answer
    await user.click(screen.getByRole('button', { name: /reveal solution/i }));
    expect(screen.queryByText('SECRET_CANONICAL_2_WEIGHINGS')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /write reasoning first/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /write reasoning first/i }));

    // Record reasoning in workspace first
    await user.type(
      screen.getByLabelText(/structured reasoning & deduction steps/i),
      'A balance scale has 3 outcomes so 3^2 = 9 covers 8 balls.',
    );

    // Now Reveal solution reveals immediately without extra warning
    await user.click(screen.getByRole('button', { name: /reveal solution/i }));
    expect(screen.getByText('SECRET_CANONICAL_2_WEIGHINGS')).toBeInTheDocument();
    expect(screen.getByText('SECRET_EXPLANATION_WEIGH_3_VS_3')).toBeInTheDocument();
    expect(markSpy).toHaveBeenCalledWith('puz-8balls');
  });
});
