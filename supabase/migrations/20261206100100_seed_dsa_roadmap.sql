-- DSA Learning Tracker — roadmap seed data
--
-- Global roadmap content only. No user progress is created here. Re-running the
-- statements keeps the roadmap metadata up to date without touching user data.

-- ---------------------------------------------------------------------------
-- Phases
-- ---------------------------------------------------------------------------

insert into public.dsa_phases (slug, title, description, sort_order)
values
  (
    'foundations',
    'Foundations',
    'Core array, string, hashing, sorting, and search patterns that everything else builds on.',
    1
  ),
  (
    'linear-structures',
    'Linear Structures',
    'Pointer, window, linked list, stack, and queue techniques for sequential data.',
    2
  ),
  (
    'recursion-and-trees',
    'Recursion and Trees',
    'Recursive thinking, backtracking, tree traversal, and priority-based structures.',
    3
  ),
  (
    'advanced-algorithms',
    'Advanced Algorithms',
    'Greedy choices, graph traversal, and dynamic programming for harder problems.',
    4
  ),
  (
    'expert-practice',
    'Expert Practice',
    'Specialized data structures and mixed interview sets that combine multiple patterns.',
    5
  )
on conflict (slug) do update
set title = excluded.title,
    description = excluded.description,
    sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Topics
-- ---------------------------------------------------------------------------

insert into public.dsa_topics (phase_id, slug, title, description, sort_order)
select phase.id, seed.slug, seed.title, seed.description, seed.sort_order
from (
  values
    (
      'arrays-and-strings',
      'foundations',
      'Arrays and Strings',
      'Indexing, prefix products, frequency counting, and substring scanning.',
      1
    ),
    (
      'hashing-and-sorting',
      'foundations',
      'Hashing and Sorting',
      'Frequency maps, grouping, sorting invariants, and interval preparation.',
      2
    ),
    (
      'binary-search',
      'foundations',
      'Binary Search',
      'Lower and upper bounds, rotated arrays, and search over an answer space.',
      3
    ),
    (
      'two-pointers-sliding-window',
      'linear-structures',
      'Two Pointers and Sliding Window',
      'Opposite-end and same-direction pointers plus variable-size windows.',
      1
    ),
    (
      'linked-lists',
      'linear-structures',
      'Linked Lists',
      'Pointer rewiring, cycle detection, and constant-time cache designs.',
      2
    ),
    (
      'stacks-and-queues',
      'linear-structures',
      'Stacks and Queues',
      'Monotonic stacks, expression parsing, and queue-backed designs.',
      3
    ),
    (
      'recursion-backtracking',
      'recursion-and-trees',
      'Recursion and Backtracking',
      'Decision trees, pruning, permutation generation, and grid search.',
      1
    ),
    (
      'trees-and-bst',
      'recursion-and-trees',
      'Trees and Binary Search Trees',
      'DFS and BFS traversal, BST invariants, ancestry, and serialization.',
      2
    ),
    (
      'heaps-priority-queues',
      'recursion-and-trees',
      'Heaps and Priority Queues',
      'Top-k selection, streaming medians, scheduling, and k-way merges.',
      3
    ),
    (
      'greedy-intervals',
      'advanced-algorithms',
      'Greedy Algorithms and Intervals',
      'Local choices for reachability, fuel, and interval scheduling.',
      1
    ),
    (
      'graphs',
      'advanced-algorithms',
      'Graphs',
      'Grid and adjacency traversal, topological sorting, and shortest paths.',
      2
    ),
    (
      'dynamic-programming',
      'advanced-algorithms',
      'Dynamic Programming',
      'State design, transitions, and optimization over sequences and strings.',
      3
    ),
    (
      'advanced-data-structures',
      'expert-practice',
      'Advanced Data Structures',
      'Tries, union-find, range queries, and cache designs.',
      1
    ),
    (
      'mixed-interview-problems',
      'expert-practice',
      'Mixed Interview Problems',
      'Interview-style problems that combine several roadmap patterns.',
      2
    )
) as seed(slug, phase_slug, title, description, sort_order)
join public.dsa_phases phase on phase.slug = seed.phase_slug
on conflict (slug) do update
set phase_id = excluded.phase_id,
    title = excluded.title,
    description = excluded.description,
    sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Problems
-- ---------------------------------------------------------------------------

insert into public.dsa_problems (slug, title, platform, problem_number, url, difficulty)
select
  seed.slug,
  seed.title,
  'LeetCode',
  seed.problem_number,
  'https://leetcode.com/problems/' || seed.slug || '/',
  seed.difficulty::public.dsa_difficulty
