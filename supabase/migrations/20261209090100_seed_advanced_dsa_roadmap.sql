-- Advanced DSA Tracker — roadmap seed data
--
-- Global roadmap content only. No user progress is created here. Re-running the
-- statements updates advanced roadmap metadata without touching user data or
-- any DSA Learning Tracker table.
--
-- Curation notes: every problem was checked against the 68 learning-tracker
-- problems by platform + external id, slug, normalized title, URL, and known
-- equivalent statements. See README.md for the duplicate report.

-- ---------------------------------------------------------------------------
-- Tracker catalogue entry
-- ---------------------------------------------------------------------------

insert into public.tracker_definitions (id, name, description, category, icon)
values (
  'advanced-dsa',
  'Advanced DSA Tracker',
  'Beyond the fundamentals: advanced graph, flow, DP, data structure, tree, string, and geometry problems.',
  'learning',
  'layers'
)
on conflict (id) do update
set name = excluded.name,
    description = excluded.description,
    category = excluded.category,
    icon = excluded.icon,
    is_active = true;

-- ---------------------------------------------------------------------------
-- Phases
-- ---------------------------------------------------------------------------

insert into public.advanced_phases (slug, title, description, sort_order)
values
  ('advanced-graph-algorithms', 'Advanced Graph Algorithms', 'Bridges, Eulerian paths, shortest paths, spanning trees, and advanced graph connectivity.', 1),
  ('network-flow-and-graph-theory', 'Network Flow & Advanced Graph Theory', 'Maximum flow, minimum cut, bipartite matching, 2-SAT, and strongly connected components.', 2),
  ('advanced-dynamic-programming', 'Advanced Dynamic Programming', 'Interval, bitmask, profile, insertion, and optimization DP beyond the fundamentals.', 3),
  ('advanced-data-structures-and-range-queries', 'Advanced Data Structures & Range Queries', 'Fenwick trees, segment trees, implicit treaps, sweeps, and coordinate compression.', 4),
  ('advanced-tree-algorithms', 'Advanced Tree Algorithms', 'Tree DP, rerooting, LCA, centroid decomposition, and tree diameter techniques.', 5),
  ('advanced-string-algorithms', 'Advanced String Algorithms', 'KMP, Z-function, rolling hash, suffix arrays, suffix automata, and string DP.', 6),
  ('computational-geometry', 'Computational Geometry', 'Orientation, intersections, convex hulls, point-in-polygon tests, and area computation.', 7)
on conflict (slug) do update
set title = excluded.title,
    description = excluded.description,
    sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------

insert into public.advanced_problem_categories (slug, title, description, sort_order)
values
  ('graph-traversal', 'Graph Traversal', 'DFS, BFS, connectivity, and low-link graph algorithms.', 1),
  ('shortest-paths', 'Shortest Paths', 'Dijkstra, Bellman-Ford, Floyd-Warshall, and related relaxations.', 2),
  ('minimum-spanning-tree', 'Minimum Spanning Tree', 'Prim, Kruskal, and MST-based optimization.', 3),
  ('union-find', 'Union-Find', 'Disjoint-set union and dynamic connectivity.', 4),
  ('eulerian-and-topological', 'Eulerian & Topological', 'Eulerian trails, topological ordering, and leaf peeling.', 5),
  ('network-flow', 'Network Flow', 'Maximum flow, residual graphs, and flow decomposition.', 6),
  ('bipartite-matching', 'Bipartite Matching', 'Augmenting paths, Hopcroft-Karp, and assignment.', 7),
  ('strongly-connected-components', 'Strongly Connected Components', 'SCC discovery, condensation, and implication graphs.', 8),
  ('two-sat', '2-SAT', 'Satisfiability of two-literal clauses through SCCs.', 9),
  ('min-cut', 'Minimum Cut', 'Minimum s-t cuts, max closure, and project selection.', 10),
  ('dynamic-programming', 'Dynamic Programming', 'State design, transitions, and optimization.', 11),
  ('bitmask-dp', 'Bitmask DP', 'Subset enumeration and Hamiltonian-style DP.', 12),
  ('interval-dp', 'Interval DP', 'DP over ranges, splits, and merge orders.', 13),
  ('lis', 'Longest Increasing Subsequence', 'LIS, patience sorting, and sequence optimization.', 14),
  ('tree-dp', 'Tree DP', 'Subtree states, rerooting, and tree path counting.', 15),
  ('fenwick-tree', 'Fenwick Tree', 'Binary indexed trees for prefix and order statistics.', 16),
  ('segment-tree', 'Segment Tree', 'Range queries, lazy propagation, and segment tree beats.', 17),
  ('sweep-line', 'Sweep Line', 'Event ordering and geometric or interval sweeps.', 18),
  ('coordinate-compression', 'Coordinate Compression', 'Compressing sparse coordinates for range structures.', 19),
  ('implicit-treap', 'Implicit Treap', 'Sequence editing with split/merge balanced trees.', 20),
  ('lca-and-binary-lifting', 'LCA & Binary Lifting', 'Ancestor jumps and lowest common ancestors.', 21),
  ('centroid-decomposition', 'Centroid Decomposition', 'Divide-and-conquer over tree centroids.', 22),
  ('rerooting', 'Rerooting DP', 'Two-pass tree DP for all-node answers.', 23),
  ('kmp-and-z', 'KMP & Z-Function', 'Linear-time prefix and pattern matching algorithms.', 24),
  ('rolling-hash', 'Rolling Hash', 'Hashing-based substring comparison and search.', 25),
  ('suffix-array', 'Suffix Array', 'Suffix ordering, LCP intervals, and substring queries.', 26),
  ('suffix-automaton', 'Suffix Automaton', 'Compact automata for substring and occurrence queries.', 27),
  ('string-dp', 'String DP', 'Dynamic programming over strings and automata.', 28),
  ('convex-hull', 'Convex Hull', 'Monotone chain and hull-based geometric reasoning.', 29),
  ('line-intersection', 'Line Intersection', 'Orientation, segment intersection, and collinearity.', 30),
  ('point-in-polygon', 'Point in Polygon', 'Ray casting, winding number, and boundary tests.', 31),
  ('lattice-geometry', 'Lattice Geometry', 'Integer-coordinate geometry and slope normalization.', 32),
  ('area-computation', 'Area Computation', 'Union areas, rectangle accounting, and polygon area.', 33)
