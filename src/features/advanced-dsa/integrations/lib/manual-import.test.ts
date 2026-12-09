import { describe, expect, it } from 'vitest';

import { isAcceptedStatus, parseManualImport } from './manual-import';

describe('Advanced DSA manual LeetCode import', () => {
  const fixedNow = new Date('2026-12-09T12:00:00.000Z');

  it('parses LeetCode URLs, slugs, and numbered titles', () => {
    const result = parseManualImport(
      [
        'https://leetcode.com/problems/critical-connections-in-a-network/',
        '#312 Burst Balloons',
        'sum-of-distances-in-tree',
      ].join('\n'),
      fixedNow,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions.map((item) => ({ slug: item.slug, number: item.number }))).toEqual([
      { slug: 'critical-connections-in-a-network', number: null },
      { slug: 'burst-balloons', number: '312' },
      { slug: 'sum-of-distances-in-tree', number: null },
    ]);
  });

  it('parses JSON submission arrays and checks accepted statuses', () => {
    const result = parseManualImport(
      JSON.stringify([
        {
          id: '991',
          titleSlug: 'shortest-palindrome',
          title: 'Shortest Palindrome',
          statusDisplay: 'Accepted',
          timestamp: 1765000000,
        },
      ]),
      fixedNow,
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions).toHaveLength(1);
    expect(result.submissions[0]?.slug).toBe('shortest-palindrome');
    expect(isAcceptedStatus('Accepted')).toBe(true);
    expect(isAcceptedStatus('OK')).toBe(true);
    expect(isAcceptedStatus('AC')).toBe(true);
    expect(isAcceptedStatus('Wrong Answer')).toBe(false);
  });

  it('parses CSES task URLs, numeric IDs, and saved problemset HTML (full score only)', () => {
    const lineResult = parseManualImport(
      ['https://cses.fi/problemset/task/1694', '1131 Tree Diameter', '2080'].join('\n'),
      { now: fixedNow, providerId: 'cses' },
    );

    expect(lineResult.errors).toEqual([]);
    expect(lineResult.submissions.map((item) => item.number)).toEqual(['1694', '1131', '2080']);

    const htmlResult = parseManualImport(
      `<ul class="task-list">
        <li class="task"><a href="/problemset/task/1694">Download Speed</a><span class="detail">1000 / 1200</span><span class="task-score icon full"></span></li>
        <li class="task"><a href="/problemset/task/1695">Police Chase</a><span class="detail">800 / 900</span><span class="task-score icon zero"></span></li>
        <li class="task"><a href="/problemset/task/1131">Tree Diameter</a><span class="task-score icon full"></span></li>
      </ul>`,
      { now: fixedNow, providerId: 'cses' },
    );

    expect(htmlResult.errors).toEqual([]);
    expect(
      htmlResult.submissions.map((item) => ({ number: item.number, title: item.title })),
    ).toEqual([
      { number: '1694', title: 'Download Speed' },
      { number: '1131', title: 'Tree Diameter' },
    ]);
  });

  it('parses Codeforces and AtCoder URLs, compact IDs, and raw API JSON payloads', () => {
    const cfLines = parseManualImport(
      [
        'https://codeforces.com/problemset/problem/1082/G',
        '438D The Child and Sequence',
        '11/D',
      ].join('\n'),
      { now: fixedNow, providerId: 'codeforces' },
    );

    expect(cfLines.errors).toEqual([]);
    expect(cfLines.submissions.map((item) => item.number)).toEqual(['1082G', '438D', '11D']);

    const cfEnvelope = parseManualImport(
      JSON.stringify({
        status: 'OK',
        result: [
          {
            id: 501,
            creationTimeSeconds: 1765000000,
            verdict: 'OK',
            problem: { contestId: 1082, index: 'G', name: 'Petya and Graph', rating: 2400 },
          },
        ],
      }),
      { now: fixedNow, providerId: 'codeforces' },
    );

    expect(cfEnvelope.errors).toEqual([]);
    expect(cfEnvelope.submissions[0]).toMatchObject({
      number: '1082G',
      status: 'Accepted',
      difficulty: '2400',
    });

    const atCoderLines = parseManualImport(
      ['https://atcoder.jp/contests/abc135/tasks/abc135_f', 'dp_t Permutation', 'dp/s'].join('\n'),
      { now: fixedNow, providerId: 'atcoder' },
    );

    expect(atCoderLines.errors).toEqual([]);
    expect(atCoderLines.submissions.map((item) => item.number)).toEqual([
      'abc135_f',
      'dp_t',
      'dp_s',
    ]);
  });

  it('extracts only "ac" entries from leetcode.com/api/problems/all/ stat_status_pairs JSON', () => {
    const result = parseManualImport(
      JSON.stringify({
        user_name: 'alice',
        stat_status_pairs: [
          {
            stat: {
              question_id: 1292,
              frontend_question_id: 1192,
              question__title: 'Critical Connections in a Network',
              question__title_slug: 'critical-connections-in-a-network',
            },
            status: 'ac',
            difficulty: { level: 3 },
          },
          {
            stat: {
              question_id: 312,
              frontend_question_id: 312,
              question__title: 'Burst Balloons',
              question__title_slug: 'burst-balloons',
            },
            status: null,
            difficulty: { level: 3 },
          },
        ],
      }),
      { now: fixedNow, providerId: 'leetcode' },
    );

    expect(result.errors).toEqual([]);
    expect(result.submissions).toHaveLength(1);
    expect(result.submissions[0]).toMatchObject({
      slug: 'critical-connections-in-a-network',
      number: '1192',
      difficulty: 'Hard',
      status: 'Accepted',
    });
  });
});