from (
  values
    ('two-sum', 'Two Sum', '1', 'easy'),
    ('best-time-to-buy-and-sell-stock', 'Best Time to Buy and Sell Stock', '121', 'easy'),
    ('product-of-array-except-self', 'Product of Array Except Self', '238', 'medium'),
    (
      'longest-substring-without-repeating-characters',
      'Longest Substring Without Repeating Characters',
      '3',
      'medium'
    ),
    ('valid-anagram', 'Valid Anagram', '242', 'easy'),
    ('group-anagrams', 'Group Anagrams', '49', 'medium'),
    ('top-k-frequent-elements', 'Top K Frequent Elements', '347', 'medium'),
    ('sort-colors', 'Sort Colors', '75', 'medium'),
    ('merge-intervals', 'Merge Intervals', '56', 'medium'),
    ('contains-duplicate', 'Contains Duplicate', '217', 'easy'),
    ('binary-search', 'Binary Search', '704', 'easy'),
    ('search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', '33', 'medium'),
    (
      'find-minimum-in-rotated-sorted-array',
      'Find Minimum in Rotated Sorted Array',
      '153',
      'medium'
    ),
    ('koko-eating-bananas', 'Koko Eating Bananas', '875', 'medium'),
    ('median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', '4', 'hard'),
    ('valid-palindrome', 'Valid Palindrome', '125', 'easy'),
    ('container-with-most-water', 'Container With Most Water', '11', 'medium'),
    ('3sum', '3Sum', '15', 'medium'),
    (
      'longest-repeating-character-replacement',
      'Longest Repeating Character Replacement',
      '424',
      'medium'
    ),
    ('minimum-window-substring', 'Minimum Window Substring', '76', 'hard'),
    ('reverse-linked-list', 'Reverse Linked List', '206', 'easy'),
    ('merge-two-sorted-lists', 'Merge Two Sorted Lists', '21', 'easy'),
    ('linked-list-cycle', 'Linked List Cycle', '141', 'easy'),
    ('remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', '19', 'medium'),
    ('lru-cache', 'LRU Cache', '146', 'medium'),
    ('valid-parentheses', 'Valid Parentheses', '20', 'easy'),
    ('min-stack', 'Min Stack', '155', 'medium'),
    ('daily-temperatures', 'Daily Temperatures', '739', 'medium'),
    ('evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', '150', 'medium'),
    ('sliding-window-maximum', 'Sliding Window Maximum', '239', 'hard'),
    ('subsets', 'Subsets', '78', 'medium'),
    ('permutations', 'Permutations', '46', 'medium'),
    ('combination-sum', 'Combination Sum', '39', 'medium'),
    ('word-search', 'Word Search', '79', 'medium'),
    ('n-queens', 'N-Queens', '51', 'hard'),
    ('maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', '104', 'easy'),
    ('invert-binary-tree', 'Invert Binary Tree', '226', 'easy'),
    ('validate-binary-search-tree', 'Validate Binary Search Tree', '98', 'medium'),
    (
      'lowest-common-ancestor-of-a-binary-tree',
      'Lowest Common Ancestor of a Binary Tree',
      '236',
      'medium'
    ),
    (
      'serialize-and-deserialize-binary-tree',
      'Serialize and Deserialize Binary Tree',
      '297',
      'hard'
    ),
    ('kth-largest-element-in-an-array', 'Kth Largest Element in an Array', '215', 'medium'),
    ('find-median-from-data-stream', 'Find Median from Data Stream', '295', 'hard'),
    ('task-scheduler', 'Task Scheduler', '621', 'medium'),
    ('merge-k-sorted-lists', 'Merge k Sorted Lists', '23', 'hard'),
    ('jump-game', 'Jump Game', '55', 'medium'),
    ('gas-station', 'Gas Station', '134', 'medium'),
    ('non-overlapping-intervals', 'Non-overlapping Intervals', '435', 'medium'),
    ('insert-interval', 'Insert Interval', '57', 'medium'),
    ('number-of-islands', 'Number of Islands', '200', 'medium'),
    ('clone-graph', 'Clone Graph', '133', 'medium'),
    ('course-schedule', 'Course Schedule', '207', 'medium'),
    ('pacific-atlantic-water-flow', 'Pacific Atlantic Water Flow', '417', 'medium'),
    ('word-ladder', 'Word Ladder', '127', 'hard'),
    ('climbing-stairs', 'Climbing Stairs', '70', 'easy'),
    ('house-robber', 'House Robber', '198', 'medium'),
    ('coin-change', 'Coin Change', '322', 'medium'),
    ('longest-increasing-subsequence', 'Longest Increasing Subsequence', '300', 'medium'),
    ('edit-distance', 'Edit Distance', '72', 'hard'),
    ('implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', '208', 'medium'),
    (
      'design-add-and-search-words-data-structure',
      'Design Add and Search Words Data Structure',
      '211',
      'medium'
    ),
    ('redundant-connection', 'Redundant Connection', '684', 'medium'),
    ('range-sum-query-mutable', 'Range Sum Query - Mutable', '307', 'medium'),
    ('lfu-cache', 'LFU Cache', '460', 'hard'),
    ('trapping-rain-water', 'Trapping Rain Water', '42', 'hard'),
    ('word-break', 'Word Break', '139', 'medium'),
    ('find-all-anagrams-in-a-string', 'Find All Anagrams in a String', '438', 'medium'),
    ('maximum-subarray', 'Maximum Subarray', '53', 'medium'),
    ('design-twitter', 'Design Twitter', '355', 'medium')
) as seed(slug, title, problem_number, difficulty)
on conflict (slug) do update
set title = excluded.title,
    platform = excluded.platform,
    problem_number = excluded.problem_number,
    url = excluded.url,
    difficulty = excluded.difficulty;