on conflict (slug) do update
set title = excluded.title,
    description = excluded.description,
    sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Problems
-- ---------------------------------------------------------------------------

with seed (
  phase_slug,
  slug,
  title,
  platform,
  external_id,
  url,
  platform_difficulty,
  internal_difficulty,
  description,
  techniques,
  prerequisites,
  estimated_minutes,
  category_slugs
) as (
  values
  ('advanced-graph-algorithms', 'critical-connections-in-a-network', 'Critical Connections in a Network', 'LeetCode', '1192', 'https://leetcode.com/problems/critical-connections-in-a-network/', 'Hard', 'very_advanced', 'Find every bridge in an undirected graph whose removal disconnects at least one pair of servers.', array['Tarjan bridge finding', 'DFS low-link', 'Graph connectivity']::text[], array['DFS traversal', 'Connected components']::text[], 90, array['graph-traversal']::text[]),
  ('advanced-graph-algorithms', 'reconstruct-itinerary', 'Reconstruct Itinerary', 'LeetCode', '332', 'https://leetcode.com/problems/reconstruct-itinerary/', 'Hard', 'very_advanced', 'Rebuild a valid itinerary that uses every flight exactly once, starting from JFK.', array['Hierholzer algorithm', 'Eulerian path', 'Priority queue']::text[], array['Graph representation', 'DFS traversal']::text[], 85, array['eulerian-and-topological', 'graph-traversal']::text[]),
  ('advanced-graph-algorithms', 'min-cost-to-connect-all-points', 'Min Cost to Connect All Points', 'LeetCode', '1584', 'https://leetcode.com/problems/min-cost-to-connect-all-points/', 'Medium', 'advanced', 'Connect every point on a plane with minimum total Manhattan distance.', array['Prim algorithm', 'Kruskal algorithm', 'Manhattan distance']::text[], array['Minimum spanning tree', 'Union-find']::text[], 60, array['minimum-spanning-tree', 'union-find']::text[]),
  ('advanced-graph-algorithms', 'network-delay-time', 'Network Delay Time', 'LeetCode', '743', 'https://leetcode.com/problems/network-delay-time/', 'Medium', 'advanced', 'Compute how long a signal takes to reach every node from a source in a weighted directed graph.', array['Dijkstra algorithm', 'Adjacency list', 'Priority queue']::text[], array['Weighted graphs', 'Shortest paths']::text[], 55, array['shortest-paths', 'graph-traversal']::text[]),
  ('advanced-graph-algorithms', 'cheapest-flights-within-k-stops', 'Cheapest Flights Within K Stops', 'LeetCode', '787', 'https://leetcode.com/problems/cheapest-flights-within-k-stops/', 'Medium', 'very_advanced', 'Find the cheapest route with at most K intermediate stops, bounding relaxations by stop count.', array['Bellman-Ford', 'BFS layering', 'Dynamic programming']::text[], array['Weighted graphs', 'Shortest paths']::text[], 80, array['shortest-paths', 'dynamic-programming']::text[]),
  ('advanced-graph-algorithms', 'path-with-maximum-probability', 'Path with Maximum Probability', 'LeetCode', '1514', 'https://leetcode.com/problems/path-with-maximum-probability/', 'Medium', 'advanced', 'Maximize the probability of reaching a destination in an undirected graph with multiplicative edge weights.', array['Dijkstra variant', 'Max-heap', 'Graph relaxation']::text[], array['Dijkstra algorithm', 'Priority queue']::text[], 55, array['shortest-paths']::text[]),
  ('advanced-graph-algorithms', 'find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance', 'Find the City With the Smallest Number of Neighbors at a Threshold Distance', 'LeetCode', '1334', 'https://leetcode.com/problems/find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/', 'Medium', 'very_advanced', 'Use all-pairs shortest paths to pick the city with the fewest reachable neighbors within a distance threshold.', array['Floyd-Warshall', 'All-pairs shortest paths', 'Tie-breaking']::text[], array['Dynamic programming', 'Weighted graphs']::text[], 70, array['shortest-paths', 'dynamic-programming']::text[]),
  ('advanced-graph-algorithms', 'minimum-height-trees', 'Minimum Height Trees', 'LeetCode', '310', 'https://leetcode.com/problems/minimum-height-trees/', 'Medium', 'very_advanced', 'Find the centroids of an undirected tree by repeatedly peeling away leaves.', array['Topological peeling', 'BFS', 'Tree centroids']::text[], array['Tree traversal', 'Degree counting']::text[], 65, array['graph-traversal', 'eulerian-and-topological']::text[]),
  ('advanced-graph-algorithms', 'accounts-merge', 'Accounts Merge', 'LeetCode', '721', 'https://leetcode.com/problems/accounts-merge/', 'Medium', 'advanced', 'Merge accounts that share at least one email, preserving a deterministic email order.', array['Union-find', 'Hash map', 'Component merging']::text[], array['Union-find', 'Graph connectivity']::text[], 55, array['union-find', 'graph-traversal']::text[]),
  ('network-flow-and-graph-theory', 'download-speed', 'Download Speed', 'CSES', '1694', 'https://cses.fi/problemset/task/1694', 'Unrated', 'expert', 'Compute the maximum data throughput of a directed network with edge capacities.', array['Dinic algorithm', 'Max flow', 'Residual graph']::text[], array['Graph representation', 'BFS levels']::text[], 110, array['network-flow']::text[]),
  ('network-flow-and-graph-theory', 'police-chase', 'Police Chase', 'CSES', '1695', 'https://cses.fi/problemset/task/1695', 'Unrated', 'expert', 'Find a minimum-capacity set of roads whose removal separates two cities.', array['Min cut', 'Max-flow min-cut theorem', 'Residual reachability']::text[], array['Max flow']::text[], 120, array['network-flow', 'min-cut']::text[]),
  ('network-flow-and-graph-theory', 'school-dance', 'School Dance', 'CSES', '1696', 'https://cses.fi/problemset/task/1696', 'Unrated', 'very_advanced', 'Pair boys and girls so that as many compatible pairs as possible are formed.', array['Hopcroft-Karp', 'Augmenting paths', 'Bipartite matching']::text[], array['Bipartite graphs', 'BFS and DFS']::text[], 100, array['bipartite-matching', 'network-flow']::text[]),
  ('network-flow-and-graph-theory', 'distinct-routes', 'Distinct Routes', 'CSES', '1711', 'https://cses.fi/problemset/task/1711', 'Unrated', 'expert', 'Decompose a maximum flow into edge-disjoint routes from source to sink.', array['Flow decomposition', 'Dinic algorithm', 'Residual graph']::text[], array['Max flow', 'Path reconstruction']::text[], 130, array['network-flow']::text[]),
  ('network-flow-and-graph-theory', 'planets-and-kingdoms', 'Planets and Kingdoms', 'CSES', '1683', 'https://cses.fi/problemset/task/1683', 'Unrated', 'very_advanced', 'Partition a directed graph into strongly connected components and label each component.', array['Kosaraju algorithm', 'Tarjan algorithm', 'SCC condensation']::text[], array['DFS traversal', 'Directed graphs']::text[], 90, array['strongly-connected-components', 'graph-traversal']::text[]),
  ('network-flow-and-graph-theory', 'giant-pizza', 'Giant Pizza', 'CSES', '1684', 'https://cses.fi/problemset/task/1684', 'Unrated', 'expert', 'Decide whether a set of two-literal constraints is satisfiable and construct one assignment.', array['2-SAT', 'Implication graph', 'Tarjan SCC']::text[], array['Strongly connected components', 'Boolean logic']::text[], 130, array['two-sat', 'strongly-connected-components']::text[]),
  ('network-flow-and-graph-theory', 'necessary-roads', 'Necessary Roads', 'CSES', '2076', 'https://cses.fi/problemset/task/2076', 'Unrated', 'very_advanced', 'Identify road segments that are bridges in an undirected road network.', array['Bridge finding', 'Low-link values', 'DFS']::text[], array['DFS traversal', 'Graph connectivity']::text[], 85, array['graph-traversal']::text[]),
  ('network-flow-and-graph-theory', 'petya-and-graph', 'Petya and Graph', 'Codeforces', '1082G', 'https://codeforces.com/problemset/problem/1082/G', '2400', 'expert', 'Select a set of edges and their endpoints that maximizes total edge weight minus vertex costs.', array['Maximum weight closure', 'Min cut', 'Project selection']::text[], array['Max flow', 'Min cut']::text[], 150, array['min-cut', 'network-flow']::text[]),
  ('network-flow-and-graph-theory', 'maximize-mex', 'Maximize Mex', 'Codeforces', '1139E', 'https://codeforces.com/problemset/problem/1139/E', '2400', 'expert', 'Assign students to clubs over time to keep the mex of selected skill values as large as possible.', array['Bipartite matching', 'Offline processing', 'Greedy matching']::text[], array['Bipartite matching', 'Graph theory']::text[], 140, array['bipartite-matching']::text[]),
  ('advanced-dynamic-programming', 'regular-expression-matching', 'Regular Expression Matching', 'LeetCode', '10', 'https://leetcode.com/problems/regular-expression-matching/', 'Hard', 'very_advanced', 'Implement regular expression matching with dot and star operators over an entire string.', array['2D DP', 'Memoized recursion', 'Pattern transitions']::text[], array['Dynamic programming', 'String traversal']::text[], 90, array['dynamic-programming', 'string-dp']::text[]),
  ('advanced-dynamic-programming', 'burst-balloons', 'Burst Balloons', 'LeetCode', '312', 'https://leetcode.com/problems/burst-balloons/', 'Hard', 'very_advanced', 'Choose the order of bursting balloons to maximize collected coins using interval DP.', array['Interval DP', 'Divide and conquer', 'State ordering']::text[], array['Dynamic programming', 'Recursion']::text[], 100, array['dynamic-programming', 'interval-dp']::text[]),
  ('advanced-dynamic-programming', 'russian-doll-envelopes', 'Russian Doll Envelopes', 'LeetCode', '354', 'https://leetcode.com/problems/russian-doll-envelopes/', 'Hard', 'very_advanced', 'Find the maximum number of envelopes that can nest inside one another.', array['Sorting', 'Longest increasing subsequence', 'Binary search']::text[], array['LIS', 'Sorting']::text[], 80, array['dynamic-programming', 'lis']::text[]),
  ('advanced-dynamic-programming', 'super-egg-drop', 'Super Egg Drop', 'LeetCode', '887', 'https://leetcode.com/problems/super-egg-drop/', 'Hard', 'expert', 'Determine the minimum number of moves needed to find the critical floor with a limited number of eggs.', array['DP with binary search', 'State compression', 'Minimax']::text[], array['Dynamic programming', 'Binary search']::text[], 140, array['dynamic-programming']::text[]),
  ('advanced-dynamic-programming', 'remove-boxes', 'Remove Boxes', 'LeetCode', '546', 'https://leetcode.com/problems/remove-boxes/', 'Hard', 'expert', 'Remove groups of same-colored boxes to maximize points using interval DP with an extra count state.', array['Interval DP', 'State augmentation', 'Memoization']::text[], array['Interval DP', 'Recursion']::text[], 150, array['dynamic-programming', 'interval-dp']::text[]),
  ('advanced-dynamic-programming', 'a-simple-task', 'A Simple Task', 'Codeforces', '11D', 'https://codeforces.com/problemset/problem/11/D', '2200', 'expert', 'Count simple cycles in an undirected graph using subset DP over visited vertices.', array['Bitmask DP', 'Hamiltonian cycles', 'Subset enumeration']::text[], array['Bitmask DP', 'Graph representation']::text[], 150, array['bitmask-dp', 'dynamic-programming', 'graph-traversal']::text[]),
  ('advanced-dynamic-programming', 'elevator-rides', 'Elevator Rides', 'CSES', '1653', 'https://cses.fi/problemset/task/1653', 'Unrated', 'expert', 'Minimize elevator rides and the weight of the last ride using subset DP.', array['Bitmask DP', 'Subset enumeration', 'Pareto minimization']::text[], array['Bitmask DP', 'Dynamic programming']::text[], 120, array['bitmask-dp', 'dynamic-programming']::text[]),
  ('advanced-dynamic-programming', 'counting-tilings', 'Counting Tilings', 'CSES', '2181', 'https://cses.fi/problemset/task/2181', 'Unrated', 'expert', 'Count the number of ways to tile a grid with dominoes using broken-profile DP.', array['Profile DP', 'Bitmask transitions', 'Grid DP']::text[], array['Bitmask DP', 'Grid traversal']::text[], 140, array['dynamic-programming', 'bitmask-dp']::text[]),
  ('advanced-dynamic-programming', 'atcoder-dp-t-permutation', 'Permutation', 'AtCoder', 'dp_t', 'https://atcoder.jp/contests/dp/tasks/dp_t', 'Unrated', 'expert', 'Count permutations that satisfy a sequence of less-than and greater-than constraints using insertion DP.', array['Insertion DP', 'Prefix sums', 'Combinatorial DP']::text[], array['Dynamic programming', 'Prefix sums']::text[], 130, array['dynamic-programming']::text[]),
  ('advanced-data-structures-and-range-queries', 'count-of-smaller-numbers-after-self', 'Count of Smaller Numbers After Self', 'LeetCode', '315', 'https://leetcode.com/problems/count-of-smaller-numbers-after-self/', 'Hard', 'advanced', 'For each element, count how many later elements are smaller.', array['Fenwick tree', 'Coordinate compression', 'Merge sort']::text[], array['Fenwick tree', 'Sorting']::text[], 75, array['fenwick-tree', 'coordinate-compression']::text[]),
  ('advanced-data-structures-and-range-queries', 'reverse-pairs', 'Reverse Pairs', 'LeetCode', '493', 'https://leetcode.com/problems/reverse-pairs/', 'Hard', 'very_advanced', 'Count pairs i < j with nums[i] greater than twice nums[j].', array['Fenwick tree', 'Divide and conquer', 'Coordinate compression']::text[], array['Fenwick tree', 'Merge sort']::text[], 85, array['fenwick-tree', 'coordinate-compression']::text[]),
  ('advanced-data-structures-and-range-queries', 'count-of-range-sum', 'Count of Range Sum', 'LeetCode', '327', 'https://leetcode.com/problems/count-of-range-sum/', 'Hard', 'expert', 'Count subarrays whose sum lies inside a given range using prefix sums and order statistics.', array['Prefix sums', 'Fenwick tree', 'Coordinate compression']::text[], array['Prefix sums', 'Fenwick tree']::text[], 100, array['fenwick-tree', 'coordinate-compression']::text[]),
  ('advanced-data-structures-and-range-queries', 'the-skyline-problem', 'The Skyline Problem', 'LeetCode', '218', 'https://leetcode.com/problems/the-skyline-problem/', 'Hard', 'expert', 'Build the skyline formed by overlapping rectangles using a sweep line over critical x-coordinates.', array['Sweep line', 'Priority queue', 'Event sorting']::text[], array['Heap', 'Sorting']::text[], 110, array['sweep-line', 'segment-tree']::text[]),
  ('advanced-data-structures-and-range-queries', 'falling-squares', 'Falling Squares', 'LeetCode', '699', 'https://leetcode.com/problems/falling-squares/', 'Hard', 'expert', 'Track the maximum height after dropping axis-aligned squares using coordinate compression and range updates.', array['Segment tree', 'Coordinate compression', 'Range maximum']::text[], array['Segment tree', 'Coordinate compression']::text[], 110, array['segment-tree', 'coordinate-compression']::text[]),
  ('advanced-data-structures-and-range-queries', 'range-module', 'Range Module', 'LeetCode', '715', 'https://leetcode.com/problems/range-module/', 'Hard', 'expert', 'Maintain a set of half-open intervals with add, remove, and query operations.', array['Interval map', 'Segment tree', 'Boundary handling']::text[], array['Ordered map', 'Interval logic']::text[], 120, array['segment-tree', 'coordinate-compression']::text[]),
  ('advanced-data-structures-and-range-queries', 'cut-and-paste', 'Cut and Paste', 'CSES', '2072', 'https://cses.fi/problemset/task/2072', 'Unrated', 'expert', 'Simulate cut-and-paste edits on a long string with an implicit sequence data structure.', array['Implicit treap', 'Split and merge', 'Lazy propagation']::text[], array['Balanced BST', 'Treap']::text[], 150, array['implicit-treap', 'segment-tree']::text[]),
  ('advanced-data-structures-and-range-queries', 'the-child-and-sequence', 'The Child and Sequence', 'Codeforces', '438D', 'https://codeforces.com/problemset/problem/438/D', '2300', 'expert', 'Support range modulo, point assignment, and range sum queries efficiently.', array['Segment tree beats', 'Modulo pruning', 'Range maximum']::text[], array['Segment tree', 'Amortized analysis']::text[], 130, array['segment-tree']::text[]),
  ('advanced-tree-algorithms', 'binary-tree-maximum-path-sum', 'Binary Tree Maximum Path Sum', 'LeetCode', '124', 'https://leetcode.com/problems/binary-tree-maximum-path-sum/', 'Hard', 'very_advanced', 'Find the maximum path sum between any two nodes in a binary tree.', array['Tree DP', 'Post-order traversal', 'Path combination']::text[], array['Binary trees', 'Recursion']::text[], 75, array['tree-dp', 'dynamic-programming']::text[]),
  ('advanced-tree-algorithms', 'binary-tree-cameras', 'Binary Tree Cameras', 'LeetCode', '968', 'https://leetcode.com/problems/binary-tree-cameras/', 'Hard', 'very_advanced', 'Place the minimum number of cameras so every node is monitored.', array['Tree DP', 'Greedy states', 'Post-order traversal']::text[], array['Binary trees', 'Tree DP']::text[], 85, array['tree-dp', 'dynamic-programming']::text[]),
  ('advanced-tree-algorithms', 'sum-of-distances-in-tree', 'Sum of Distances in Tree', 'LeetCode', '834', 'https://leetcode.com/problems/sum-of-distances-in-tree/', 'Hard', 'expert', 'Compute the sum of distances from every node to all other nodes using rerooting DP.', array['Rerooting DP', 'Subtree sizes', 'Two-pass DFS']::text[], array['Tree traversal', 'Dynamic programming']::text[], 100, array['tree-dp', 'rerooting', 'graph-traversal']::text[]),
  ('advanced-tree-algorithms', 'tree-of-coprimes', 'Tree of Coprimes', 'LeetCode', '1766', 'https://leetcode.com/problems/tree-of-coprimes/', 'Hard', 'very_advanced', 'For each node, find the nearest ancestor whose value is coprime with the node value.', array['DFS', 'Ancestor stacks', 'Coprimality']::text[], array['Tree traversal', 'Number theory']::text[], 95, array['tree-dp', 'graph-traversal']::text[]),
  ('advanced-tree-algorithms', 'tree-diameter', 'Tree Diameter', 'CSES', '1131', 'https://cses.fi/problemset/task/1131', 'Unrated', 'advanced', 'Find the diameter of a tree using two breadth-first traversals.', array['Tree diameter', 'BFS', 'Tree traversal']::text[], array['Tree traversal', 'BFS']::text[], 55, array['tree-dp', 'graph-traversal']::text[]),
  ('advanced-tree-algorithms', 'company-queries-ii', 'Company Queries II', 'CSES', '1688', 'https://cses.fi/problemset/task/1688', 'Unrated', 'very_advanced', 'Answer lowest-common-ancestor queries in a rooted company hierarchy.', array['Binary lifting', 'LCA', 'Depth alignment']::text[], array['Tree traversal', 'Binary lifting']::text[], 90, array['lca-and-binary-lifting', 'tree-dp']::text[]),
  ('advanced-tree-algorithms', 'fixed-length-paths-i', 'Fixed-Length Paths I', 'CSES', '2080', 'https://cses.fi/problemset/task/2080', 'Unrated', 'expert', 'Count tree paths of exactly k edges using centroid decomposition.', array['Centroid decomposition', 'Tree paths', 'Counting']::text[], array['Tree traversal', 'Divide and conquer']::text[], 150, array['centroid-decomposition', 'tree-dp']::text[]),
  ('advanced-tree-algorithms', 'we-need-more-bosses', 'We Need More Bosses', 'Codeforces', '1000E', 'https://codeforces.com/problemset/problem/1000/E', '2100', 'expert', 'Compress bridges into components and find the diameter of the resulting tree.', array['Bridge finding', 'Component compression', 'Tree diameter']::text[], array['Bridge finding', 'Tree traversal']::text[], 130, array['graph-traversal', 'tree-dp']::text[]),
  ('advanced-string-algorithms', 'shortest-palindrome', 'Shortest Palindrome', 'LeetCode', '214', 'https://leetcode.com/problems/shortest-palindrome/', 'Hard', 'expert', 'Find the shortest palindrome formed by adding characters to the front of a string.', array['KMP prefix function', 'Rolling hash', 'String reversal']::text[], array['String traversal', 'Prefix function']::text[], 90, array['kmp-and-z', 'string-dp']::text[]),
  ('advanced-string-algorithms', 'longest-duplicate-substring', 'Longest Duplicate Substring', 'LeetCode', '1044', 'https://leetcode.com/problems/longest-duplicate-substring/', 'Hard', 'expert', 'Find the longest substring that appears at least twice using binary search and hashing or suffix structures.', array['Binary search', 'Rolling hash', 'Suffix array']::text[], array['Rolling hash', 'String search']::text[], 130, array['rolling-hash', 'suffix-array']::text[]),
  ('advanced-string-algorithms', 'longest-happy-prefix', 'Longest Happy Prefix', 'LeetCode', '1392', 'https://leetcode.com/problems/longest-happy-prefix/', 'Hard', 'very_advanced', 'Find the longest proper prefix that is also a suffix of a string.', array['KMP prefix function', 'Z-function']::text[], array['String traversal', 'Prefix function']::text[], 55, array['kmp-and-z']::text[]),
  ('advanced-string-algorithms', 'string-matching', 'String Matching', 'CSES', '1753', 'https://cses.fi/problemset/task/1753', 'Unrated', 'advanced', 'Count occurrences of a pattern inside a text using a linear-time string matching algorithm.', array['KMP', 'Z-function', 'Pattern matching']::text[], array['String traversal', 'Prefix function']::text[], 60, array['kmp-and-z']::text[]),
  ('advanced-string-algorithms', 'required-substring', 'Required Substring', 'CSES', '1112', 'https://cses.fi/problemset/task/1112', 'Unrated', 'expert', 'Count strings of length n that contain a required pattern as a substring using a KMP automaton and DP.', array['KMP automaton', 'String DP', 'Counting']::text[], array['KMP', 'Dynamic programming']::text[], 140, array['kmp-and-z', 'string-dp']::text[]),
  ('advanced-string-algorithms', 'distinct-substrings', 'Distinct Substrings', 'CSES', '2105', 'https://cses.fi/problemset/task/2105', 'Unrated', 'expert', 'Count the number of distinct substrings of a string using a suffix array or suffix automaton.', array['Suffix array', 'LCP array', 'Suffix automaton']::text[], array['Suffix array', 'String hashing']::text[], 140, array['suffix-array', 'suffix-automaton']::text[]),
  ('advanced-string-algorithms', 'prefixes-and-suffixes', 'Prefixes and Suffixes', 'Codeforces', '432D', 'https://codeforces.com/problemset/problem/432/D', '2000', 'very_advanced', 'For every prefix that is also a suffix, report how many times it occurs in the string.', array['Z-function', 'Prefix function', 'Occurrence counting']::text[], array['String traversal', 'Prefix function']::text[], 95, array['kmp-and-z', 'suffix-array']::text[]),
  ('advanced-string-algorithms', 'cyclical-quest', 'Cyclical Quest', 'Codeforces', '235C', 'https://codeforces.com/problemset/problem/235/C', '2700', 'expert', 'Count occurrences of cyclic shifts of a query string in a base string using a suffix automaton.', array['Suffix automaton', 'Cyclic strings', 'Occurrence counting']::text[], array['Suffix automaton', 'String matching']::text[], 160, array['suffix-automaton']::text[]),
  ('advanced-string-algorithms', 'atcoder-abc135-f-strings-of-eternity', 'Strings of Eternity', 'AtCoder', 'abc135_f', 'https://atcoder.jp/contests/abc135/tasks/abc135_f', 'Unrated', 'expert', 'Determine whether a pattern can repeat forever inside a base string and count the maximum repetitions.', array['KMP', 'String periodicity', 'Cycle detection']::text[], array['KMP', 'Graph traversal']::text[], 140, array['kmp-and-z', 'string-dp']::text[]),
  ('computational-geometry', 'max-points-on-a-line', 'Max Points on a Line', 'LeetCode', '149', 'https://leetcode.com/problems/max-points-on-a-line/', 'Hard', 'advanced', 'Find the maximum number of points that lie on the same straight line.', array['Slope normalization', 'Hash map', 'Collinearity']::text[], array['Coordinate geometry', 'Hash map']::text[], 70, array['line-intersection', 'lattice-geometry']::text[]),
  ('computational-geometry', 'minimum-area-rectangle-ii', 'Minimum Area Rectangle II', 'LeetCode', '963', 'https://leetcode.com/problems/minimum-area-rectangle-ii/', 'Medium', 'very_advanced', 'Find the minimum-area rectangle that can be formed from four points, allowing arbitrary rotation.', array['Vector geometry', 'Diagonal midpoints', 'Pair enumeration']::text[], array['Vectors', 'Coordinate geometry']::text[], 100, array['line-intersection', 'area-computation']::text[]),
  ('computational-geometry', 'rectangle-area-ii', 'Rectangle Area II', 'LeetCode', '850', 'https://leetcode.com/problems/rectangle-area-ii/', 'Hard', 'expert', 'Compute the union area of axis-aligned rectangles using a sweep line over compressed coordinates.', array['Sweep line', 'Coordinate compression', 'Segment tree']::text[], array['Sweep line', 'Segment tree']::text[], 130, array['sweep-line', 'area-computation', 'segment-tree']::text[]),
  ('computational-geometry', 'perfect-rectangle', 'Perfect Rectangle', 'LeetCode', '391', 'https://leetcode.com/problems/perfect-rectangle/', 'Hard', 'expert', 'Determine whether axis-aligned rectangles exactly tile a rectangle without gaps or overlaps.', array['Area accounting', 'Corner counting', 'Sweep line']::text[], array['Coordinate geometry', 'Hash map']::text[], 120, array['area-computation', 'sweep-line']::text[]),
  ('computational-geometry', 'point-location-test', 'Point Location Test', 'CSES', '2189', 'https://cses.fi/problemset/task/2189', 'Unrated', 'advanced', 'Determine whether a point lies left of, right of, or on a directed line.', array['Cross product', 'Orientation', 'Integer geometry']::text[], array['Vectors', 'Coordinate geometry']::text[], 45, array['line-intersection', 'point-in-polygon']::text[]),
  ('computational-geometry', 'line-segment-intersection', 'Line Segment Intersection', 'CSES', '2190', 'https://cses.fi/problemset/task/2190', 'Unrated', 'advanced', 'Decide whether two line segments intersect, including collinear overlap cases.', array['Orientation test', 'Segment intersection', 'Cross product']::text[], array['Cross product', 'Line segments']::text[], 65, array['line-intersection']::text[]),
  ('computational-geometry', 'convex-hull', 'Convex Hull', 'CSES', '2195', 'https://cses.fi/problemset/task/2195', 'Unrated', 'expert', 'Build the convex hull of a point set using the monotone chain algorithm.', array['Monotone chain', 'Convex hull', 'Cross product']::text[], array['Sorting', 'Cross product']::text[], 100, array['convex-hull', 'area-computation']::text[]),
  ('computational-geometry', 'point-in-polygon', 'Point in Polygon', 'CSES', '2192', 'https://cses.fi/problemset/task/2192', 'Unrated', 'expert', 'Test whether a point lies inside, outside, or on the boundary of a polygon.', array['Ray casting', 'Winding number', 'Boundary handling']::text[], array['Polygon geometry', 'Cross product']::text[], 100, array['point-in-polygon']::text[])
)
insert into public.advanced_problems (
  phase_id,
  slug,
  title,
  platform,
  external_id,
  url,
  platform_difficulty,
  internal_difficulty,
  description,
  techniques,
  prerequisites,
  estimated_minutes
)
select
  phase.id,
  seed.slug,
  seed.title,
  seed.platform,
  seed.external_id,
  seed.url,
  seed.platform_difficulty,
  seed.internal_difficulty::public.advanced_difficulty,
  seed.description,
  seed.techniques,
  seed.prerequisites,
  seed.estimated_minutes