-- ---------------------------------------------------------------------------
-- Topic ↔ problem ordering
-- ---------------------------------------------------------------------------

insert into public.dsa_topic_problems (topic_id, problem_id, sort_order)
select topic.id, problem.id, seed.sort_order
from (
  values
    ('arrays-and-strings', 'two-sum', 1),
    ('arrays-and-strings', 'best-time-to-buy-and-sell-stock', 2),
    ('arrays-and-strings', 'product-of-array-except-self', 3),
    ('arrays-and-strings', 'longest-substring-without-repeating-characters', 4),
    ('arrays-and-strings', 'valid-anagram', 5),
    ('hashing-and-sorting', 'group-anagrams', 1),
    ('hashing-and-sorting', 'top-k-frequent-elements', 2),
    ('hashing-and-sorting', 'sort-colors', 3),
    ('hashing-and-sorting', 'merge-intervals', 4),
    ('hashing-and-sorting', 'contains-duplicate', 5),
    ('hashing-and-sorting', 'valid-anagram', 6),
    ('binary-search', 'binary-search', 1),
    ('binary-search', 'search-in-rotated-sorted-array', 2),
    ('binary-search', 'find-minimum-in-rotated-sorted-array', 3),
    ('binary-search', 'koko-eating-bananas', 4),
    ('binary-search', 'median-of-two-sorted-arrays', 5),
    ('two-pointers-sliding-window', 'valid-palindrome', 1),
    ('two-pointers-sliding-window', 'container-with-most-water', 2),
    ('two-pointers-sliding-window', '3sum', 3),
    ('two-pointers-sliding-window', 'longest-repeating-character-replacement', 4),
    ('two-pointers-sliding-window', 'minimum-window-substring', 5),
    ('two-pointers-sliding-window', 'sliding-window-maximum', 6),
    ('two-pointers-sliding-window', 'trapping-rain-water', 7),
    ('two-pointers-sliding-window', 'find-all-anagrams-in-a-string', 8),
    ('linked-lists', 'reverse-linked-list', 1),
    ('linked-lists', 'merge-two-sorted-lists', 2),
    ('linked-lists', 'linked-list-cycle', 3),
    ('linked-lists', 'remove-nth-node-from-end-of-list', 4),
    ('linked-lists', 'lru-cache', 5),
    ('stacks-and-queues', 'valid-parentheses', 1),
    ('stacks-and-queues', 'min-stack', 2),
    ('stacks-and-queues', 'daily-temperatures', 3),
    ('stacks-and-queues', 'evaluate-reverse-polish-notation', 4),
    ('stacks-and-queues', 'sliding-window-maximum', 5),
    ('stacks-and-queues', 'trapping-rain-water', 6),
    ('recursion-backtracking', 'subsets', 1),
    ('recursion-backtracking', 'permutations', 2),
    ('recursion-backtracking', 'combination-sum', 3),
    ('recursion-backtracking', 'word-search', 4),
    ('recursion-backtracking', 'n-queens', 5),
    ('trees-and-bst', 'maximum-depth-of-binary-tree', 1),
    ('trees-and-bst', 'invert-binary-tree', 2),
    ('trees-and-bst', 'validate-binary-search-tree', 3),
    ('trees-and-bst', 'lowest-common-ancestor-of-a-binary-tree', 4),
    ('trees-and-bst', 'serialize-and-deserialize-binary-tree', 5),
    ('heaps-priority-queues', 'kth-largest-element-in-an-array', 1),
    ('heaps-priority-queues', 'find-median-from-data-stream', 2),
    ('heaps-priority-queues', 'task-scheduler', 3),
    ('heaps-priority-queues', 'merge-k-sorted-lists', 4),
    ('heaps-priority-queues', 'top-k-frequent-elements', 5),
    ('heaps-priority-queues', 'sliding-window-maximum', 6),
    ('heaps-priority-queues', 'design-twitter', 7),
    ('greedy-intervals', 'jump-game', 1),
    ('greedy-intervals', 'gas-station', 2),
    ('greedy-intervals', 'non-overlapping-intervals', 3),
    ('greedy-intervals', 'insert-interval', 4),
    ('greedy-intervals', 'merge-intervals', 5),
    ('graphs', 'number-of-islands', 1),
    ('graphs', 'clone-graph', 2),
    ('graphs', 'course-schedule', 3),
    ('graphs', 'pacific-atlantic-water-flow', 4),
    ('graphs', 'word-ladder', 5),
    ('dynamic-programming', 'climbing-stairs', 1),
    ('dynamic-programming', 'house-robber', 2),
    ('dynamic-programming', 'coin-change', 3),
    ('dynamic-programming', 'longest-increasing-subsequence', 4),
    ('dynamic-programming', 'edit-distance', 5),
    ('dynamic-programming', 'word-break', 6),
    ('dynamic-programming', 'maximum-subarray', 7),
    ('advanced-data-structures', 'implement-trie-prefix-tree', 1),
    (
      'advanced-data-structures',
      'design-add-and-search-words-data-structure',
      2
    ),
    ('advanced-data-structures', 'redundant-connection', 3),
    ('advanced-data-structures', 'range-sum-query-mutable', 4),
    ('advanced-data-structures', 'lfu-cache', 5),
    ('advanced-data-structures', 'lru-cache', 6),
    ('mixed-interview-problems', 'trapping-rain-water', 1),
    ('mixed-interview-problems', 'word-break', 2),
    ('mixed-interview-problems', 'find-all-anagrams-in-a-string', 3),
    ('mixed-interview-problems', 'maximum-subarray', 4),
    ('mixed-interview-problems', 'design-twitter', 5)
) as seed(topic_slug, problem_slug, sort_order)
join public.dsa_topics topic on topic.slug = seed.topic_slug
join public.dsa_problems problem on problem.slug = seed.problem_slug
on conflict (topic_id, problem_id) do update
set sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Topic prerequisites
-- ---------------------------------------------------------------------------