from seed
join public.advanced_phases phase on phase.slug = seed.phase_slug
on conflict (slug) do update
set phase_id = excluded.phase_id,
    title = excluded.title,
    platform = excluded.platform,
    external_id = excluded.external_id,
    url = excluded.url,
    platform_difficulty = excluded.platform_difficulty,
    internal_difficulty = excluded.internal_difficulty,
    description = excluded.description,
    techniques = excluded.techniques,
    prerequisites = excluded.prerequisites,
    estimated_minutes = excluded.estimated_minutes;

-- ---------------------------------------------------------------------------
-- Problem ↔ category mapping
-- ---------------------------------------------------------------------------

insert into public.advanced_problem_category_mapping (problem_id, category_id)
select problem.id, category.id
from (
  values
  ('critical-connections-in-a-network', 'graph-traversal'),
  ('reconstruct-itinerary', 'eulerian-and-topological'),
  ('reconstruct-itinerary', 'graph-traversal'),
  ('min-cost-to-connect-all-points', 'minimum-spanning-tree'),
  ('min-cost-to-connect-all-points', 'union-find'),
  ('network-delay-time', 'shortest-paths'),
  ('network-delay-time', 'graph-traversal'),
  ('cheapest-flights-within-k-stops', 'shortest-paths'),
  ('cheapest-flights-within-k-stops', 'dynamic-programming'),
  ('path-with-maximum-probability', 'shortest-paths'),
  ('find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance', 'shortest-paths'),
  ('find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance', 'dynamic-programming'),
  ('minimum-height-trees', 'graph-traversal'),
  ('minimum-height-trees', 'eulerian-and-topological'),
  ('accounts-merge', 'union-find'),
  ('accounts-merge', 'graph-traversal'),
  ('download-speed', 'network-flow'),
  ('police-chase', 'network-flow'),
  ('police-chase', 'min-cut'),
  ('school-dance', 'bipartite-matching'),
  ('school-dance', 'network-flow'),
  ('distinct-routes', 'network-flow'),
  ('planets-and-kingdoms', 'strongly-connected-components'),
  ('planets-and-kingdoms', 'graph-traversal'),
  ('giant-pizza', 'two-sat'),
  ('giant-pizza', 'strongly-connected-components'),
  ('necessary-roads', 'graph-traversal'),
  ('petya-and-graph', 'min-cut'),
  ('petya-and-graph', 'network-flow'),
  ('maximize-mex', 'bipartite-matching'),
  ('regular-expression-matching', 'dynamic-programming'),
  ('regular-expression-matching', 'string-dp'),
  ('burst-balloons', 'dynamic-programming'),
  ('burst-balloons', 'interval-dp'),
  ('russian-doll-envelopes', 'dynamic-programming'),
  ('russian-doll-envelopes', 'lis'),
  ('super-egg-drop', 'dynamic-programming'),
  ('remove-boxes', 'dynamic-programming'),
  ('remove-boxes', 'interval-dp'),
  ('a-simple-task', 'bitmask-dp'),
  ('a-simple-task', 'dynamic-programming'),
  ('a-simple-task', 'graph-traversal'),
  ('elevator-rides', 'bitmask-dp'),
  ('elevator-rides', 'dynamic-programming'),
  ('counting-tilings', 'dynamic-programming'),
  ('counting-tilings', 'bitmask-dp'),
  ('atcoder-dp-t-permutation', 'dynamic-programming'),
  ('count-of-smaller-numbers-after-self', 'fenwick-tree'),
  ('count-of-smaller-numbers-after-self', 'coordinate-compression'),
  ('reverse-pairs', 'fenwick-tree'),
  ('reverse-pairs', 'coordinate-compression'),
  ('count-of-range-sum', 'fenwick-tree'),
  ('count-of-range-sum', 'coordinate-compression'),
  ('the-skyline-problem', 'sweep-line'),
  ('the-skyline-problem', 'segment-tree'),
  ('falling-squares', 'segment-tree'),
  ('falling-squares', 'coordinate-compression'),
  ('range-module', 'segment-tree'),
  ('range-module', 'coordinate-compression'),
  ('cut-and-paste', 'implicit-treap'),
  ('cut-and-paste', 'segment-tree'),
  ('the-child-and-sequence', 'segment-tree'),
  ('binary-tree-maximum-path-sum', 'tree-dp'),
  ('binary-tree-maximum-path-sum', 'dynamic-programming'),
  ('binary-tree-cameras', 'tree-dp'),
  ('binary-tree-cameras', 'dynamic-programming'),
  ('sum-of-distances-in-tree', 'tree-dp'),
  ('sum-of-distances-in-tree', 'rerooting'),
  ('sum-of-distances-in-tree', 'graph-traversal'),
  ('tree-of-coprimes', 'tree-dp'),
  ('tree-of-coprimes', 'graph-traversal'),
  ('tree-diameter', 'tree-dp'),
  ('tree-diameter', 'graph-traversal'),
  ('company-queries-ii', 'lca-and-binary-lifting'),
  ('company-queries-ii', 'tree-dp'),
  ('fixed-length-paths-i', 'centroid-decomposition'),
  ('fixed-length-paths-i', 'tree-dp'),
  ('we-need-more-bosses', 'graph-traversal'),
  ('we-need-more-bosses', 'tree-dp'),
  ('shortest-palindrome', 'kmp-and-z'),
  ('shortest-palindrome', 'string-dp'),
  ('longest-duplicate-substring', 'rolling-hash'),
  ('longest-duplicate-substring', 'suffix-array'),
  ('longest-happy-prefix', 'kmp-and-z'),
  ('string-matching', 'kmp-and-z'),
  ('required-substring', 'kmp-and-z'),
  ('required-substring', 'string-dp'),
  ('distinct-substrings', 'suffix-array'),
  ('distinct-substrings', 'suffix-automaton'),
  ('prefixes-and-suffixes', 'kmp-and-z'),
  ('prefixes-and-suffixes', 'suffix-array'),
  ('cyclical-quest', 'suffix-automaton'),
  ('atcoder-abc135-f-strings-of-eternity', 'kmp-and-z'),
  ('atcoder-abc135-f-strings-of-eternity', 'string-dp'),
  ('max-points-on-a-line', 'line-intersection'),
  ('max-points-on-a-line', 'lattice-geometry'),
  ('minimum-area-rectangle-ii', 'line-intersection'),
  ('minimum-area-rectangle-ii', 'area-computation'),
  ('rectangle-area-ii', 'sweep-line'),
  ('rectangle-area-ii', 'area-computation'),
  ('rectangle-area-ii', 'segment-tree'),
  ('perfect-rectangle', 'area-computation'),
  ('perfect-rectangle', 'sweep-line'),
  ('point-location-test', 'line-intersection'),
  ('point-location-test', 'point-in-polygon'),
  ('line-segment-intersection', 'line-intersection'),
  ('convex-hull', 'convex-hull'),
  ('convex-hull', 'area-computation'),
  ('point-in-polygon', 'point-in-polygon')
) as seed(problem_slug, category_slug)
join public.advanced_problems problem on problem.slug = seed.problem_slug
join public.advanced_problem_categories category on category.slug = seed.category_slug
on conflict (problem_id, category_id) do nothing;