insert into public.dsa_topic_prerequisites (topic_id, prerequisite_topic_id)
select topic.id, prerequisite.id
from (
  values
    ('hashing-and-sorting', 'arrays-and-strings'),
    ('binary-search', 'arrays-and-strings'),
    ('binary-search', 'hashing-and-sorting'),
    ('two-pointers-sliding-window', 'arrays-and-strings'),
    ('two-pointers-sliding-window', 'hashing-and-sorting'),
    ('linked-lists', 'arrays-and-strings'),
    ('stacks-and-queues', 'arrays-and-strings'),
    ('stacks-and-queues', 'linked-lists'),
    ('recursion-backtracking', 'stacks-and-queues'),
    ('trees-and-bst', 'recursion-backtracking'),
    ('trees-and-bst', 'linked-lists'),
    ('heaps-priority-queues', 'trees-and-bst'),
    ('greedy-intervals', 'hashing-and-sorting'),
    ('graphs', 'trees-and-bst'),
    ('graphs', 'heaps-priority-queues'),
    ('dynamic-programming', 'recursion-backtracking'),
    ('dynamic-programming', 'greedy-intervals'),
    ('advanced-data-structures', 'trees-and-bst'),
    ('advanced-data-structures', 'heaps-priority-queues'),
    ('advanced-data-structures', 'graphs'),
    ('mixed-interview-problems', 'graphs'),
    ('mixed-interview-problems', 'dynamic-programming'),
    ('mixed-interview-problems', 'advanced-data-structures')
) as seed(topic_slug, prerequisite_slug)
join public.dsa_topics topic on topic.slug = seed.topic_slug
join public.dsa_topics prerequisite on prerequisite.slug = seed.prerequisite_slug
on conflict (topic_id, prerequisite_topic_id) do nothing;