-- ---------------------------------------------------------------------------
-- Provider sources (one primary public source per problem)
-- ---------------------------------------------------------------------------

insert into public.advanced_problem_sources (problem_id, provider_id, external_id, url, is_primary)
select
  problem.id,
  case problem.platform
    when 'LeetCode' then 'leetcode'
    when 'CSES' then 'cses'
    when 'Codeforces' then 'codeforces'
    when 'AtCoder' then 'atcoder'
    else lower(replace(problem.platform, ' ', '-'))
  end,
  problem.external_id,
  problem.url,
  true
from public.advanced_problems problem
on conflict (problem_id, provider_id, external_id) do update
set url = excluded.url,
    is_primary = excluded.is_primary;

-- ---------------------------------------------------------------------------
-- Duplicate guard
-- ---------------------------------------------------------------------------

do $$
declare
  conflict_count integer;
  duplicate_titles integer;
begin
  select count(distinct advanced.id) into conflict_count
  from public.advanced_problems advanced
  join public.dsa_problems learning
    on (lower(advanced.platform) = lower(learning.platform)
        and advanced.external_id = learning.problem_number)
    or advanced.slug = learning.slug
    or lower(advanced.title) = lower(learning.title)
    or (advanced.url is not null
        and learning.url is not null
        and lower(advanced.url) = lower(learning.url));

  if conflict_count > 0 then
    raise exception
      'Advanced DSA seed conflicts with % existing learning-tracker problem(s).',
      conflict_count;
  end if;

  select count(*) into duplicate_titles
  from (
    select lower(title)
    from public.advanced_problems
    group by lower(title)
    having count(*) > 1
  ) duplicates;

  if duplicate_titles > 0 then
    raise exception
      'Advanced DSA seed contains % duplicate normalized title(s).',
      duplicate_titles;
  end if;
end $$;
