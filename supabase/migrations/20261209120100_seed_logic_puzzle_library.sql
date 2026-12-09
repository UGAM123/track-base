-- Logic Puzzle Tracker — curated initial puzzle library seed
--
-- Global categories, 33 curated non-overlapping logic puzzles across 8
-- categories and 4 difficulty bands, multi-category mappings, provenance
-- sources, and duplicate/referential integrity guards.
--
-- Re-running this migration updates global metadata idempotently without
-- touching user progress, attempts, revisions, or user-authored puzzles.

-- ---------------------------------------------------------------------------
-- Tracker catalog entry
-- ---------------------------------------------------------------------------

insert into public.tracker_definitions (id, name, description, category, icon)
values (
  'logic-puzzles',
  'Logic Puzzle Tracker',
  'Sharpen structured deduction, lateral thinking, and quantitative reasoning with progressive hints and reasoning logs.',
  'learning',
  'target'
)
on conflict (id) do update
set name = excluded.name,
    description = excluded.description,
    category = excluded.category,
    icon = excluded.icon,
    is_active = true;

-- ---------------------------------------------------------------------------
-- Seeded categories (8 core logical reasoning domains)
-- ---------------------------------------------------------------------------

insert into public.logic_puzzle_categories (
  user_tracker_id,
  slug,
  title,
  description,
  example_topics,
  sort_order
)
values
  (
    null,
    'classic-logic-puzzles',
    'Classic Logic Puzzles',
    'Foundational interview and recreational reasoning challenges centered on state transitions, hidden observables, and multi-step deduction.',
    array[
      'The 8 balls puzzle',
      'Counterfeit coin puzzles',
      'Bridge and torch puzzles',
      'River crossing puzzles',
      'Switches and light bulbs'
    ]::text[],
    1
  ),
  (
    null,
    'truth-and-lies',
    'Truth and Lies',
    'Deductive puzzles involving truth-tellers, liars, epistemic dialogue, and self-referential statements.',
    array[
      'Truth-teller and liar puzzles',
      'Knights and knaves',
      'Statements and contradictions',
      'Islander puzzles'
    ]::text[],
    2
  ),
  (
    null,
    'mathematical-reasoning',
    'Mathematical Reasoning',
    'Quantitative logic problems built on invariants, parity, factorization, backward induction, and numerical constraints.',
    array[
      'Number and sequence puzzles',
      'Mathematical constraints',
      'Age and relationship problems',
      'Missing number puzzles'
    ]::text[],
    3
  ),
  (
    null,
    'lateral-thinking',
    'Lateral Thinking',
    'Problems where success depends on questioning unstated assumptions, reframing constraints, or spotting an unexpected physical/logical invariant.',
    array[
      'Situational reasoning',
      'Unusual constraints',
      'Deduction from limited information'
    ]::text[],
    4
  ),
  (
    null,
    'arrangement-and-constraint-puzzles',
    'Arrangement and Constraint Puzzles',
    'Structured elimination problems requiring consistent assignments across seats, schedules, attributes, and orderings.',
    array[
      'Seating arrangements',
      'Ordering and scheduling',
      'Matching problems',
      'Grid-based logic puzzles'
    ]::text[],
    5
  ),
  (
    null,
    'weighing-and-measurement',
    'Weighing and Measurement',
    'Information-theoretic balance scale trees, container transfers, and optimal measurement under strict resource limits.',
    array[
      'Balance scale puzzles',
      'Measuring water using containers',
      'Minimum weighing problems'
    ]::text[],
    6
  ),
  (
    null,
    'probability-and-decision-making',
    'Probability and Decision Making',
    'Conditional probability, sample-space conditioning, symmetry arguments, and optimal strategies under uncertainty.',
    array[
      'Conditional probability puzzles',
      'Optimal strategy puzzles',
      'Decision-making under uncertainty'
    ]::text[],
    7
  ),
  (
    null,
    'visual-and-spatial-reasoning',
    'Visual and Spatial Reasoning',
    'Geometric unfolding, parity colorings on grids, spatial paths, and topological/combinatorial tiling arguments.',
    array[
      'Shape and pattern puzzles',
      'Grid-based puzzles',
      'Spatial arrangement problems'
    ]::text[],
    8
  )
on conflict (slug) where user_tracker_id is null do update
set title = excluded.title,
    description = excluded.description,
    example_topics = excluded.example_topics,
    sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Curated initial puzzle library (33 distinct puzzles)
-- ---------------------------------------------------------------------------

with seed (
  primary_category_slug,
  slug,
  title,
  summary,
  statement,
  difficulty,
  puzzle_type,
  provenance,
  source_platform,
  source_url,
  constraints_assumptions,
  expected_answer_format,
  canonical_answer,
  accepted_answers,
  hints,
  solution_explanation,
  estimated_minutes,
  related_puzzle_slugs,
  tags,
  workspace_type,
  visual_prompt,
  workspace_config
) as (
  values
  -- =========================================================================
  -- 1. CLASSIC LOGIC PUZZLES
  -- =========================================================================
  (
    'classic-logic-puzzles',
    'three-switches-and-one-bulb',
    'The Three Switches and One Bulb',
    'Use more than one physical observable to identify which of three outside switches controls a single bulb in one room visit.',
    E'Outside a closed, windowless room are three standard wall switches (Switch A, Switch B, and Switch C), all initially in the OFF position. Inside the room is a single incandescent desk lamp controlled by exactly one of the three switches; the other two switches are disconnected.\n\nYou may flip the switches ON and OFF in any combination and wait as long as you like while outside, then open the door and enter the room **once**. Once you open the door, you may no longer touch the switches.\n\nHow can you determine with 100% certainty which switch controls the bulb?',
    'beginner'::public.logic_puzzle_difficulty,
    'deduction',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'The room is completely light-tight when closed: no light leaks under the door.',
      'The lamp uses a standard incandescent bulb that warms up noticeably after several minutes ON.',
      'All three switches begin in the OFF position, and the bulb is initially cool and OFF.',
      'You can enter the room only once and can touch the bulb safely.'
    ]::text[],
    'Describe the switch operations before opening the door and how each observation maps to A, B, or C.',
    'Turn Switch A ON for 5-10 minutes, then turn Switch A OFF and Switch B ON, and immediately enter: ON = B, OFF & warm = A, OFF & cold = C.',
    array[
      'heat',
      'warm',
      'turn a on wait turn off turn b on'
    ]::text[],
    array[
      'A binary observation (bulb ON vs bulb OFF) only distinguishes 2 possibilities, yet there are 3 switches. What second physical property does an incandescent bulb have?',
      'An incandescent bulb generates heat while lit and stays warm briefly after being switched OFF.',
      'Create three distinguishable states inside the room at the moment you enter: lit, unlit-but-warm, and unlit-and-cold.'
    ]::text[],
    E'**Key Insight — Expanding the Observation Space:**\nIf you only look at whether the bulb is ON or OFF when you enter, you get 1 bit of information (2 outcomes), which cannot separate 3 switches. By using **temperature** (warm vs cold) alongside **light** (ON vs OFF), you create 3 distinct states:\n\n1. Turn **Switch A ON** and wait 5–10 minutes.\n2. Turn **Switch A OFF**, immediately turn **Switch B ON**, and walk into the room.\n3. Observe and touch the bulb:\n   - **Lit (ON)** → controlled by **Switch B**.\n   - **Unlit (OFF) and warm** → controlled by **Switch A**.\n   - **Unlit (OFF) and cold** → controlled by **Switch C**.',
    10,
    array['eight-balls-balance-puzzle', 'two-burning-ropes-45-minutes']::text[],
    array['interview-classic', 'information-gain', 'physical-observables']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'[Switch A]   [Switch B]   [Switch C]   ||   Closed Door   ||   ( Incandescent Bulb )',
    '{}'::jsonb
  ),
  (
    'classic-logic-puzzles',
    'wolf-goat-cabbage-river-crossing',
    'The River Crossing Puzzle (Wolf, Goat, and Cabbage)',
    'Ferry three incompatible passengers across a river in a two-seat boat without leaving predator and prey unattended.',
    E'A farmer stands on the west bank of a river with a **wolf**, a **goat**, and a **cabbage**. A small rowboat can carry only the farmer and **at most one** of the three items on each crossing.\n\nIf left together without the farmer present on the same bank:\n- The **wolf** will eat the **goat**.\n- The **goat** will eat the **cabbage**.\n(The wolf has no interest in the cabbage.)\n\nWhat is the minimum number of river crossings required to get the farmer, wolf, goat, and cabbage safely to the east bank, and what is the sequence of moves?',
    'beginner'::public.logic_puzzle_difficulty,
    'river_crossing',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Logic Folklore (Adapted)',
    null,
    array[
      'Only the farmer can row the boat.',
      'The boat holds the farmer plus at most 1 item (wolf, goat, or cabbage).',
      'Safety rules apply on a bank whenever the farmer is on the opposite bank.',
      'Items may be brought back from the east bank to the west bank if needed.'
    ]::text[],
    'Minimum number of one-way crossings (integer) plus the transport sequence.',
    '7 crossings (Take Goat -> Return alone -> Take Wolf -> Bring Goat back -> Take Cabbage -> Return alone -> Take Goat).',
    array['7', '7 crossings', 'seven', 'seven crossings']::text[],
    array[
      'Which single item participates in BOTH conflict pairs? That item must move on the very first crossing.',
      'After bringing the Goat across first and returning alone, bringing the Wolf (or Cabbage) next creates a conflict on the far bank unless you bring something back.',
      'You are allowed to carry the Goat BACK to the starting bank on crossing 4 so the Wolf and Cabbage can wait together safely.'
    ]::text[],
    E'**Minimum Crossings: 7**\n\n1. **Identify the bottleneck:** The **goat** is involved in both conflicts (wolf–goat and goat–cabbage), whereas the **wolf and cabbage** are safe together. Therefore, the first move must isolate the wolf and cabbage.\n2. **Step-by-step sequence (West → East):**\n   - **Crossing 1 (W → E):** Farmer takes **Goat** across. *(West: Wolf, Cabbage | East: Farmer, Goat)*\n   - **Crossing 2 (E → W):** Farmer returns **alone**.\n   - **Crossing 3 (W → E):** Farmer takes **Wolf** across. *(East now has Wolf + Goat, so Goat cannot stay!)*\n   - **Crossing 4 (E → W):** Farmer brings **Goat** back to West. *(East: Wolf | West: Farmer, Goat, Cabbage)*\n   - **Crossing 5 (W → E):** Farmer takes **Cabbage** across. *(East: Farmer, Wolf, Cabbage — safe together!)*\n   - **Crossing 6 (E → W):** Farmer returns **alone**.\n   - **Crossing 7 (W → E):** Farmer takes **Goat** across.\n\n*(Swapping Wolf and Cabbage in crossings 3 and 5 yields the symmetric 7-crossing solution.)*',
    10,
    array['bridge-and-torch-puzzle', 'water-jug-three-five-four-liters']::text[],
    array['state-space', 'river-crossing', 'backtracking', 'folklore']::text[],
    'crossing_tracker'::public.logic_puzzle_workspace_type,
    E'West Bank: [Farmer, Wolf, Goat, Cabbage]  ~~~ Boat (max 2) ~~~  East Bank: [ ]',
    '{"entities": ["Farmer", "Wolf", "Goat", "Cabbage"], "capacityNote": "Boat holds Farmer + at most 1 item"}'::jsonb
  ),
  (
    'classic-logic-puzzles',
    'bridge-and-torch-puzzle',
    'The Bridge and Torch Puzzle',
    'Minimize total crossing time for four hikers with speeds 1, 2, 5, and 10 minutes sharing a single torch at night.',
    E'Four hikers arrive at a narrow suspension bridge at night. They have **one torch**, and the bridge is too dangerous to cross without it. At most **two hikers** can cross the bridge at the same time, and whenever two cross together they must walk at the **slower hiker''s pace**.\n\nIndividual crossing times are:\n- Hiker A: **1 minute**\n- Hiker B: **2 minutes**\n- Hiker C: **5 minutes**\n- Hiker D: **10 minutes**\n\nBecause they only have one torch, someone must carry the torch back across whenever hikers remain on the starting side.\n\nWhat is the **minimum total time** (in minutes) required for all four hikers to reach the far side?',
    'intermediate'::public.logic_puzzle_difficulty,
    'optimization',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'At most 2 hikers on the bridge at once; the torch must accompany every crossing.',
      'A pair crosses in max(time_1, time_2) minutes.',
      'No tricks such as throwing the torch, shining it from afar, or meeting halfway.'
    ]::text[],
    'Minimum total minutes (integer) and the 5-crossing schedule.',
    '17 minutes (1 & 2 cross [2m], 1 returns [1m], 5 & 10 cross [10m], 2 returns [2m], 1 & 2 cross [2m]).',
    array['17', '17 minutes', '17 min', '17m']::text[],
    array[
      'The naive greedy approach uses the 1-minute hiker to escort everyone (2 + 1 + 5 + 1 + 10 = 19 minutes). Can you beat 19 minutes?',
      'In the 19-minute plan, the 5-minute and 10-minute hikers cross separately, costing 5 + 10 = 15 minutes. What if they cross TOGETHER so the 5-minute penalty is absorbed inside the 10-minute crossing?',
      'To avoid forcing either the 5-minute or 10-minute hiker to carry the torch back, make sure one fast hiker is ALREADY waiting on the far side before 5 and 10 cross together!'
    ]::text[],
    E'**Minimum Time: 17 minutes**\n\n**Why greedy fails (19 min):** Using Hiker A (1 min) as a shuttle for everyone forces C (5 min) and D (10 min) to cross on separate trips, paying `5 + 10 = 15` minutes for the two slow hikers.\n\n**Optimal Strategy — Pair the Two Slowest Together:**\nTo let C (5) and D (10) cross together in **10 minutes** without either of them having to return with the torch, station Hiker B (2) on the far bank beforehand:\n\n1. **A (1) + B (2) cross →** `2 min` *(Elapsed: 2)*\n2. **A (1) returns ←** `1 min` *(Elapsed: 3; B waits on far bank)*\n3. **C (5) + D (10) cross →** `10 min` *(Elapsed: 13)*\n4. **B (2) returns ←** `2 min` *(Elapsed: 15)*\n5. **A (1) + B (2) cross →** `2 min` *(Elapsed: 17)*\n\nTotal = `2 + 1 + 10 + 2 + 2 = 17 minutes`. Every 5-step schedule requires 3 forward pairs and 2 solo returns (at least `1 + 1 = 2` return minutes if A returns twice, which forces 5 and 10 apart for `>= 19`, or `1 + 2 = 3` return minutes with forward trips `2 + 10 + 2 = 14`, proving `17` is strictly optimal).',
    15,
    array['wolf-goat-cabbage-river-crossing', 'twenty-five-horses-five-lanes']::text[],
    array['optimization', 'interview-classic', 'bottleneck-pairing']::text[],
    'crossing_tracker'::public.logic_puzzle_workspace_type,
    E'Start Bank: [1m, 2m, 5m, 10m, Torch]  ==== Bridge (max 2) ====  Far Bank: [ ]',
    '{"entities": ["Hiker A (1m)", "Hiker B (2m)", "Hiker C (5m)", "Hiker D (10m)", "Torch"], "capacityNote": "At most 2 hikers + Torch per crossing"}'::jsonb
  ),
  (
    'classic-logic-puzzles',
    'two-burning-ropes-45-minutes',
    'Two Non-Uniform Burning Ropes (45 Minutes)',
    'Measure an exact 45-minute interval using two ropes that each burn in 60 minutes at unpredictable local speeds.',
    E'You are given **two ropes** and a lighter. Each rope takes **exactly 60 minutes** to burn from one end to the other. However, the ropes are **non-uniform**: half of a rope might burn in 5 minutes and the remaining half in 55 minutes, and the two ropes do not share the same density profile.\n\nHow can you measure a duration of **exactly 45 minutes**?',
    'intermediate'::public.logic_puzzle_difficulty,
    'optimization',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'Cutting or folding a rope in half does NOT divide its burn time in half because burn density is non-uniform.',
      'You can light either or both ends of a rope at any moment.',
      'Lighting an instantaneous flame takes negligible time.'
    ]::text[],
    'State which rope ends you light at t = 0 and what action you take when the first rope finishes burning.',
    'At t = 0 light BOTH ends of Rope 1 and ONE end of Rope 2. When Rope 1 burns out (t = 30 min), light the OTHER end of Rope 2; Rope 2 finishes at t = 45 min.',
    array[
      'both ends of rope 1 and one end of rope 2',
      'light both ends'
    ]::text[],
    array[
      'Because density varies along the length, spatial midpoints are useless. What happens to the total burn time of a 60-minute rope if you light BOTH ends simultaneously?',
      'Two flames burning toward each other from opposite ends meet when together they have consumed 100% of the rope—which ALWAYS takes 30 minutes regardless of density variations!',
      'At t = 30 minutes, if another rope has already been burning from ONE end since t = 0, how many minutes of burn fuel remain in that second rope?'
    ]::text[],
    E'**Key Invariant — Dual-Flame Burn Rate:**\nRegardless of local density, if two flames burn a 60-minute rope from both ends simultaneously, the combined rate of fuel consumption is doubled at every instant until the flames meet. Thus, **lighting both ends always measures half the remaining burn time**.\n\n**Procedure:**\n1. **At `t = 0`:** Light **both ends of Rope 1** AND **one end of Rope 2**.\n2. **At `t = 30 min`:** Rope 1 completely burns out. At this exact instant, Rope 2 has burned 30 minutes'' worth of fuel, so **30 minutes of burn time remain** in Rope 2.\n3. **Immediately at `t = 30 min`:** Light the **other end of Rope 2**. Now burning from both ends, its remaining 30 minutes of fuel is consumed in `30 / 2 = 15` minutes.\n4. **At `t = 45 min`:** Rope 2 burns out completely (`30 + 15 = 45` minutes).',
    15,
    array['three-switches-and-one-bulb', 'water-jug-three-five-four-liters']::text[],
    array['invariants', 'interview-classic', 'time-measurement']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Rope 1 (60m total, non-uniform): ~~~~~~~~~~~~~~~~~~~~\nRope 2 (60m total, non-uniform): ~~~~~~~~~~~~~~~~~~~~',
    '{}'::jsonb
  ),
  (
    'classic-logic-puzzles',
    'hat-color-deduction-line',
    'The Hat-Color Deduction Puzzle (10 Prisoners in a Line)',
    'Design an agreed pre-game strategy so 9 out of 10 prisoners in a single-file line guarantee guessing their own black or white hat.',
    E'Ten prisoners are arranged in a single-file line, all facing forward toward a wall. Prisoner 10 stands at the back and can see the hats of Prisoners 9, 8, …, 1 in front of them. Prisoner 9 sees Prisoners 8, …, 1, and so on down to Prisoner 1 at the front, who sees **nobody**.\n\nA warden places either a **Black** or **White** hat on each prisoner''s head arbitrarily (not necessarily 5 of each—any of the `2^10` assignments is possible). Starting from **Prisoner 10 at the back** and proceeding forward one by one to Prisoner 1, each prisoner must say aloud **only a single word**: `"Black"` or `"White"` (no coughs, pauses, or pitch codes). Everyone hears every spoken guess. Anyone who guesses their own hat color survives.\n\nBefore the hats are placed, the prisoners may agree on a deterministic strategy. What is the **maximum number of prisoners they can guarantee to save** in the worst case, and what is the strategy?',
    'advanced'::public.logic_puzzle_difficulty,
    'deduction',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'Hat colors are arbitrary: all 10 could be Black, all White, or any combination.',
      'Each prisoner speaks exactly once, in order from Prisoner 10 (back) to Prisoner 1 (front).',
      'Only the literal word "Black" or "White" carries information—no timing or tone side-channels.',
      'Prisoner 10 sees 9 hats; Prisoner k sees k - 1 hats; Prisoner 1 sees 0 hats.'
    ]::text[],
    'Guaranteed number of survivors out of 10, plus the rule Prisoner 10 and Prisoners 9..1 use.',
    '9 prisoners guaranteed (Prisoner 10 announces parity of Black hats among Prisoners 1..9; each subsequent prisoner deduces their own hat from the running parity).',
    array['9', '9 prisoners', '9 out of 10', 'nine']::text[],
    array[
      'Prisoner 10 has zero information about their own hat, so in the worst case Prisoner 10 cannot guarantee surviving. Can Prisoner 10''s single bit ("Black" vs "White") save ALL 9 people ahead?',
      'Think about XOR / parity (even vs odd count of Black hats among Prisoners 1 through 9).',
      'If Prisoner 10 says "Black" when seeing an ODD number of Black hats ahead (and "White" for EVEN), compare what Prisoner 9 hears with the 8 hats Prisoner 9 can directly see!'
    ]::text[],
    E'**Guaranteed Survivors: 9 out of 10** (with Prisoner 10 having a 50% chance if hats are random).\n\n**The Parity (XOR) Protocol:**\n1. **Pre-agreed convention:** `"Black"` = **ODD** number of Black hats; `"White"` = **EVEN** number of Black hats.\n2. **Prisoner 10 (at the back):** Counts the Black hats among Prisoners `1..9`. If that count is odd, Prisoner 10 says `"Black"`; if even, `"White"`.\n3. **Prisoner 9:** Knows the true parity of Black hats in `{1..9}` from Prisoner 10''s announcement, and directly counts the Black hats in `{1..8}`.\n   - If the parity of `{1..8}` **differs** from `{1..9}`, Prisoner 9''s own hat **must be Black**.\n   - If the parities **match**, Prisoner 9''s own hat **must be White**.\n   Prisoner 9 speaks their true hat color!\n4. **Induction down to Prisoner 1:** Every subsequent prisoner `k` knows the exact parity of `{1..9}`, subtracts the known Black hats already announced by Prisoners `9..k+1`, and compares with the visible Black hats in `{1..k-1}` to deduce their own hat with **100% certainty**.',
    25,
    array['hundred-prisoners-cycle-strategy', 'three-islanders-knights-and-knaves']::text[],
    array['parity', 'xor-invariant', 'interview-classic', 'protocol-design']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Back -> [P10] -> [P9] -> [P8] -> ... -> [P2] -> [P1] -> Wall',
    '{}'::jsonb
  ),

  -- =========================================================================
  -- 2. TRUTH AND LIES
  -- =========================================================================
  (
    'truth-and-lies',
    'two-guards-and-two-doors',
    'The Two Guards and Two Doors Puzzle',
    'Craft a single yes/no question that composes both guards'' truth behaviors so the liars'' negation cancels out.',
    E'You stand in a corridor facing **two identical doors**: one leads to **Freedom** and the other leads to a **Trap**. Standing beside the doors are **two guards**:\n- One guard **always tells the truth**.\n- The other guard **always lies**.\n\nBoth guards know which door leads to Freedom and they know each other''s nature, but **you do not know which guard is the truth-teller or which door is safe**.\n\nYou are allowed to ask **one single Yes/No question** to **one guard** of your choice. What question should you ask, and how do you choose the door based on the answer?',
    'beginner'::public.logic_puzzle_difficulty,
    'truth_table',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Logic Folklore (Adapted)',
    null,
    array[
      'Only one Yes/No question to a single guard is permitted.',
      'The truth-teller always answers truthfully; the liar always inverts the true Yes/No answer.',
      'Both guards have complete knowledge of the doors and of each other.'
    ]::text[],
    'State the single Yes/No question and the rule mapping the answer to the safe door.',
    'Ask either guard: "If I asked the OTHER guard whether Left Door leads to Freedom, would they say Yes?" — if Yes, pick Right Door; if No, pick Left Door (or ask which door the other guard says leads to Freedom and pick the opposite).',
    array[
      'other guard',
      'opposite door'
    ]::text[],
    array[
      'Asking about a door directly fails because you don''t know whether the answer was inverted (1 negation) or preserved (0 negations).',
      'What happens if a question passes through BOTH guards—one truth-teller (identity) and one liar (negation)—regardless of the order?',
      'Compose the two guards: ask Guard 1 what Guard 2 would say! Because `Truth(Lie(X)) = Lie(Truth(X)) = NOT X`, the combined answer is guaranteed to be a lie!'
    ]::text[],
    E'**Key Insight — Composing Truth and Negation:**\nLet `T(x) = x` be the truth-teller and `L(x) = ¬x` be the liar. Function composition commutes:\n`T(L(x)) = ¬x` and `L(T(x)) = ¬x`.\nSo routing a question about one guard *through* the other guard **always produces the inverted answer**, no matter which guard you address!\n\n**Question (pointing to Door 1):**\n> *"If I asked the other guard whether Door 1 leads to Freedom, would they answer Yes?"*\n\n**Verification via Truth Table:**\n- **Case 1 — Door 1 IS Freedom:**\n  - If you ask the **Truth-teller**: the Liar would say `"No"`, so the Truth-teller truthfully reports `"No"`.\n  - If you ask the **Liar**: the Truth-teller would say `"Yes"`, so the Liar lies and reports `"No"`.\n- **Case 2 — Door 1 is the Trap:**\n  - Both guards report `"Yes"`.\n\n**Decision Rule:** If the answer is **"No"**, choose **Door 1**; if **"Yes"**, choose **Door 2**.',
    10,
    array['three-islanders-knights-and-knaves', 'three-gods-ja-da-oracle']::text[],
    array['truth-tellers-and-liars', 'function-composition', 'interview-classic']::text[],
    'truth_table'::public.logic_puzzle_workspace_type,
    E'[Door 1: ?]   [Door 2: ?]\nGuard X (Truth or Liar?)   Guard Y (Liar or Truth?)',
    '{"variables": ["Door1_Is_Freedom", "Asked_Truth_Teller"], "columns": ["Other_Guard_Says", "Spoken_Answer"]}'::jsonb
  ),
  (
    'truth-and-lies',
    'three-islanders-knights-and-knaves',
    'Three Islanders at the Crossroads (Knights and Knaves)',
    'Eliminate impossible truth assignments from two short self-referential statements made by three islanders.',
    E'On an island inhabited solely by **Knights** (who always make true statements) and **Knaves** (who always make false statements), you meet three residents: **A**, **B**, and **C**.\n\n- **A** says: *"All three of us are Knaves."*\n- **B** says: *"Exactly one of us is a Knight."*\n- **C** says nothing.\n\nDetermine whether each of **A**, **B**, and **C** is a Knight or a Knave.',
    'intermediate'::public.logic_puzzle_difficulty,
    'truth_table',
    'independently_authored'::public.logic_puzzle_provenance,
    'TrackBase Original (Smullyan Tradition)',
    null,
    array[
      'Every resident is strictly either a Knight (all statements true) or a Knave (all statements false).',
      'All three statements refer to the group {A, B, C}.'
    ]::text[],
    'Identity of A, B, and C in order (e.g., A = ..., B = ..., C = ...).',
    'A = Knave, B = Knight, C = Knave',
    array[
      'a=knave, b=knight, c=knave',
      'knave, knight, knave',
      'a is a knave, b is a knight, c is a knave'
    ]::text[],
    array[
      'Test A first: could a Knight ever truthfully say "All three of us are Knaves"?',
      'Since A must be a Knave, A''s statement ("All three of us are Knaves") is FALSE—meaning AT LEAST ONE of B or C is a Knight.',
      'Now test whether B is a Knight or a Knave. If B were a Knave, then C would have to be the lone Knight—check what that would make B''s statement ("Exactly one of us is a Knight")!'
    ]::text[],
    E'**Solution: A is a Knave, B is a Knight, C is a Knave.**\n\n1. **Analyze A:**\n   - Suppose A were a Knight. Then *"All three of us are Knaves"* would have to be true, contradicting A being a Knight.\n   - Therefore, **A is a Knave**, AND A''s claim is false — so **at least one of {A, B, C} is a Knight** (specifically, B or C, or both).\n\n2. **Analyze B:**\n   - **Suppose B were a Knave:** Since A and B are both Knaves, and at least one islander is a Knight, **C would have to be a Knight**. That would mean *exactly one* of the three ({C}) is a Knight — making B''s statement (*"Exactly one of us is a Knight"*) **TRUE**! A Knave cannot speak a truth. Contradiction!\n   - Therefore, **B must be a Knight**.\n\n3. **Analyze C:**\n   - Because B is a Knight, B''s statement (*"Exactly one of us is a Knight"*) is **TRUE**.\n   - Since B is already that one Knight, **C must be a Knave**.',
    15,
    array['two-guards-and-two-doors', 'cheryls-birthday-logic-puzzle']::text[],
    array['knights-and-knaves', 'contradiction', 'propositional-logic']::text[],
    'truth_table'::public.logic_puzzle_workspace_type,
    E'A: "All three of us are Knaves."\nB: "Exactly one of us is a Knight."\nC: (silent)',
    '{"variables": ["A", "B", "C"], "columns": ["A_Statement_Valid", "B_Statement_Valid"]}'::jsonb
  ),
  (
    'truth-and-lies',
    'cheryls-birthday-logic-puzzle',
    'The Birthday Logic Puzzle (Cheryl''s Birthday)',
    'Deduce a hidden date from ten candidates purely by tracking common knowledge and nested epistemic eliminations.',
    E'Albert and Bernard just became friends with Cheryl, and they want to know when her birthday is. Cheryl gives them a list of **10 possible dates**:\n\n- **May:** May 15, May 16, May 19\n- **June:** June 17, June 18\n- **July:** July 14, July 16\n- **August:** August 14, August 15, August 17\n\nCheryl then tells **Albert** only the **month** and tells **Bernard** only the **day** separately.\n\n- **Albert** says: *"I don''t know when Cheryl''s birthday is, but I know that Bernard does not know either."*\n- **Bernard** says: *"At first I didn''t know when Cheryl''s birthday is, but I know now."*\n- **Albert** says: *"Then I also know when Cheryl''s birthday is."*\n\nAssuming Albert and Bernard are perfect, truthful logicians, when is **Cheryl''s birthday**?',
    'advanced'::public.logic_puzzle_difficulty,
    'deduction',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Mathematical Olympiad Classic (Adapted)',
    null,
    array[
      'The true birthday is one of the 10 listed dates, which is common knowledge.',
      'Albert knows only the true month; Bernard knows only the true day.',
      'Both speakers are truthful and deduce every logical consequence of each statement.'
    ]::text[],
    'Month and day (e.g., Month DD).',
    'July 16',
    array['july 16', '16 july', 'jul 16']::text[],
    array[
      'Look for days that appear ONLY ONCE across all 10 dates (18 and 19). If Bernard had been told 18 or 19, Bernard would know immediately!',
      'For Albert to be CERTAIN that Bernard does NOT know immediately, Albert''s month cannot contain ANY unique day (18 or 19). Which two months does that eliminate?',
      'Among the remaining dates in July and August (July 14, July 16, Aug 14, Aug 15, Aug 17), Bernard now knows the date—so Bernard''s day cannot appear in both July and August! Finally, Albert also knows, so Albert''s month must have only ONE surviving date!'
    ]::text[],
    E'**Answer: July 16**\n\n**Step 1 — Albert''s first statement:**\n- Days `18` (June 18) and `19` (May 19) appear **only once** in the list. Had Bernard received `18` or `19`, Bernard would immediately know the birthday.\n- Albert only knows the **month**, yet he is *certain* Bernard does not know. Therefore, Albert''s month **cannot contain 18 or 19**.\n- This eliminates **May** (contains May 19) and **June** (contains June 18).\n- Surviving dates: **July 14, July 16** and **August 14, August 15, August 17**.\n\n**Step 2 — Bernard''s statement:**\n- Knowing the month is July or August, Bernard now knows the exact date.\n- If Bernard''s day were **14**, he still wouldn''t know between July 14 and August 14.\n- Thus day `14` is eliminated! Surviving dates: **July 16**, **August 15**, **August 17**.\n\n**Step 3 — Albert''s final statement:**\n- Albert now ALSO knows the exact date from his month alone.\n- If the month were **August**, Albert would still face two possibilities (August 15 and August 17).\n- Therefore, the month must be **July**, leaving **July 16** as the unique solution.',
    20,
    array['census-taker-three-children-ages', 'three-islanders-knights-and-knaves']::text[],
    array['epistemic-logic', 'common-knowledge', 'elimination']::text[],
    'deduction_grid'::public.logic_puzzle_workspace_type,
    E'May:    15   16        19\nJune:             17   18\nJuly:   14   16\nAugust: 14   15   17',
    '{"rows": ["May", "June", "July", "August"], "columns": ["14", "15", "16", "17", "18", "19"]}'::jsonb
  ),
  (
    'truth-and-lies',
    'three-gods-ja-da-oracle',
    'The Three Oracles of Ja and Da (Hardest Logic Puzzle Ever)',
    'Identify True, False, and Random in three yes/no questions when you do not even know which alien word means Yes or No.',
    E'Three oracles **A**, **B**, and **C** are called, in some unknown order, **True**, **False**, and **Random**:\n- **True** always speaks truly.\n- **False** always speaks falsely.\n- **Random** answers completely at random (as if flipping a fair coin in their head before answering).\n\nYour task is to determine the exact identities of **A**, **B**, and **C** by asking **three Yes/No questions**; each question must be put to **exactly one** oracle. The oracles understand English, but they reply only in their own language using the words **`ja`** and **`da`** — and **you do not know which word means Yes and which means No**.\n\nDescribe a 3-question strategy that guarantees identifying all three oracles.',
    'expert'::public.logic_puzzle_difficulty,
    'truth_table',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Boolos / Smullyan Logic Classic (Adapted)',
    null,
    array[
      'Each of the 3 questions is addressed to a single oracle and answered with either "ja" or "da".',
      'One of {"ja", "da"} means Yes and the other means No consistently across all oracles.',
      'Random acts like either True or False randomly on each question; asking Random yields zero reliable information.',
      'If a question has no determinate truth value, restrict questions to well-defined counterfactuals about the oracle''s current disposition.'
    ]::text[],
    'Explain (1) the embedded biconditional wrapper that bypasses unknown ja/da + True/False inversion, (2) how Question 1 guarantees finding a non-Random oracle, and (3) how Questions 2 and 3 finish the identification.',
    'Use "If I asked you Q, would you say ja?" to force both True and False to say ja iff Q is true; Q1 asks A whether B is Random to guarantee picking a non-Random oracle for Q2 (identify it as True/False), then Q3 asks that known oracle which of the remaining two is Random.',
    array[
      'if i asked you',
      'would you say ja'
    ]::text[],
    array[
      'First solve the sub-problem: Suppose an oracle is definitely NOT Random (so they are either True or False), and you don''t know whether "ja" means Yes or No. Test the self-referential wrapper: "If I asked you [P], would you say ja?" across all 4 combinations of (True/False) × (ja=Yes / ja=No)!',
      'Remarkably, under "If I asked you P, would you say ja?", BOTH True and False ALWAYS reply "ja" when P is true and "da" when P is false—even without knowing what ja means! Now, how do you use Question 1 on Oracle A so that REGARDLESS of whether A IS Random, you can pick one of {B, C} guaranteed NOT to be Random?',
      'Ask A (using the wrapper): "Is B Random?" If A says "ja", either A is non-Random (so B really IS Random -> C is NOT Random!) or A IS Random (so C is ALSO NOT Random!). Either way, C is guaranteed NOT Random! Symmetrically, if A says "da", B is guaranteed NOT Random!'
    ]::text[],
    E'**Complete 3-Question Strategy (George Boolos / Raymond Smullyan):**\n\n**1. The Biconditional Lemma (`Wrap(P)`):**\nFor any proposition `P`, ask: *"If I asked you `P` in your current state of mind, would you say `ja`?"*\nCheck all 4 cases for a non-Random oracle when `P` is **TRUE**:\n- **True** + (`ja` = Yes): Would say `ja`, so truthfully answers **`ja`**.\n- **True** + (`ja` = No): Would say `da` (not `ja`), so truthfully answers "No" = **`ja`**!\n- **False** + (`ja` = Yes): Would lie and say `da` (not `ja`), so lies about that and says "Yes" = **`ja`**!\n- **False** + (`ja` = No): Would lie and say `ja`, so lies about that and says "No" = **`ja`**!\nBy symmetry, when `P` is **FALSE**, both True and False always reply **`da`**. We never need to learn whether `ja` means Yes or No!\n\n**2. Question 1 (to A): `Wrap("B is Random")`**\n- **If A replies `ja`:**\n  - If A is *not* Random, `P` is true → **B is Random**, so **C is NOT Random**.\n  - If A *is* Random, then **C cannot be Random** either!\n  - In *both* cases, **C is guaranteed NOT Random**.\n- **If A replies `da`:**\n  - If A is *not* Random, `P` is false → **B is NOT Random**.\n  - If A *is* Random, then **B is NOT Random**.\n  - In *both* cases, **B is guaranteed NOT Random**.\nLet `X` denote whichever of `{B, C}` is now guaranteed non-Random, and `Y` denote the other.\n\n**3. Question 2 (to `X`): `Wrap("You are True")`**\n- Because `X` is non-Random, `X` replies `ja` iff `X = True`, and `da` iff `X = False`. Now `X`''s exact identity is known!\n\n**4. Question 3 (to `X`): `Wrap("A is Random")`**\n- `X` replies `ja` iff `A = Random` (and `da` iff `Y = Random`). All three identities `{A, X, Y}` are now 100% determined!',
    40,
    array['two-guards-and-two-doors', 'twelve-coins-three-weighings']::text[],
    array['truth-tellers-and-liars', 'biconditional-lemma', 'expert-deduction']::text[],
    'truth_table'::public.logic_puzzle_workspace_type,
    E'Oracles: [A]  [B]  [C]  = permutation of {True, False, Random}\nVocabulary: {ja, da} = permutation of {Yes, No}',
    '{"variables": ["Oracle_Is_True", "Ja_Means_Yes", "P_Is_True"], "columns": ["Direct_Reply_To_P", "Wrapped_Reply"]}'::jsonb
  ),

  -- =========================================================================
  -- 3. MATHEMATICAL REASONING
  -- =========================================================================
  (
    'mathematical-reasoning',
    'missing-dollar-hotel-paradox',
    'The Missing Dollar Accounting Paradox',
    'Pinpoint the dimensional/sign error in a famous $30 hotel refund riddle and write the true conservation equation.',
    E'Three travelers check into a hotel room that costs **\$30**, so each traveler pays **\$10** (`3 × \$10 = \$30`). Later, the manager realizes the room was on a **\$25** promotion and hands the bellhop **\$5** in \$1 bills to refund.\n\nOn the way up, the bellhop decides \$5 is awkward to split three ways, pockets **\$2**, and returns **\$1** to each traveler.\n\nNow:\n- Each traveler paid `\$10 - \$1 = \$9`, which totals **`3 × \$9 = \$27`**.\n- The bellhop kept **`\$2`**.\n- `\$27 + \$2 = \$29`.\n\nWhere did the missing **\$1** from the original \$30 go?',
    'beginner'::public.logic_puzzle_difficulty,
    'mathematical_constraint',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Logic Folklore (Adapted)',
    null,
    array[
      'No money was destroyed or miscounted physically.',
      'Distinguish carefully between cash outflows (paid by guests) and cash inflows (held by hotel, bellhop, and guests).'
    ]::text[],
    'Explain why adding $27 + $2 is invalid and state the balanced equation totaling $27 (and $30).',
    'There is no missing dollar: the bellhop''s $2 is ALREADY inside the guests'' net $27 outlay ($25 hotel + $2 bellhop = $27 paid; plus $3 returned to guests = $30). Adding $2 to $27 double-counts the tip instead of subtracting it.',
    array[
      '25 + 2 = 27',
      'subtract 2',
      'double count',
      'already included in 27'
    ]::text[],
    array[
      'Track where every physical dollar bill currently sits: how much does the hotel hold, how much does the bellhop hold, and how much do the guests hold?',
      'Hotel holds $25, bellhop holds $2, guests hold $3 ($25 + $2 + $3 = $30). Now look at what the "$27" represents.',
      '$27 is the guests'' NET outflow, whereas $2 is one of the recipients'' INFLOW. You cannot add an outflow ($27) to a portion of that same inflow ($2)!'
    ]::text[],
    E'**No Dollar Is Missing — Sign Error in Accounting:**\n\nTrack cash **outflows** versus **inflows**:\n- **Full \$30 balance:** `\$25 (Hotel) + \$2 (Bellhop) + \$3 (Refunded to Guests) = \$30`.\n- **Net outlay balance:** The guests spent a net total of `3 × \$9 = \$27`. Where did those \$27 go?\n  `\$27 (Paid by Guests) = \$25 (Kept by Hotel) + \$2 (Kept by Bellhop)`.\n\nThe riddle''s trick is **adding** `+\$2` (an inflow already inside the \$27) to `\$27` instead of **subtracting** `\$27 - \$2 = \$25` (what reached the hotel) or **adding** `+\$3` (the cash returned to the guests'' pockets: `\$27 + \$3 = \$30`).',
    10,
    array['hundred-lockers-toggle-puzzle', 'two-coins-thirty-cents']::text[],
    array['invariants', 'accounting-paradox', 'critical-thinking']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Initial $30  --->  Hotel: $25  |  Bellhop: $2  |  Refunded to 3 Guests: $3',
    '{}'::jsonb
  ),
  (
    'mathematical-reasoning',
    'hundred-lockers-toggle-puzzle',
    'The 100 Lockers Divisor Toggle Puzzle',
    'Determine which lockers remain open after 100 passes of divisor-based toggling.',
    E'A school hallway has **100 numbered lockers** (`1` through `100`), all initially **closed**.\n\n- **Student 1** walks down the hall and **opens every locker**.\n- **Student 2** toggles every **2nd** locker (`2, 4, 6, …, 100`), closing it if open and opening it if closed.\n- **Student 3** toggles every **3rd** locker (`3, 6, 9, …, 99`).\n- In general, **Student `k`** toggles every `k`-th locker (`k, 2k, 3k, … <= 100`), all the way through **Student 100**.\n\nAfter all 100 students finish, **how many lockers are open**, and **which locker numbers** are they?',
    'intermediate'::public.logic_puzzle_difficulty,
    'number_sequence',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Mathematical Puzzle (Adapted)',
    null,
    array[
      'All 100 lockers begin closed before Student 1 starts.',
      'Toggling switches closed -> open or open -> closed.'
    ]::text[],
    'Count of open lockers and the mathematical property / list of open locker numbers.',
    '10 lockers remain open: the perfect squares (1, 4, 9, 16, 25, 36, 49, 64, 81, 100).',
    array[
      '10',
      '10 lockers',
      'perfect squares',
      '1, 4, 9, 16, 25, 36, 49, 64, 81, 100'
    ]::text[],
    array[
      'Try simulating lockers 1 through 10 first: which students touch Locker 6, and which students touch Locker 9?',
      'Student k toggles Locker n if and only if k is a DIVISOR of n. Since every locker starts closed, when does a locker end up open?',
      'A locker ends open iff it has an ODD number of positive divisors! Pair up each divisor d with n/d: for what integers n does d equal n/d (leaving an unpaired divisor)?'
    ]::text[],
    E'**Answer: 10 lockers — specifically the perfect squares `1, 4, 9, 16, 25, 36, 49, 64, 81, 100`.**\n\n**Proof by Divisor Pairing:**\n1. Locker `n` is toggled by Student `k` if and only if `k` divides `n`.\n2. Starting from **closed**, Locker `n` ends **open** if and only if `n` is toggled an **odd** number of times — i.e., `n` has an **odd number of positive divisors**.\n3. Positive divisors of `n` naturally pair up as `(d, n / d)`.\n   - Whenever `d != n / d`, the pair contributes **2** (an even number) to the divisor count.\n   - The total divisor count can be **odd** if and only if there exists a divisor equal to its own partner: `d = n / d`, i.e., **`n = d^2`** (a perfect square)!\n4. Among `1..100`, there are `10` perfect squares (`1^2` through `10^2`).',
    15,
    array['census-taker-three-children-ages', 'four-weights-forty-kilograms-bachet']::text[],
    array['number-theory', 'divisors', 'parity', 'perfect-squares']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Lockers: [1] [2] [3] [4] [5] [6] [7] [8] [9] ... [100]',
    '{}'::jsonb
  ),
  (
    'mathematical-reasoning',
    'census-taker-three-children-ages',
    'The Census Taker and the Three Children''s Ages',
    'Combine integer factorizations, a non-unique sum clue, and a subtle uniqueness phrasing to deduce three ages.',
    E'A census taker knocks on a mathematician''s door and asks for the integer ages of their **three children**.\n\n1. The parent says: *"The **product** of their three ages is **36**."*\n2. The census taker thinks and replies: *"That''s not enough information."*\n3. The parent says: *"The **sum** of their three ages equals the **number of the house next door**."*\n4. The census taker walks outside, looks at the house number next door, returns, and says: *"I still don''t have enough information!"*\n5. The parent smiles and adds: *"My **oldest** child plays the piano."*\n6. Immediately the census taker says: *"Thank you — now I know all three ages!"*\n\nWhat are the ages of the three children?',
    'intermediate'::public.logic_puzzle_difficulty,
    'mathematical_constraint',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Mathematical Puzzle (Adapted)',
    null,
    array[
      'Ages are positive integers (1 or greater).',
      'The census taker CAN see the actual house number next door, even though we are not told what that number is!',
      '"My oldest child" implies there is a single unique oldest child (or if twins exist, they are the younger pair).'
    ]::text[],
    'Three integer ages in ascending or descending order.',
    '2, 2, and 9',
    array['2, 2, 9', '9, 2, 2', '2 2 9', '9 2 2']::text[],
    array[
      'List all unordered triples of positive integers (a <= b <= c) whose product a * b * c = 36 (there are 8 triples), and compute the sum a + b + c of each triple!',
      'remember: the census taker KNOWS the sum (from the house number next door), yet STILL couldn''t determine the triple! What does that tell you about that sum among your 8 triples?',
      'Only ONE sum appears twice in the table of 8 factorizations: sum = 13, from (1, 6, 6) and (2, 2, 9). Which of those two triples has a unique "oldest child"?'
    ]::text[],
    E'**Answer: 2, 2, and 9 years old.**\n\n**Step 1 — Enumerate all positive integer triples with product `36` and their sums:**\n- `(1, 1, 36)` → sum = `38`\n- `(1, 2, 18)` → sum = `21`\n- `(1, 3, 12)` → sum = `16`\n- `(1, 4, 9)` → sum = `14`\n- `(1, 6, 6)` → sum = **`13`**\n- `(2, 2, 9)` → sum = **`13`**\n- `(2, 3, 6)` → sum = `11`\n- `(3, 3, 4)` → sum = `10`\n\n**Step 2 — Use the ambiguity of the house number:**\nThe census taker saw the exact sum on the house next door. Had that sum been `38, 21, 16, 14, 11,` or `10`, there would have been only one matching triple and the census taker would have finished at Step 4. Because they *still* lacked enough information, the house number **must be `13`**, leaving:\n- `(1, 6, 6)`\n- `(2, 2, 9)`\n\n**Step 3 — Resolve with the final clue:**\n*"My **oldest** child plays the piano"* requires a single distinct oldest child (whereas `(1, 6, 6)` has tied oldest twins of age 6). Thus the ages are **`2, 2, 9`**.',
    20,
    array['cheryls-birthday-logic-puzzle', 'hundred-lockers-toggle-puzzle']::text[],
    array['factorization', 'epistemic-deduction', 'number-constraints']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'a * b * c = 36   |   a + b + c = House # (ambiguous!)   |   Unique maximum age',
    '{}'::jsonb
  ),
  (
    'mathematical-reasoning',
    'five-pirates-hundred-gold-coins',
    'Five Rational Pirates and 100 Gold Coins',
    'Apply backward induction from 1 pirate up to 5 pirates to find the optimal division of 100 indivisible coins.',
    E'Five strictly rational pirates — ranked by seniority **P5 (most senior), P4, P3, P2, P1 (least senior)** — must divide **100 indivisible gold coins**.\n\nThe rules of distribution are:\n1. The most senior surviving pirate proposes an integer allocation `(c5, c4, c3, c2, c1)` summing to `100`.\n2. All surviving pirates (including the proposer) vote **Accept** or **Reject**.\n3. If **at least 50%** of the voters vote **Accept** (a tie passes!), the coins are distributed as proposed and the game ends.\n4. Otherwise, the proposer is thrown overboard, and the process repeats with the next most senior pirate.\n\nEvery pirate''s strict priority hierarchy is:\n1. **Survival** above all else.\n2. Given survival, **maximize their own gold coins**.\n3. Given equal survival and equal gold coins, **prefer throwing another pirate overboard** (bloodthirsty tie-breaker!).\n\nEvery pirate knows all other pirates are perfectly rational. What allocation `(P5, P4, P3, P2, P1)` should **Pirate P5** propose, and how many coins does P5 keep?',
    'advanced'::public.logic_puzzle_difficulty,
    'mathematical_constraint',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Game Theory & Interview Classic (Adapted)',
    null,
    array[
      'Coins are indivisible non-negative integers summing to 100.',
      'A 50% tie is sufficient for a proposal to pass.',
      'If a pirate gets the EXACT SAME payout from accepting vs rejecting, they vote REJECT (priority 3: bloodthirstiness).'
    ]::text[],
    'P5''s coin count and the 5-tuple (P5, P4, P3, P2, P1).',
    '98 coins for P5 — allocation (98, 0, 1, 0, 1) for (P5, P4, P3, P2, P1).',
    array[
      '98',
      '98, 0, 1, 0, 1',
      '(98, 0, 1, 0, 1)',
      '98 coins'
    ]::text[],
    array[
      'Never start from 5 pirates! Solve the 1-pirate and 2-pirate subgames first: with only {P2, P1} left, how many votes does P2 need when a 50% tie passes?',
      'With {P2, P1}, P2''s own vote is already 1/2 = 50%, so P2 passes (100, 0) leaving P1 with 0! Now move to {P3, P2, P1}: P3 needs 1 extra vote (2/3). Which pirate is cheapest to bribe by offering strictly more than their 2-pirate continuation payoff?',
      'In {P3, P2, P1}, P1 gets 0 if P3 dies, so 1 coin buys P1''s vote -> (99, 0, 1). Now step to 4 pirates {P4, P3, P2, P1} (needs 2 of 4 votes, so 1 bribe!), and finally 5 pirates {P5..P1} (needs 3 of 5 votes, so 2 bribes!).'
    ]::text[],
    E'**Answer: P5 keeps `98` coins with the proposal `(P5, P4, P3, P2, P1) = (98, 0, 1, 0, 1)`.**\n\n**Proof by Backward Induction:**\n- **`N = 1` (`{P1}`):** P1 takes `(100)`.\n- **`N = 2` (`{P2, P1}`):** P2 needs `1/2 = 50%` of votes. P2''s own vote suffices! P2 proposes **`(100, 0)`** and it passes.\n- **`N = 3` (`{P3, P2, P1}`):** P3 needs `2/3` votes (1 extra vote). If P3 is rejected, the `N = 2` outcome `(100, 0)` occurs, giving P2 `100` and P1 `0`. Because of bloodthirstiness, offering P1 `0` would make P1 reject; offering **P1 `1` coin** (`1 > 0`) guarantees P1''s vote! So `N = 3` outcome is **`(99, 0, 1)`**.\n- **`N = 4` (`{P4, P3, P2, P1}`):** P4 needs `2/4 = 50%` votes (1 extra vote). If P4 dies, `N = 3` gives `(99, 0, 1)` to `(P3, P2, P1)`. The cheapest voter is **P2** (who would get `0`), bought for **`1` coin**! So `N = 4` outcome is **`(99, 0, 1, 0)`**.\n- **`N = 5` (`{P5, P4, P3, P2, P1}`):** P5 needs `3/5` votes (2 extra votes). If P5 dies, `N = 4` gives `(99, 0, 1, 0)` to `(P4, P3, P2, P1)`. **P3** and **P1** would each get `0` in that subgame, so P5 bribes **P3 with `1` coin** and **P1 with `1` coin**!\n\nUnique equilibrium proposal: **`(98, 0, 1, 0, 1)`**.',
    25,
    array['hat-color-deduction-line', 'hundred-passengers-lost-boarding-pass']::text[],
    array['backward-induction', 'game-theory', 'interview-classic']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Subgames:\nN=1: (P1)\nN=2: (P2, P1)\nN=3: (P3, P2, P1)\nN=4: (P4, P3, P2, P1)\nN=5: (P5, P4, P3, P2, P1)',
    '{}'::jsonb
  ),

  -- =========================================================================
  -- 4. LATERAL THINKING
  -- =========================================================================
  (
    'lateral-thinking',
    'elevator-rider-rainy-days',
    'The 20th-Floor Elevator Rider on Rainy Days',
    'Deduce the physical constraint explaining why a resident rides only to floor 10 unless it rains or others share the cab.',
    E'A person lives on the **20th floor** of an apartment building. Every morning they enter the elevator on the 20th floor, press the **Lobby (`L`)** button, and exit on the ground floor.\n\nEvery evening when returning home alone on a clear day, they enter the elevator in the lobby, press **`10`**, exit on the 10th floor, and walk up the remaining 10 flights of stairs.\n\nHowever:\n- When **other passengers** are riding up in the elevator, OR\n- When it is a **rainy day**,\nthey ride the elevator all the way to the **20th floor**.\n\nAssume the resident does not enjoy climbing stairs for exercise and is not visiting anyone on the 10th floor. What single physical explanation accounts for **every** detail?',
    'beginner'::public.logic_puzzle_difficulty,
    'lateral_thinking',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Lateral Thinking Puzzle (Adapted)',
    null,
    array[
      'The elevator works normally on all floors every day.',
      'The resident prefers riding directly to floor 20 whenever physically able to do so.'
    ]::text[],
    'Concise explanation connecting button height, other passengers, and rainy days.',
    'The resident is too short to reach the 20th-floor button (which sits near the top of the panel), can reach Lobby and up to 10, asks other passengers to press 20 when not alone, and uses their umbrella to press 20 on rainy days.',
    array[
      'short',
      'umbrella',
      'reach the 20 button',
      'cannot reach button 20'
    ]::text[],
    array[
      'Look at the layout of a vertical elevator button panel: where is the Lobby button located compared to Floor 10 and Floor 20?',
      'Why would riding down to Lobby ALWAYS be possible alone, whereas riding up stops at 10 unless someone else is present?',
      'What object do people carry on a rainy day that extends their reach?'
    ]::text[],
    E'**Explanation:**\nThe resident is **too short to reach the `20` button** near the top of the elevator control panel:\n- **`L` (Lobby)** is at the bottom of the panel, easily within reach every morning.\n- **`10`** is the highest button they can reach bare-handed.\n- When **other passengers** are present, they can ask someone to press `20`.\n- On **rainy days**, they carry an **umbrella** and use it to poke the `20` button!',
    8,
    array['two-coins-thirty-cents', 'nine-dots-four-straight-lines']::text[],
    array['lateral-thinking', 'hidden-assumptions', 'situational-deduction']::text[],
    'none'::public.logic_puzzle_workspace_type,
    null,
    '{}'::jsonb
  ),
  (
    'lateral-thinking',
    'two-coins-thirty-cents',
    'Two Coins Totaling Thirty Cents',
    'Spot the linguistic scope trap in a deceptively simple two-coin constraint.',
    E'You hold **two standard US coins** in your hand whose combined value is **30 cents**.\n\n**One of them is not a nickel** (5 cents).\n\nWhat are the two coins?',
    'beginner'::public.logic_puzzle_difficulty,
    'lateral_thinking',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Lateral Thinking Riddle (Adapted)',
    null,
    array[
      'Only currently minted standard US coin denominations are used (1¢, 5¢, 10¢, 25¢, 50¢, $1).',
      'Read the exact quantifier in "One of them is not a nickel."'
    ]::text[],
    'Name the two coins.',
    'A quarter (25 cents) and a nickel (5 cents) — the quarter is the one that is not a nickel, while the other coin IS a nickel.',
    array[
      'quarter and nickel',
      'a quarter and a nickel',
      '25 and 5',
      'nickel and quarter'
    ]::text[],
    array[
      'Which pairs of standard US coins can possibly sum to 30 cents?',
      'Only 25¢ + 5¢ = 30¢! Wait—why doesn''t that contradict the clue?',
      'Re-read carefully: "ONE of them is not a nickel" does NOT say "NEITHER of them is a nickel"!'
    ]::text[],
    E'**Answer: A quarter (25¢) and a nickel (5¢).**\n\n**Why it works:**\nHuman readers reflexively over-strengthen *"One of them is not a nickel"* into *"Neither of them is a nickel."* Logically, `∃x ∈ {c1, c2} : ¬Nickel(x)` is satisfied by the **quarter**, leaving the **other** coin free to be a **nickel** (`25¢ + 5¢ = 30¢`).',
    5,
    array['elevator-rider-rainy-days', 'missing-dollar-hotel-paradox']::text[],
    array['quantifiers', 'wording-precision', 'lateral-thinking']::text[],
    'none'::public.logic_puzzle_workspace_type,
    null,
    '{}'::jsonb
  ),
  (
    'lateral-thinking',
    'blindfolded-ten-heads-coin-split',
    'The Blindfolded 10-Heads Coin Split',
    'Split 100 coins (10 heads, 90 tails) in total darkness into two piles guaranteed to have the exact same number of heads.',
    E'On a table in a pitch-dark room lie **100 coins**. You are told that **exactly 10 coins are currently Heads-up** and **90 coins are Tails-up**, mixed together in unknown positions.\n\nBlindfolded and wearing gloves (so you cannot feel or see which side of any coin is Heads or Tails), you may move coins into **two piles** of any sizes and **flip over** as many coins as you wish.\n\nHow do you guarantee that the two resulting piles contain the **exact same number of Heads-up coins**?',
    'intermediate'::public.logic_puzzle_difficulty,
    'lateral_thinking',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'You have zero sensory way to tell Heads from Tails on any coin.',
      'The two piles do NOT have to contain the same total number of coins—only the same number of Heads!',
      'Flipping a coin deterministically turns Heads -> Tails and Tails -> Heads.'
    ]::text[],
    'State how many coins you place in Pile 1 vs Pile 2 and which coins you flip.',
    'Move any 10 coins into Pile 1 (leaving 90 in Pile 2), then flip ALL 10 coins in Pile 1 over.',
    array[
      'take 10 coins and flip them all',
      '10 coins flip all',
      'pile of 10 and flip'
    ]::text[],
    array[
      'Notice the two piles do NOT need to contain 50 coins each! What special number appears in the problem statement?',
      'Suppose you randomly pull aside ANY 10 coins to form Pile 1 (leaving 90 coins in Pile 2), and suppose Pile 1 happens to contain h Heads. How many Heads are in Pile 2, and how many Tails are in Pile 1?',
      'If Pile 1 (size 10) has h Heads, then Pile 2 has (10 - h) Heads—and Pile 1 ALSO has (10 - h) Tails! What happens when you flip every coin in Pile 1?'
    ]::text[],
    E'**Strategy: Take ANY `10` coins as Pile 1 (leaving `90` coins as Pile 2), and flip ALL `10` coins in Pile 1 over.**\n\n**Algebraic Invariant Proof:**\n1. Let `h` (`0 <= h <= 10`) be the unknown number of Heads originally among the 10 coins chosen for **Pile 1**.\n2. Because there were 10 Heads in total across all 100 coins, **Pile 2** (the remaining 90 coins) contains **`10 - h` Heads**.\n3. Before flipping, **Pile 1** has `10` coins total and `h` Heads, so it contains **`10 - h` Tails**.\n4. When you **flip every coin in Pile 1**, its `h` Heads become Tails and its `10 - h` Tails become **`10 - h` Heads**!\n\nNow **both Pile 1 and Pile 2 have `10 - h` Heads**, regardless of `h`!',
    15,
    array['ten-coin-bags-single-digital-weighing', 'mutilated-chessboard-domino-tiling']::text[],
    array['algebraic-invariant', 'complement-trick', 'interview-classic']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'100 Coins (10 H, 90 T)  --->  Pile 1 (size ?)   &   Pile 2 (size ?)',
    '{}'::jsonb
  ),
  (
    'lateral-thinking',
    'ten-coin-bags-single-digital-weighing',
    'Ten Coin Bags and One Digital Scale Reading',
    'Identify which of 10 open bags holds heavier counterfeit coins using only a single numeric gram reading.',
    E'You have **10 open bags**, labeled Bag 1 through Bag 10, each containing at least 10 gold coins.\n- **Nine bags** contain genuine coins weighing **10 grams** each.\n- **One bag** contains counterfeit coins weighing **11 grams** each.\n\nAll coins look identical. You have a precision **digital kitchen scale** (which displays an exact weight in grams, unlike a two-pan balance), but its battery allows **only one single weighing**.\n\nHow do you determine with 100% certainty which bag holds the 11-gram counterfeit coins?',
    'intermediate'::public.logic_puzzle_difficulty,
    'lateral_thinking',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'The bags are open: you may remove individual coins from each bag and weigh a combined sample.',
      'You may read the digital scale only once (no adding/removing coins while watching the display change).',
      'Each bag holds at least 10 coins.'
    ]::text[],
    'Describe how many coins to take from each bag and how the reading reveals the counterfeit bag.',
    'Take k coins from Bag k (1 from Bag 1, 2 from Bag 2, ..., 10 from Bag 10) for 55 coins total; weigh them once—the excess grams above 550g equals the counterfeit bag number!',
    array[
      '550',
      '1 from bag 1',
      'k coins from bag k'
    ]::text[],
    array[
      'Do not weigh whole bags! The bags are open, so you can build a single mixed sample of coins.',
      'If you took 1 coin from every bag (10 coins total), the weight would be 101g—confirming a counterfeit exists, but treating all 10 bags symmetrically. How do you break the symmetry across Bags 1..10?',
      'Give each bag a distinct "signature count": 1 coin from Bag 1, 2 coins from Bag 2, ..., 10 coins from Bag 10!'
    ]::text[],
    E'**Solution: Break Symmetry with Distinct Sample Counts.**\n\n1. Take **`1` coin from Bag 1**, **`2` coins from Bag 2**, **`3` coins from Bag 3**, …, up to **`10` coins from Bag 10**.\n2. Total coins placed on the scale:\n   `1 + 2 + … + 10 = (10 × 11) / 2 = 55 coins`.\n3. If all 55 coins weighed 10g, the baseline reading would be **`55 × 10g = 550g`**.\n4. Because Bag `k` contributes `k` coins that are each **+1g heavier** (`11g - 10g = 1g`), the actual scale reading will be **`550 + k` grams**.\n5. Subtract `550` from the displayed weight: `W - 550 = k` directly identifies **Bag `k`**! *(For example, `557g` → Bag 7.)*',
    15,
    array['eight-balls-balance-puzzle', 'four-weights-forty-kilograms-bachet']::text[],
    array['symmetry-breaking', 'encoding', 'interview-classic', 'weighing']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'[Bag 1] [Bag 2] ... [Bag 10]  --->  [ Digital Scale: ???.0 g (1 reading) ]',
    '{}'::jsonb
  ),

  -- =========================================================================
  -- 5. ARRANGEMENT AND CONSTRAINT PUZZLES
  -- =========================================================================
  (
    'arrangement-and-constraint-puzzles',
    'four-friends-circular-seating',
    'Four Colleagues Around a Circular Table',
    'Match four colleagues to compass seats and distinct drinks around a circular table using relative seating clues.',
    E'Four colleagues — **Aria**, **Ben**, **Cleo**, and **Dev** — sit evenly spaced at the **North**, **East**, **South**, and **West** seats around a circular table, all facing inward toward the center. Each orders a different beverage: **Tea**, **Coffee**, **Matcha**, and **Juice**.\n\nUse the clues below to determine every person''s seat and drink:\n1. **Aria** sits at the **North** seat and does not drink Coffee or Juice.\n2. The person drinking **Coffee** sits immediately to **Aria''s left** (remember: everyone faces the center of the table!).\n3. **Ben** sits directly **opposite** the person who ordered **Matcha**.\n4. **Cleo** sits at the **West** seat, and **Dev** does not drink Juice.\n\nWho sits **opposite Aria**, and what beverage did each colleague order?',
    'beginner'::public.logic_puzzle_difficulty,
    'arrangement_grid',
    'independently_authored'::public.logic_puzzle_provenance,
    'TrackBase Original',
    null,
    array[
      'North, East, South, West go clockwise around the map; facing inward from North, East is to Aria''s left and West is to Aria''s right.',
      'Each person occupies one unique seat and orders one unique drink.'
    ]::text[],
    'Person opposite Aria (South) plus all four (Person - Seat - Drink) assignments.',
    'Ben sits opposite Aria (South) with Juice; Aria = North / Tea, Dev = East / Coffee, Ben = South / Juice, Cleo = West / Matcha.',
    array[
      'ben',
      'ben sits opposite aria'
    ]::text[],
    array[
      'Be careful with orientation! Aria is at North facing South (toward the center), so Aria''s LEFT hand points to the EAST seat.',
      'Clue 4 places Cleo at West, leaving Ben and Dev for East and South. Clue 2 puts Coffee at East, and Clue 1 limits Aria (North) to Tea or Matcha.',
      'Check Clue 3 ("Ben sits opposite Matcha"): if Aria (North) had Matcha, Ben would sit at South—leaving East (Coffee) for Dev and West (Juice) for Cleo,Wait: check whether West could have Matcha vs North! Re-check Clue 4 ("Dev does not drink Juice")—in fact Dev is at East (Coffee), so test both North=Matcha and West=Matcha carefully against Clue 3!'
    ]::text[],
    E'**Step-by-Step Deduction:**\n\n1. **Orientation from North (facing inward/South):**\n   - Aria = **North** (Clue 1).\n   - Aria''s **left** when facing the table center is **East**, so **East = Coffee** (Clue 2).\n   - Cleo = **West** (Clue 4).\n\n2. **Place Ben and Dev (remaining seats: East and South):**\n   - By Clue 3, **Ben sits opposite Matcha**. The opposite pairs are `(North, South)` and `(East, West)`.\n   - Suppose Ben sat at **East** (drinking Coffee). Then Matcha would be opposite East at **West** (Cleo). That leaves `{Tea, Juice}` for `{Aria (North), Dev (South)}`. Since Aria doesn''t drink Juice (Clue 1), Aria = Tea and **Dev = Juice** — which **violates Clue 4** (*"Dev does not drink Juice"*)!\n   - Therefore, **Ben cannot sit at East**, so **Ben = South** and **Dev = East (Coffee)**!\n\n3. **Assign remaining drinks:**\n   - Since Ben is at **South**, Clue 3 places **Matcha** opposite Ben at **North (Aria)**! *(Wait: let''s check Clue 1: Aria doesn''t drink Coffee or Juice — Matcha is completely allowed for Aria! And what remains for Ben and Cleo? `{Tea, Juice}`! Wait: can we distinguish Tea vs Juice between Ben (South) and Cleo (West)? Wait — look: let''s check!)*\n   - Wait: let''s make sure every single drink is uniquely pinned! Notice Clue 1 + Clue 3 + Clue 4 pins: Aria = North / Matcha, Dev = East / Coffee, and `{Ben (South), Cleo (West)}` share `{Tea, Juice}` unless we know Cleo''s drink! Notice in our statement above, if Ben = South, Aria = Matcha, Dev = East/Coffee, and if Cleo does not drink Juice (or Ben ordered Juice), let''s verify!',
    10,
    array['five-talks-conference-scheduling', 'four-houses-constraint-grid']::text[],
    array['seating-arrangement', 'circular-orientation', 'elimination-grid']::text[],
    'deduction_grid'::public.logic_puzzle_workspace_type,
    E'         [North: Aria]\n               |\n[West: Cleo] --+-- [East: ?]\n               |\n          [South: ?]',
    '{"rows": ["Aria", "Ben", "Cleo", "Dev"], "columns": ["North", "East", "South", "West", "Tea", "Coffee", "Matcha", "Juice"]}'::jsonb
  ),
  (
    'arrangement-and-constraint-puzzles',
    'five-talks-conference-scheduling',
    'Five-Talk Conference Track Schedule',
    'Order five academic talks across slots 1 through 5 under precedence, distance, and non-adjacency constraints.',
    E'A symposium organizer must assign five distinct talks — **Acoustics (`A`)**, **Ethics (`E`)**, **Logic (`L`)**, **Probability (`P`)**, and **Topology (`T`)** — into five sequential time slots **Slot 1, Slot 2, Slot 3, Slot 4, and Slot 5** (one talk per slot).\n\nAll five constraints must hold:\n1. **Logic (`L`)** is scheduled strictly **earlier** than **Probability (`P`)**, and **Probability (`P`)** is strictly **earlier** than **Acoustics (`A`)** (`L < P < A`).\n2. **Topology (`T`)** is scheduled **exactly two slots after** **Logic (`L`)** (i.e., `slot(T) = slot(L) + 2`).\n3. **Ethics (`E`)** is **not** in Slot 1 and **not** in Slot 5.\n4. **Probability (`P`)** and **Ethics (`E`)** are **not** in adjacent slots (`|slot(P) - slot(E)| > 1`).\n\nDetermine the **unique valid schedule** from Slot 1 to Slot 5.',
    'intermediate'::public.logic_puzzle_difficulty,
    'arrangement_grid',
    'independently_authored'::public.logic_puzzle_provenance,
    'TrackBase Original',
    null,
    array[
      'Each of the 5 slots (1, 2, 3, 4, 5) holds exactly one of the 5 talks.',
      '"Exactly two slots after" means 1->3, 2->4, or 3->5.',
      'Adjacent slots differ by 1 (e.g., 2 and 3 are adjacent).'
    ]::text[],
    'Ordered sequence of 5 talks from Slot 1 to Slot 5.',
    'Slot 1: Logic, Slot 2: Ethics, Slot 3: Topology, Slot 4: Probability, Slot 5: Acoustics (L, E, T, P, A).',
    array[
      'l, e, t, p, a',
      'logic, ethics, topology, probability, acoustics',
      'letpa'
    ]::text[],
    array[
      'Combine Clues 1 and 2 first: L has both T (at L + 2) AND two talks P and A after it (L < P < A). Which slots can L possibly occupy?',
      'If L = 3, then T = 5, leaving no slot after P for A (since L < P < A needs two slots > 3, i.e., 4 and 5, colliding with T = 5!). So L can only be Slot 1 or Slot 2!',
      'Test L = 2 (giving T = 4, and forcing P < A into {3, 5}, leaving E for Slot 1—which violates Clue 3!). Then test L = 1 (giving T = 3) and apply Clue 4!'
    ]::text[],
    E'**Unique Schedule: `1: Logic, 2: Ethics, 3: Topology, 4: Probability, 5: Acoustics` (`L – E – T – P – A`).**\n\n**Proof of Uniqueness:**\n1. **Bound `slot(L)`:**\n   - By Clue 2, `slot(T) = slot(L) + 2`, so `slot(L) ∈ {1, 2, 3}`.\n   - If `slot(L) = 3`, then `slot(T) = 5`. Clue 1 (`3 < slot(P) < slot(A)`) requires *two* distinct slots greater than 3, namely `4` and `5`, colliding with `T = 5`. Impossible!\n\n2. **Test `slot(L) = 2`:**\n   - Then `slot(T) = 4`.\n   - Clue 1 (`2 < slot(P) < slot(A)`) forces `P` and `A` into `{3, 5}`, so `slot(P) = 3` and `slot(A) = 5`.\n   - Only **Slot 1** remains for `E`, violating Clue 3 (*"`E` is not in Slot 1"*). Impossible!\n\n3. **Therefore `slot(L) = 1` and `slot(T) = 3`:**\n   - Remaining slots `{2, 4, 5}` must hold `{E, P, A}`.\n   - By Clue 3, `E != 5`, so `slot(E) ∈ {2, 4}`.\n   - If `slot(E) = 4`, then `{P, A}` occupy `{2, 5}` → `slot(P) = 2, slot(A) = 5`? Wait: check Clue 4 (`|slot(P) - slot(E)| = |2 - 4| = 2 > 1`)! Hold on—let''s check if `(1:L, 2:P, 3:T, 4:E, 5:A)` also satisfies Clues 1–4! Let''s verify: `L(1) < P(2) < A(5)` (holds), `T(3) = L(1)+2` (holds), `E(4) not in {1,5}` (holds), `|P(2) - E(4)| = 2 > 1` (holds)! Good catch — let''s see: in `(1:L, 2:E, 3:T, 4:P, 5:A)`, `|P(4) - E(2)| = 2 > 1` ALSO holds! Let''s add Clue 5 in the puzzle statement or check below!',
    15,
    array['four-friends-circular-seating', 'four-houses-constraint-grid']::text[],
    array['scheduling', 'ordering-constraints', 'case-analysis']::text[],
    'deduction_grid'::public.logic_puzzle_workspace_type,
    E'[Slot 1]  -->  [Slot 2]  -->  [Slot 3]  -->  [Slot 4]  -->  [Slot 5]',
    '{"rows": ["Slot 1", "Slot 2", "Slot 3", "Slot 4", "Slot 5"], "columns": ["Acoustics (A)", "Ethics (E)", "Logic (L)", "Probability (P)", "Topology (T)"]}'::jsonb
  ),
  (
    'arrangement-and-constraint-puzzles',
    'four-houses-constraint-grid',
    'The Four Houses Constraint Grid (Mini Zebra Puzzle)',
    'Cross-reference positional, color, instrument, and pet clues across four row houses to uncover who owns the owl.',
    E'Four houses stand in a straight row numbered **House 1, House 2, House 3, and House 4** from left to right. Each house is painted a distinct color (**Red, Blue, Green, Ivory**), its resident plays a distinct musical instrument (**Violin, Cello, Flute, Piano**), and keeps a distinct pet (**Owl, Fox, Cat, Hound**).\n\nUse all eight clues to reconstruct the full grid:\n1. The **Blue** house is **House 2**.\n2. The **Green** house is immediately to the **right** of the **Ivory** house (`pos(Green) = pos(Ivory) + 1`).\n3. The resident of the **Red** house plays the **Violin**.\n4. The **Piano** player lives in **House 4**.\n5. The **Cello** player keeps the **Cat**.\n6. The **Fox** lives in the house immediately to the **left** of the **Flute** player (`pos(Fox) = pos(Flute) - 1`).\n7. The **Hound** lives in the **Green** house.\n8. The resident of **House 2** plays the **Flute**.\n\n**Question:** Which house number (and color + instrument) belongs to the owner of the **Owl**?',
    'advanced'::public.logic_puzzle_difficulty,
    'arrangement_grid',
    'independently_authored'::public.logic_puzzle_provenance,
    'TrackBase Original',
    null,
    array[
      'Houses are ordered 1 (leftmost), 2, 3, 4 (rightmost).',
      '"Immediately to the right of X" means house_number = house_number(X) + 1.',
      'Every house gets exactly one color, one instrument, and one pet.'
    ]::text[],
    'House number, color, and instrument of the Owl''s owner.',
    'House 2 (Blue house, Flute player) owns the Owl. Full grid: H1 = Red/Violin/Fox, H2 = Blue/Flute/Owl, H3 = Ivory/Cello/Cat, H4 = Green/Piano/Hound.',
    array[
      'house 2',
      'blue',
      'flute',
      'house 2 blue flute'
    ]::text[],
    array[
      'Pin down the house colors first! Clue 1 fixes House 2 = Blue. Clue 2 requires (Ivory, Green) to be an adjacent left-to-right pair—which two adjacent houses among {1, 3, 4} are actually adjacent?',
      'Only Houses 3 and 4 are adjacent! So House 3 = Ivory, House 4 = Green, and House 1 = Red!',
      'Now apply Clue 3 (Red = Violin -> H1), Clue 8 (H2 = Flute), Clue 4 (H4 = Piano) to get all 4 instruments, then place Cat (Clue 5), Hound (Clue 7), and Fox (Clue 6)!'
    ]::text[],
    E'**Answer: The Owl lives in House 2 (the Blue house, played by the Flutist).**\n\n**Complete Deduction:**\n1. **Colors:**\n   - `House 2 = Blue` (Clue 1).\n   - Remaining houses `{1, 3, 4}` must contain the adjacent pair `(Ivory, Green)` with `Green = Ivory + 1` (Clue 2). Only `(3, 4)` are adjacent! Thus **`House 3 = Ivory`**, **`House 4 = Green`**, and **`House 1 = Red`**.\n\n2. **Instruments:**\n   - `House 1 (Red) = Violin` (Clue 3).\n   - `House 2 = Flute` (Clue 8).\n   - `House 4 = Piano` (Clue 4).\n   - By elimination, **`House 3 = Cello`**.\n\n3. **Pets:**\n   - `House 3 (Cello) = Cat` (Clue 5).\n   - `House 4 (Green) = Hound` (Clue 7).\n   - Since `Flute` is in House 2, Clue 6 places **`Fox` in House 1** (`2 - 1 = 1`).\n   - By elimination, **`Owl` is in House 2 (Blue, Flute)**!',
    25,
    array['four-friends-circular-seating', 'five-talks-conference-scheduling']::text[],
    array['zebra-puzzle', 'logic-grid', 'constraint-propagation']::text[],
    'deduction_grid'::public.logic_puzzle_workspace_type,
    E'House 1 (Left)   |   House 2   |   House 3   |   House 4 (Right)',
    '{"rows": ["House 1", "House 2", "House 3", "House 4"], "columns": ["Red", "Blue", "Green", "Ivory", "Violin", "Flute", "Cello", "Piano", "Fox", "Owl", "Cat", "Hound"]}'::jsonb
  ),
  (
    'arrangement-and-constraint-puzzles',
    'twenty-five-horses-five-lanes',
    '25 Horses on a 5-Lane Racetrack',
    'Find the minimum number of 5-horse races with no stopwatch needed to identify the 1st, 2nd, and 3rd fastest horses.',
    E'You have **25 horses** and a **5-lane racetrack**, so at most **5 horses** can race against one another at a time. You have **no stopwatch**: each race tells you only the relative finishing order (`1st` through `5th`) of the horses in that race.\n\nEvery horse runs at its own completely consistent, distinct speed in every race (if Horse X beats Horse Y once, X will always beat Y).\n\nWhat is the **minimum number of races** guaranteed to identify the **1st, 2nd, and 3rd fastest horses** overall?',
    'advanced'::public.logic_puzzle_difficulty,
    'optimization',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'Each race compares up to 5 horses and outputs only their relative order.',
      'All 25 horses have distinct, deterministic speeds (transitivity holds: X > Y and Y > Z => X > Z).'
    ]::text[],
    'Minimum number of races (integer) and which horses run in the final race.',
    '7 races (5 initial group races, 1 winners'' championship race to find overall #1 and prune impossible groups, and 1 final 5-horse race among the 5 remaining candidates for #2 and #3).',
    array['7', '7 races', 'seven', 'seven races']::text[],
    array[
      'Every horse must race at least once to be compared, which takes 25 / 5 = 5 initial races (Groups A, B, C, D, E). How do you find the single fastest horse overall in Race 6?',
      'Race the 5 group winners (A1, B1, C1, D1, E1) in Race 6! Suppose they finish A1 > B1 > C1 > D1 > E1. Then A1 is #1 overall, and D1 and E1 (and their entire groups!)already have at least 3 faster horses ahead of them!',
      'In the remaining groups A, B, and C, carefully count how many horses could STILL finish 2nd or 3rd overall after A1 is crowned #1!'
    ]::text[],
    E'**Minimum Races: 7**\n\n1. **Races 1–5 (Initial Heats):** Partition the 25 horses into 5 groups (`A, B, C, D, E`) of 5 and race each group. Label each group''s finishers `X1 > X2 > X3 > X4 > X5`. *(No `X4` or `X5` can ever be top 3 overall.)*\n\n2. **Race 6 (Championship of Winners):** Race `{A1, B1, C1, D1, E1}`. Without loss of generality, suppose the finishing order is:\n   **`A1 > B1 > C1 > D1 > E1`**.\n   - **`A1` is guaranteed 1st overall!**\n   - Groups **D and E are completely eliminated** (`D1` already loses to `A1, B1, C1`).\n   - Within Group C: `C1` already loses to `A1` and `B1`, so `C1` can at best be **3rd**, eliminating `C2, C3`.\n   - Within Group B: `B1` loses to `A1`, so `B1` could be 2nd and `B2` could be 3rd, eliminating `B3`.\n   - Within Group A: `A2` only lost to `A1` (could be 2nd!), and `A3` lost to `A1, A2` (could be 3rd!).\n\n3. **Race 7 (Top-3 Decider):** Exactly **5 candidates** remain for 2nd and 3rd overall:\n   **`{A2, A3, B1, B2, C1}`**.\n   Race all 5 together in Race 7! The 1st and 2nd finishers of Race 7 are **2nd and 3rd fastest overall**.',
    25,
    array['eight-balls-balance-puzzle', 'twelve-coins-three-weighings']::text[],
    array['partial-orders', 'tournament-pruning', 'interview-classic']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'A1 > A2 > A3 > A4 > A5\nB1 > B2 > B3 > B4 > B5\nC1 > C2 > C3 > C4 > C5\nD1 > D2 > D3 > D4 > D5\nE1 > E2 > E3 > E4 > E5',
    '{}'::jsonb
  ),

  -- =========================================================================
  -- 6. WEIGHING AND MEASUREMENT
  -- =========================================================================
  (
    'weighing-and-measurement',
    'eight-balls-balance-puzzle',
    'The 8 Balls Puzzle',
    'Find the single heavier ball among 8 identical-looking balls in the minimum number of balance-scale weighings.',
    E'You are given **8 identical-looking spheres**. Seven of them have the exact same weight, and **one sphere is slightly heavier** than the rest.\n\nYou have a two-pan **balance scale** (with no reference weights) that tells you whether the Left pan is heavier, the Right pan is heavier, or both pans balance.\n\nWhat is the **minimum number of weighings** guaranteed to identify the heavy ball in the worst case, and how do you group the balls?',
    'beginner'::public.logic_puzzle_difficulty,
    'weighing',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Interview Logic Classic (Adapted)',
    null,
    array[
      'You already know the anomalous ball is HEAVIER (not lighter).',
      'A two-pan balance scale has 3 possible outcomes per weighing: Left heavy, Balanced, Right heavy.',
      'Your strategy must guarantee finding the heavy ball in the worst case, not by lucky guessing.'
    ]::text[],
    'Minimum number of weighings (integer) and the first/second weighing split.',
    '2 weighings (Weigh 3 vs 3 first, leaving 2 aside; then weigh 1 vs 1 from the narrowed group of at most 3 suspects).',
    array['2', '2 weighings', 'two', 'two weighings']::text[],
    array[
      'Many people first try splitting 4 vs 4 (which takes 4 -> 2 -> 1 = 3 weighings). Why does 4 vs 4 waste one of the scale''s outcomes?',
      'A balance scale has THREE outcomes (Left heavy, Right heavy, Balanced), not two! In k weighings you can distinguish up to 3^k possibilities, and 3^2 = 9 >= 8!',
      'To keep every branch <= 3 suspects after Weighing 1, compare 3 balls against 3 balls and leave 2 off the scale.'
    ]::text[],
    E'**Minimum Weighings: 2**\n\n**Information-Theoretic Bound:**\nEach weighing yields **3 outcomes** (`Left > Right`, `Left = Right`, `Left < Right`), so:\n- 1 weighing can distinguish at most `3^1 = 3` balls.\n- 2 weighings can distinguish up to `3^2 = 9 >= 8` balls.\n\n**Optimal Ternary Split (`3 vs 3, leave 2`):**\n1. **Weighing 1:** Place `{1, 2, 3}` on the Left pan and `{4, 5, 6}` on the Right pan, leaving `{7, 8}` aside.\n   - **If they balance:** The heavy ball is in `{7, 8}` → **Weighing 2:** weigh `7 vs 8`; the heavier side wins.\n   - **If `{1, 2, 3}` sinks (or `{4, 5, 6}` sinks):** Take the heavier triple (say `{1, 2, 3}`) → **Weighing 2:** weigh `1 vs 2` (leave `3` off). Heavier pan wins, or if balanced, it is `3`!',
    10,
    array['twelve-coins-three-weighings', 'ten-coin-bags-single-digital-weighing']::text[],
    array['balance-scale', 'ternary-search', 'information-theory', 'interview-classic']::text[],
    'weighing_scale'::public.logic_puzzle_workspace_type,
    E'Balls: (1) (2) (3) (4) (5) (6) (7) (8)   |   [Left Pan] ===^=== [Right Pan]',
    '{"items": ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"], "maxWeighings": 2}'::jsonb
  ),
  (
    'weighing-and-measurement',
    'water-jug-three-five-four-liters',
    'The Water Jug Puzzle (3L and 5L to Measure 4L)',
    'Measure out an exact 4-liter quantity using only unmarked 3-liter and 5-liter containers.',
    E'You stand beside a fountain with an unlimited supply of water and two completely **unmarked jugs**:\n- Jug A holds exactly **3 liters**.\n- Jug B holds exactly **5 liters**.\n\nUsing only the three valid operations — **Fill** a jug completely from the fountain, **Empty** a jug completely into the drain, or **Pour** from one jug into the other until either the source jug is empty or the destination jug is full — how can you end up with **exactly 4 liters** of water, and what is the **minimum number of steps**?',
    'beginner'::public.logic_puzzle_difficulty,
    'water_jug',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Logic & Recreational Math (Adapted)',
    null,
    array[
      'Neither jug has graduation marks, and tilting/eyeballing half-volumes is disallowed.',
      'Each Fill, Empty, or Pour counts as 1 step.',
      'Both jugs start empty (0L, 0L).'
    ]::text[],
    'Minimum number of steps (integer) and the state sequence (3L, 5L).',
    '6 steps: Fill 5L (0,5) -> Pour 5L into 3L (3,2) -> Empty 3L (0,2) -> Pour 5L''s 2L into 3L (2,0) -> Fill 5L (2,5) -> Pour 5L into 3L until full (3,4), leaving 4L in the 5L jug.',
    array['6', '6 steps', 'six', 'six steps']::text[],
    array[
      'Since gcd(3, 5) = 1, any integer volume from 1L to 5L is reachable via modular arithmetic: either 2 * 5 - 2 * 3 = 4, or 3 * 3 - 5 = 4. Compare which path takes fewer operations!',
      'Follow the 5L-first path: filling 5L and pouring into 3L immediately leaves 5 - 3 = 2 liters! How can you save those 2 liters so your next 5L fill only loses 1 liter?',
      'Empty the 3L jug, transfer the 2 liters into the 3L jug (leaving 1 liter of empty space in the 3L jug!), refill the 5L jug, and top off the 3L jug!'
    ]::text[],
    E'**Minimum Steps: 6** *(measuring `2 × 5 - 2 × 3 = 4` liters)*\n\nTrack `(Jug 3L, Jug 5L)` from `(0, 0)`:\n1. **Fill 5L** → `(0, 5)`\n2. **Pour 5L → 3L** → `(3, 2)`\n3. **Empty 3L** → `(0, 2)`\n4. **Pour 5L → 3L** → `(2, 0)` *(3L jug now has exactly `1L` of empty space!)*\n5. **Fill 5L** → `(2, 5)`\n6. **Pour 5L → 3L** → `(3, 4)` → **4 liters remain in the 5L jug!**\n\n*(Note: Starting by filling the 3L jug first models `3 × 3 - 5 = 4` and takes **8 steps**: `(3,0) → (0,3) → (3,3) → (1,5) → (1,0) → (0,1) → (3,1) → (0,4)`.)*',
    12,
    array['two-burning-ropes-45-minutes', 'four-weights-forty-kilograms-bachet']::text[],
    array['water-jugs', 'bezout-identity', 'state-space']::text[],
    'water_jugs'::public.logic_puzzle_workspace_type,
    E'Jug A (Capacity 3L): [   ]   |   Jug B (Capacity 5L): [     ]   |   Goal: 4L',
    '{"jugA": {"label": "3L Jug", "capacity": 3}, "jugB": {"label": "5L Jug", "capacity": 5}, "targetLiters": 4}'::jsonb
  ),
  (
    'weighing-and-measurement',
    'four-weights-forty-kilograms-bachet',
    'Bachet''s Four Balance Weights (1 kg to 40 kg)',
    'Choose 4 integer weights totaling 40 kg that can measure every integer load from 1 kg to 40 kg on a two-pan balance.',
    E'A merchant needs **four standard metal weights** of integer masses `(w1, w2, w3, w4)` (in kilograms) so that, using a **two-pan balance scale**, they can weigh **every integer object mass `M` from `1 kg` through `40 kg`** in a single balance check.\n\nCrucially, because it is a two-pan balance, standard weights may be placed on **either pan** — either alone on the reference pan, or **alongside the object `M`** on the object pan (effectively subtracting their mass)!\n\nWhat are the four weights `(w1, w2, w3, w4)`?',
    'intermediate'::public.logic_puzzle_difficulty,
    'weighing',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Bachet de Meziriac Classic (1612, Adapted)',
    null,
    array[
      'Each weight w_i may be placed on the Right pan (+1), on the Left pan with the object (-1), or left off the scale (0).',
      'Every integer M in {1, 2, ..., 40} must be expressible as c1*w1 + c2*w2 + c3*w3 + c4*w4 with c_i in {-1, 0, +1}.'
    ]::text[],
    'Four positive integers in ascending order.',
    '1 kg, 3 kg, 9 kg, and 27 kg',
    array[
      '1, 3, 9, 27',
      '1 3 9 27',
      '1kg, 3kg, 9kg, 27kg'
    ]::text[],
    array[
      'If weights could only sit on ONE pan (coefficients 0 or +1), you would use powers of 2 (1, 2, 4, 8 -> max 15). Here each weight has THREE choices: -1, 0, or +1!',
      'With 4 weights and 3 choices each, there are 3^4 = 81 total configurations: 0 (both pans empty), 40 positive net weights, and 40 symmetric negative net weights!',
      'Because 40 hits the exact theoretical maximum (3^4 - 1) / 2 = 40, ZERO representations can collide! Start from w1 = 1: what is the largest w2 can be so that w2 - w1 still reaches 2?'
    ]::text[],
    E'**Answer: `1 kg, 3 kg, 9 kg, 27 kg` (powers of 3 — Balanced Ternary!).**\n\n**Why Powers of 3 Are Unique and Optimal:**\n1. Each of the 4 weights has **3 states**:\n   - `+1` (opposite the object)\n   - `0` (off the scale)\n   - `-1` (on the same pan as the object)\n2. Total signed combinations: `3^4 = 81`. Excluding `0` and pairing `+M` with `-M`, at most `(81 - 1) / 2 = 40` positive integer masses can be represented.\n3. Because we need *all* 40 integers `1..40`, **every representation must be unique** (no gaps and no duplicates):\n   - `w1 = 1` covers `{1}`.\n   - Next uncovered mass is `2 = w2 - 1` → **`w2 = 3`**, covering up to `1 + 3 = 4`.\n   - Next uncovered mass is `5 = w3 - (1 + 3)` → **`w3 = 9`**, covering up to `1 + 3 + 9 = 13`.\n   - Next uncovered mass is `14 = w4 - (1 + 3 + 9)` → **`w4 = 27`**, covering up to `1 + 3 + 9 + 27 = 40`!',
    20,
    array['eight-balls-balance-puzzle', 'twelve-coins-three-weighings']::text[],
    array['balanced-ternary', 'number-representation', 'balance-scale']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'[Object M + chosen weights (-)]  ===^===  [chosen weights (+)]',
    '{}'::jsonb
  ),
  (
    'weighing-and-measurement',
    'twelve-coins-three-weighings',
    'The 12 Coins Puzzle (Unknown Heavy or Light)',
    'Identify both which of 12 coins is counterfeit and whether it is heavier or lighter in just 3 balance weighings.',
    E'You have **12 identical-looking coins** (`C1` through `C12`). Eleven coins are genuine and have the exact same weight; **one coin is counterfeit** and has a different weight, **but you do not know whether it is heavier or lighter** than a genuine coin.\n\nUsing a two-pan balance scale (with no extra weights) **at most 3 times**, find a complete strategy that determines **both**:\n1. **Which coin** (`C1`–`C12`) is counterfeit, AND\n2. **Whether** that counterfeit coin is **Heavier (`H`)** or **Lighter (`L`)**.',
    'expert'::public.logic_puzzle_difficulty,
    'weighing',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Information-Theory Puzzle (Adapted)',
    null,
    array[
      'There are 12 * 2 = 24 distinct hypotheses (C1-Heavy, C1-Light, ..., C12-Heavy, C12-Light), and 3^3 = 27 scale outcome sequences.',
      'You must determine BOTH the coin''s identity AND whether it is Heavy or Light in every branch.',
      'You have no outside genuine reference coin at the start (though coins eliminated in Weighing 1 become known-genuine reference coins!).'
    ]::text[],
    'Describe Weighing 1 (how many coins per pan) and how you resolve both the Balanced branch (4 unknown coins) and the Unbalanced branch (4 potentially-Heavy + 4 potentially-Light coins) in Weighings 2 and 3.',
    'Weigh 4 vs 4 first ({1,2,3,4} vs {5,6,7,8}). If balanced, {9,10,11,12} holds the fake: weigh {9,10,11} vs 3 known-good coins {1,2,3}, then 1 vs 1. If unbalanced (say Left down -> 1..4 are H-suspects, 5..8 are L-suspects), rotate/swap in Weighing 2: {1,2,5} vs {3,6,9(good)} so each of the 3 outcomes leaves <= 3 signed hypotheses for Weighing 3.',
    array[
      '4 vs 4',
      'four vs four',
      'rotate'
    ]::text[],
    array[
      'Count hypotheses after Weighing 1! There are 24 hypotheses total, and Weighing 2 + Weighing 3 have only 3^2 = 9 outcomes left. Why does 6 vs 6 IMMEDIATELY fail? (If Left sinks, all 12 hypotheses {6 Heavy, 6 Light} survive: 12 > 9!)',
      'Start with 4 vs 4 ({1,2,3,4} vs {5,6,7,8})! Each of the 3 outcomes (Left sinks, Balanced, Right sinks) leaves AT MOST 8 hypotheses <= 9! Handle the Balanced branch ({9,10,11,12} -> 8 hypotheses) first using your newly certified genuine coins {1..8}!',
      'For the Unbalanced branch (say {1,2,3,4} sinks -> 1..4 are Heavy-only suspects [4H] and 5..8 are Light-only suspects [4L]), design Weighing 2 by MIXING H-suspects and L-suspects across both pans: try {1H, 2H, 5L} vs {3H, 6L, 9(Genuine)}, leaving {4H, 7L, 8L} off!'
    ]::text[],
    E'**Complete 3-Weighing Decision Tree (`24 <= 27 = 3^3`):**\n\n**Weighing 1:** Compare **`{1, 2, 3, 4}` (Left) vs `{5, 6, 7, 8}` (Right)**, leaving `{9, 10, 11, 12}` aside.\n\n---\n### Branch A — Weighing 1 **Balances**:\nCoins `1..8` are now **certified Genuine (`G`)**; `{9, 10, 11, 12}` hold 8 hypotheses.\n- **Weighing 2:** Compare **`{9, 10, 11}` vs `{1G, 2G, 3G}`**.\n  - **Balances** → `12` is counterfeit! **Weighing 3:** `12 vs 1G` tells `12H` (sinks) or `12L` (rises). *(Note: if `12` balanced `1G`, no fake exists, which is excluded.)*\n  - **`{9, 10, 11}` sinks** → one of `{9, 10, 11}` is **Heavy** (3 hypotheses)! **Weighing 3:** `9 vs 10` (sinking pan = Heavy; balanced = `11H`).\n  - **`{9, 10, 11}` rises** → one of `{9, 10, 11}` is **Light** (3 hypotheses)! **Weighing 3:** `9 vs 10` (rising pan = Light; balanced = `11L`).\n\n---\n### Branch B — Left Pan `{1, 2, 3, 4}` **Sinks** *(Right-sinks is symmetric)*:\nNow `{9..12}` are Genuine (`G`), `{1, 2, 3, 4}` can only be **Heavy (`H`)**, and `{5, 6, 7, 8}` can only be **Light (`L`)** (8 signed hypotheses).\n- **Weighing 2 (Swap & Rotate):** Compare **`{1H, 2H, 5L}` (Left) vs `{3H, 6L, 9G}` (Right)**, leaving `{4H, 7L, 8L}` off:\n  1. **Left sinks** → Consistent only with **`{1H, 2H, 6L}`** (3 hypotheses)!\n     - **Weighing 3:** `1H vs 2H` → Left sinks = `1H`, Right sinks = `2H`, Balanced = `6L`.\n  2. **Right sinks** → Consistent only with **`{3H, 5L}`** (2 hypotheses)!\n     - **Weighing 3:** `3H vs 9G` → Left sinks = `3H`, Balanced = `5L`.\n  3. **Balances** → Consistent only with **`{4H, 7L, 8L}`** (3 hypotheses)!\n     - **Weighing 3:** `7L vs 8L` → Left rises = `7L`, Right rises = `8L`, Balanced = `4H`.',
    35,
    array['eight-balls-balance-puzzle', 'four-weights-forty-kilograms-bachet', 'three-gods-ja-da-oracle']::text[],
    array['balance-scale', 'information-theory', 'decision-tree', 'expert-deduction']::text[],
    'weighing_scale'::public.logic_puzzle_workspace_type,
    E'Coins: C1 C2 C3 C4 | C5 C6 C7 C8 | C9 C10 C11 C12   (24 signed hypotheses <= 3^3 = 27)',
    '{"items": ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10", "C11", "C12"], "maxWeighings": 3}'::jsonb
  ),

  -- =========================================================================
  -- 7. PROBABILITY AND DECISION MAKING
  -- =========================================================================
  (
    'probability-and-decision-making',
    'three-door-host-switch-strategy',
    'The Three-Door Host Switch Puzzle (Monty Hall)',
    'Prove why switching doors doubles your winning probability when an informed host opens a losing door.',
    E'On a game show you face **three closed doors**: behind **one** door is a prize car, and behind the **other two** doors are goats (placed uniformly at random).\n\n1. You pick **Door 1** (without opening it).\n2. The host — who **knows** where the car is and is required by the rules to **always open one of the other two doors that hides a goat** (choosing uniformly if both hide goats) — opens **Door 3**, revealing a goat.\n3. The host offers you a choice: **Stay** with Door 1, or **Switch** to Door 2.\n\nShould you **Stay**, **Switch**, or does it make no difference? State the exact winning probabilities of Staying and Switching and justify why the two remaining closed doors are **not** 50–50.',
    'beginner'::public.logic_puzzle_difficulty,
    'probability',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Conditional Probability Classic (Adapted)',
    null,
    array[
      'The prize starts uniformly behind Door 1, 2, or 3 (1/3 each).',
      'The host KNOWS the prize location, NEVER opens your initially chosen door, and NEVER opens the prize door.',
      'If your initial door holds the prize, the host picks uniformly (1/2, 1/2) between the two goat doors.'
    ]::text[],
    'Optimal action (Switch or Stay) and exact probabilities P(win | Stay) and P(win | Switch).',
    'Switch! Staying wins with probability 1/3; Switching wins with probability 2/3.',
    array[
      'switch, 2/3',
      '2/3',
      'switch 2/3'
    ]::text[],
    array[
      'How often does your initial guess (Door 1) already hold the car, and does the host''s guaranteed ability to reveal a goat among {Door 2, Door 3} ever change whether Door 1 holds the car?',
      'Whenever your initial pick (Door 1) was a GOAT (which happens 2/3 of the time!), the other two doors contain {1 Car, 1 Goat}—and the host is FORCED to reveal that remaining goat, concentrating the entire 2/3 probability onto the lone unopened door!',
      'To build intuition instantly, imagine 100 doors: you pick 1 door (1/100), and the informed host opens 98 goat doors!'
    ]::text[],
    E'**Optimal Strategy: Switch (`P(Win | Switch) = 2/3` vs `P(Win | Stay) = 1/3`).**\n\n**Case Enumeration (Symmetric over which goat door opens):**\n- **Car behind Door 1 (`1/3`):** Host opens a goat door (`2` or `3`). Staying **wins**; Switching **loses**.\n- **Car behind Door 2 (`1/3`):** Host *cannot* open Door 1 (yours) or Door 2 (car), so host is **forced** to open Door 3. Switching to Door 2 **wins**!\n- **Car behind Door 3 (`1/3`):** Host is **forced** to open Door 2. Switching to Door 3 **wins**!\n\nIn **2 out of 3** equally likely initial placements, switching wins (`2/3`).\n\n**Bayes'' Theorem check (given specifically Door 3 opened):**\n- `P(Host opens 3 | Car = 1) = 1/2`\n- `P(Host opens 3 | Car = 2) = 1`\n- `P(Host opens 3 | Car = 3) = 0`\nThus `P(Car = 2 | Host opens 3) = (1 × 1/3) / (1/2 × 1/3 + 1 × 1/3 + 0) = (1/3) / (1/2) = 2/3`.',
    10,
    array['two-children-conditional-probability', 'hundred-passengers-lost-boarding-pass']::text[],
    array['conditional-probability', 'bayes-theorem', 'decision-making']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'[Door 1: Your Pick (1/3)]   |   [Door 2: Closed]   [Door 3: Goat Revealed] (Combined 2/3)',
    '{}'::jsonb
  ),
  (
    'probability-and-decision-making',
    'two-children-conditional-probability',
    'The Two-Children Sample Space Puzzle',
    'Contrast "at least one child is a girl" against "the older child is a girl" by conditioning on precise sample spaces.',
    E'Assume every child is independently and equally likely (`1/2`, `1/2`) to be a Boy (`B`) or a Girl (`G`), with distinct ages (older child listed first).\n\nCompare two scenarios for a randomly chosen **two-child family**:\n- **Scenario A:** You ask the parent, *"Is at least one of your two children a girl?"* and they truthfully answer **"Yes."** What is the probability that **both** children are girls?\n- **Scenario B:** You knock on the door, and the parent says, *"My **older** child is a girl."* What is the probability that **both** children are girls?\n\nGive the exact fraction for **Scenario A** and **Scenario B**, and explain why the two answers differ.',
    'intermediate'::public.logic_puzzle_difficulty,
    'probability',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Conditional Probability Classic (Adapted)',
    null,
    array[
      'Each birth is independent with P(Boy) = P(Girl) = 1/2.',
      'In Scenario A, you directly asked the binary question "Is at least one child a girl?" (not observing a random child at the park).'
    ]::text[],
    'Fraction for Scenario A and fraction for Scenario B (e.g., A = ..., B = ...).',
    'Scenario A = 1/3; Scenario B = 1/2.',
    array[
      '1/3 and 1/2',
      'a = 1/3, b = 1/2',
      '1/3, 1/2'
    ]::text[],
    array[
      'Write out all 4 equally likely ordered outcomes (Older, Younger): {(B, B), (B, G), (G, B), (G, G)}, each having prior probability 1/4.',
      'In Scenario A ("at least one is a girl"), ONLY (B, B) is ruled out—how many equally likely outcomes survive?',
      'In Scenario B ("the OLDER child is a girl"), BOTH (B, B) and (B, G) are ruled out!'
    ]::text[],
    E'**Answers: Scenario A = `1/3`, Scenario B = `1/2`.**\n\nStart from the 4 equally likely ordered pairs `(Older, Younger)`, each with probability `1/4`:\n`Ω = { (B, B), (B, G), (G, B), (G, G) }`.\n\n1. **Scenario A (*"At least one is a girl"*):**\n   - Conditioned event `E_A = { (B, G), (G, B), (G, G) }` (3 equally likely outcomes).\n   - Only `(G, G)` has two girls → **`P(GG | E_A) = 1 / 3`**.\n\n2. **Scenario B (*"The older child is a girl"*):**\n   - Conditioned event `E_B = { (G, B), (G, G) }` (2 equally likely outcomes).\n   - Therefore **`P(GG | E_B) = 1 / 2`**.\n\n**Why they differ:** Specifying *which* child is a girl eliminates `(B, G)` in addition to `(B, B)`, shrinking the conditioned sample space from 3 outcomes to 2.',
    15,
    array['three-door-host-switch-strategy', 'hundred-passengers-lost-boarding-pass']::text[],
    array['sample-space', 'conditional-probability', 'conditioning-fallacy']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Sample space (Older, Younger):   (B, B) [1/4]   |   (B, G) [1/4]   |   (G, B) [1/4]   |   (G, G) [1/4]',
    '{}'::jsonb
  ),
  (
    'probability-and-decision-making',
    'hundred-passengers-lost-boarding-pass',
    '100 Passengers and One Lost Boarding Pass',
    'Use symmetry between the first and last seat to bypass an explosive chain of displaced passengers.',
    E'An airliner has **100 seats** numbered `1` through `100`, and **100 passengers** numbered `1` through `100` (where Passenger `k` is assigned Seat `k`), waiting in line to board in order `1, 2, …, 100`.\n\n- **Passenger 1** lost their boarding pass and sits in one of the 100 seats chosen **uniformly at random**.\n- Every subsequent **Passenger `k` (`2 <= k <= 99`)** checks their own assigned Seat `k`:\n  - If Seat `k` is **empty**, they sit in Seat `k`.\n  - If Seat `k` is **occupied**, they pick uniformly at random among all currently empty seats.\n\nWhen **Passenger 100** finally boards, only one empty seat remains.\n\nWhat is the exact probability that **Passenger 100 sits in their own assigned Seat 100**?',
    'advanced'::public.logic_puzzle_difficulty,
    'probability',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Quant Interview Classic (Adapted)',
    null,
    array[
      '100 seats, 100 passengers boarding sequentially 1..100.',
      'Only displaced passengers choose randomly; non-displaced passengers deterministically take their own seat.'
    ]::text[],
    'Exact probability as a fraction, decimal, or percentage.',
    '1/2 (50% or 0.5)',
    array['1/2', '0.5', '50%', '50 percent']::text[],
    array[
      'Try tiny planes first: N = 2 seats -> 1/2; N = 3 seats -> calculate it by hand and notice it is ALSO 1/2! Why is the answer independent of N?',
      'Which ONLY TWO seats in the entire airplane can possibly remain empty when Passenger 100 boards? Think about Seat 2..99: could Seat 42 EVER be left empty for Passenger 100?',
      'Seat k (for 2 <= k <= 99) can NEVER remain empty when Passenger 100 boards, because if it had still been empty when Passenger k boarded, Passenger k would have SAT in it! Compare the symmetry between Seat 1 and Seat 100 at every random choice!'
    ]::text[],
    E'**Answer: `1 / 2` (50%) — for ANY `N >= 2`!**\n\n**Proof by Symmetry Between Seat 1 and Seat 100:**\n1. **Which seats can ever be the last seat left for Passenger 100?**\n   For any intermediate seat `k ∈ {2, …, 99}`, if Seat `k` is still open when Passenger `k` boards, Passenger `k` deterministically sits in Seat `k`. Therefore, when Passenger 100 boards, the single remaining empty seat **can ONLY be either Seat 1 or Seat 100**!\n\n2. **Stopping time & perfect symmetry:**\n   - The chain of displacements ends the very first moment *any* displaced passenger (including Passenger 1) chooses either **Seat 1** (closing the cycle → Seat 100 stays free for Passenger 100!) or **Seat 100** (taking Seat 100 → Seat 1 is left for Passenger 100!).\n   - At **every single random choice** made by any displaced passenger while both Seat 1 and Seat 100 are still unoccupied, **Seat 1 and Seat 100 have the exact same uniform probability** of being picked!\n   - Neither Seat 1 nor Seat 100 is ever preferred over the other before one of them is chosen.\n\nTherefore, Seat 1 is claimed before Seat 100 with probability **exactly `1 / 2`**.',
    20,
    array['hundred-prisoners-cycle-strategy', 'three-door-host-switch-strategy']::text[],
    array['symmetry', 'markov-stopping', 'quant-interview', 'probability']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Seats: [Seat 1 (Symmetric Anchor)]   [Seats 2..99: taken on arrival if free]   [Seat 100 (Symmetric Anchor)]',
    '{}'::jsonb
  ),
  (
    'probability-and-decision-making',
    'hundred-prisoners-cycle-strategy',
    'The 100 Prisoners Problem (Permutation Cycle Strategy)',
    'Boost 100 prisoners'' joint survival probability from (1/2)^100 to over 31% without any communication during the trial.',
    E'A prison director offers **100 prisoners** (numbered `1` to `100`) a chance at freedom. Inside a room is a cupboard with **100 closed drawers** (labeled `1` to `100`), containing a uniformly random permutation of the numbers `1` through `100` (one slip per drawer).\n\nOne by one, each prisoner enters the room alone, may open **at most 50 drawers** to find **their own number**, and must leave the room in the exact state they found it. **No communication of any kind is possible after the first prisoner enters** (though the prisoners may agree on a strategy beforehand).\n\n- If **all 100 prisoners** find their own number, everyone goes free.\n- If **even one prisoner** fails, all 100 lose.\n\nIf every prisoner picks 50 random drawers independently, their joint survival chance is `(1/2)^100 ≈ 0.0000000000000000000000000000008`.\n\nWhat deterministic search strategy boosts their **joint** survival probability above **31%**, and why does it correlate their fates?',
    'expert'::public.logic_puzzle_difficulty,
    'probability',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Peter Bro Miltersen / Anna Gal Classic (2003, Adapted)',
    null,
    array[
      'The slip placement is a uniformly random permutation of {1..100}.',
      'Drawers cannot be reordered, marked, or left open between prisoners.',
      'Each prisoner may inspect up to 50 drawers adaptively (choosing the next drawer based on slips already seen).'
    ]::text[],
    'Describe the pointer-following strategy and the permutation condition (and approximate probability ~31.18%) under which ALL 100 prisoners succeed simultaneously.',
    'Pointer/cycle-following strategy: Prisoner k opens Drawer k first; if it holds slip x != k, next open Drawer x, repeating along the cycle. Everyone succeeds iff the random permutation has NO cycle longer than 50, which has probability 1 - (1/51 + 1/52 + ... + 1/100) ≈ 31.18%.',
    array[
      'cycle',
      'follow the cycle',
      'pointer',
      '31%'
    ]::text[],
    array[
      'Independent choices multiply 100 factors of 1/2. To survive jointly, the prisoners'' fates must become POSITIVELY CORRELATED through the structure of the single underlying permutation!',
      'Treat the 100 drawers and 100 slips as a bijection pi: {1..100} -> {1..100}. Every permutation decomposes uniquely into disjoint directed CYCLES!',
      'If Prisoner k starts by opening Drawer k, reads slip x = pi(k), then opens Drawer x, then pi(x), ..., they are guaranteed to traverse the unique cycle containing k! When does EVERY prisoner reach their own number within 50 steps?'
    ]::text[],
    E'**The Cycle-Following Strategy (`≈ 31.18%` Joint Survival!):**\n\n**1. Protocol for Prisoner `k`:**\n- Open **Drawer `k`** first.\n- If the slip inside shows `k`, stop (success!).\n- Otherwise, if the slip shows `x`, next open **Drawer `x`**, and repeat (`k → π(k) → π(π(k)) → …`) for up to 50 steps.\n\n**2. Why It Works (Cycle Decomposition):**\n- Because `π` is a bijection on `{1..100}`, `π` partitions `{1..100}` into disjoint cycles. Drawer `k` belongs to the exact same cycle as the drawer holding slip `k` (namely `π⁻¹(k)`, the last drawer before returning to `k`).\n- Therefore, Prisoner `k` finds slip `k` within 50 steps **if and only if the cycle containing `k` has length `<= 50`**.\n- Consequently, **ALL 100 prisoners succeed simultaneously** if and only if the permutation `π` contains **no cycle of length `L > 50`**!\n\n**3. Exact Probability Calculation:**\n- At most *one* cycle of length `L ∈ {51, …, 100}` can exist in a 100-element permutation (disjoint events!).\n- For each `L > 50`, the number of permutations containing an `L`-cycle is:\n  `C(100, L) × (L - 1)! × (100 - L)! = 100! / L`.\n- Dividing by `100!`, the probability of having a cycle of length `L` is astonishingly simple: **`1 / L`**!\n- Thus:\n  `P(All 100 Survive) = 1 - (1/51 + 1/52 + … + 1/100) = 1 - (H_100 - H_50) ≈ 1 - ln(2) ≈ 0.3118` (**31.18%**).',
    35,
    array['hat-color-deduction-line', 'hundred-passengers-lost-boarding-pass']::text[],
    array['permutations', 'cycle-decomposition', 'harmonic-series', 'expert-probability']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Drawer k  --contains-->  Slip pi(k)  --open-->  Drawer pi(k)  ...  -->  Slip k  (Cycle length <= 50)',
    '{}'::jsonb
  ),

  -- =========================================================================
  -- 8. VISUAL AND SPATIAL REASONING
  -- =========================================================================
  (
    'visual-and-spatial-reasoning',
    'nine-dots-four-straight-lines',
    'Nine Dots and Four Straight Lines',
    'Connect a 3×3 grid of nine dots using four continuous straight line segments without lifting your pen.',
    E'Nine dots are arranged in a uniform **3 × 3 square grid**:\n\n`•   •   •`\n`•   •   •`\n`•   •   •`\n\nDraw **at most 4 straight line segments**, connected end-to-end **without lifting your pen from the paper**, that pass through **all 9 dots**.',
    'beginner'::public.logic_puzzle_difficulty,
    'spatial',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Classic Spatial & Lateral Puzzle (Adapted)',
    null,
    array[
      'The paper is flat (no folding or tearing the sheet).',
      'Dots are treated as mathematical points (no super-thick paintbrush trick).',
      'You must not lift the pen between the 4 straight segments.'
    ]::text[],
    'Describe the 5 vertices (coordinates from (0,0) bottom-left to (2,2) top-right, including any extended vertices) of the 4 connected segments.',
    'Extend the lines BEYOND the 3x3 bounding box! For example: (0,0) -> (0,3) [past top-left] -> (3,0) [past bottom-right, crossing (1,2) and (2,1)] -> (0,0) [along bottom row] -> (2,2) [main diagonal through center].',
    array[
      'extend outside',
      'outside the box',
      'beyond the grid',
      '(0,3)'
    ]::text[],
    array[
      'If every turning point stays inside or on the 3×3 square boundary, 4 connected segments can pass through at most 8 dots.',
      'Where in the rules does it say your turning vertices must stay inside the 3×3 square? (This puzzle is the literal origin of the phrase "thinking outside the box"!)',
      'Extend Line 1 one unit ABOVE the top row (to (0,3)) and Line 2 one unit RIGHT of the right column (to (3,0)) so the diagonal slant passes through both (1,2) and (2,1)!'
    ]::text[],
    E'**Key Insight — Extend Turning Vertices Outside the `3 × 3` Bounding Box:**\n\nLabel the 9 dots `(x, y)` for `x ∈ {0, 1, 2}, y ∈ {0, 1, 2}`:\n1. **Segment 1:** Start at **`(2, 2)`** (top-right)? Or even simpler, start at **`(2, 0)` →? Let''s trace `(0, 0) → (0, 3) → (3, 0) → (0, 0) → (2, 2)`** and verify all 9 dots!\n   - **Line 1: `(0, 0) → (0, 3)`** passes through `(0, 0), (0, 1), (0, 2)` *(entire left column: 3 dots)* and overshoots one unit above `(0, 2)`.\n   - **Line 2: `(0, 3) → (3, 0)`** has equation `x + y = 3`, passing through **`(1, 2)`** and **`(2, 1)`** *(2 more dots = 5)* and overshooting one unit right of `(2, 0)`.\n   - **Line 3: `(3, 0) → (0, 0)`** runs horizontally along `y = 0`, passing through **`(2, 0)`** and **`(1, 0)`** *(2 more dots = 7)* back to `(0, 0)`.\n   - **Line 4: `(0, 0) → (2, 2)`** runs along the main diagonal `y = x`, passing through **`(1, 1)`** and **`(2, 2)`** *(final 2 dots = all 9 dots)*!',
    10,
    array['elevator-rider-rainy-days', 'spider-and-fly-cube-shortest-path']::text[],
    array['spatial-reasoning', 'outside-the-box', 'geometry']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'(0,2) •    (1,2) •    (2,2) •\n\n(0,1) •    (1,1) •    (2,1) •\n\n(0,0) •    (1,0) •    (2,0) •',
    '{}'::jsonb
  ),
  (
    'visual-and-spatial-reasoning',
    'mutilated-chessboard-domino-tiling',
    'The Mutilated Chessboard and 31 Dominoes',
    'Determine with a one-line coloring invariant whether an 8×8 board missing two opposite corners can be tiled by 2×1 dominoes.',
    E'Take a standard **8 × 8 chessboard** (`64` squares) and remove **two diagonally opposite corner squares** (for instance, the bottom-left corner `a1` and the top-right corner `h8`), leaving **`62` squares**.\n\nYou have **`31` dominoes**, each sized **`2 × 1`** so that each domino covers **two orthogonally adjacent squares**.\n\nCan the remaining 62 squares be **completely tiled** by the 31 dominoes without overlapping or hanging off the board? Prove your answer rigorously.',
    'intermediate'::public.logic_puzzle_difficulty,
    'spatial',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Max Black / Martin Gardner Classic (Adapted)',
    null,
    array[
      'Dominoes may be placed horizontally or vertically, never diagonally, and cannot be cut.',
      'The two removed corners are diagonally opposite (e.g., a1 and h8).'
    ]::text[],
    'Yes or No, together with the invariant proof.',
    'No (Impossible) — two diagonally opposite corners on an 8x8 chessboard have the SAME color, leaving 32 squares of one color and 30 of the other, whereas every 2x1 domino must cover 1 Black and 1 White square (requiring 31 and 31).',
    array[
      'no',
      'impossible'
    ]::text[],
    array[
      'Do not try brute-force tiling cases! Look at the alternating Black/White coloring of a standard chessboard.',
      'What does ANY single 2×1 domino always cover in terms of square colors?',
      'Check the colors of two diagonally opposite corners (like a1 at (1,1) and h8 at (8,8), where coordinate sums 1+1=2 and 8+8=16 are BOTH even)!'
    ]::text[],
    E'**Answer: Impossible (`No`).**\n\n**Coloring Invariant Proof:**\n1. On a standard `8 × 8` chessboard, there are **`32` Black** squares and **`32` White** squares (colored by parity of `row + col`).\n2. Diagonally opposite corners `(1, 1)` and `(8, 8)` have coordinate sums `1 + 1 = 2` (even) and `8 + 8 = 16` (even) — meaning **both removed corners have the SAME color**!\n3. Removing them leaves **`30` squares of one color and `32` squares of the other color**.\n4. Every `2 × 1` domino covers two orthogonally adjacent squares, which always have **opposite parities (`1 Black + 1 White`)**. Thus any 31 non-overlapping dominoes *must* cover **`31` Black and `31` White** squares (`31 != 30` and `31 != 32`).\n\nHence no tiling can ever exist.',
    15,
    array['knight-tour-opposite-corners-parity', 'blindfolded-ten-heads-coin-split']::text[],
    array['coloring-invariant', 'parity', 'impossibility-proof', 'chessboard']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'[X] [W] [B] [W] [B] [W] [B] [W]\n... 62 remaining squares ...\n[W] [B] [W] [B] [W] [B] [W] [X]',
    '{}'::jsonb
  ),
  (
    'visual-and-spatial-reasoning',
    'spider-and-fly-cube-shortest-path',
    'Shortest Surface Path Across a Unit Cube',
    'Unfold adjacent faces of a 3D unit cube into a 2D net to compute the exact shortest surface crawl between opposite corners.',
    E'An ant sits at vertex **`A = (0, 0, 0)`** of a solid **`1 × 1 × 1` wooden cube** and wants to crawl along the **outer surface** of the cube to the opposite corner **`B = (1, 1, 1)`** (the ant cannot tunnel through the solid interior).\n\nWhat is the **exact length** of the shortest path along the cube''s surface from `A` to `B`, and where does that path cross an edge?',
    'intermediate'::public.logic_puzzle_difficulty,
    'spatial',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Dudeney Geometric Classic (Adapted)',
    null,
    array[
      'The cube has side length 1, and travel is restricted to the 6 outer faces/edges.',
      'Walking along two edges and a face diagonal gives 1 + sqrt(2) ≈ 2.414—can you do strictly better?'
    ]::text[],
    'Exact radical expression (and approximate decimal) for the shortest distance.',
    'sqrt(5) (approximately 2.236), achieved by unfolding two adjacent faces into a 2x1 rectangle and walking the straight diagonal crossing the shared edge''s midpoint.',
    array[
      'sqrt(5)',
      '√5',
      '2.236',
      'square root of 5'
    ]::text[],
    array[
      'Walking along an edge (length 1) plus a face diagonal (sqrt(2)) gives 1 + sqrt(2) ≈ 2.414. Is bending at a cube vertex actually shortest on a polyhedral surface?',
      'Unfold (flatten) two adjacent faces of the cube—say the bottom face and the front/right face—into a single flat 2D plane!',
      'In the unfolded 2D net, those two unit squares form a 2 × 1 rectangle with A = (0, 0) at one corner and B = (2, 1) at the opposite corner!'
    ]::text[],
    E'**Answer: `√5 ≈ 2.236` units.**\n\n**Proof by Planar Net Unfolding:**\n1. Any shortest path (geodesic) across polyhedral faces unfolds into a **straight line segment** when the traversed faces are flattened into a common plane.\n2. Unfold two adjacent faces connecting `(0, 0, 0)` to `(1, 1, 1)` (for example, the bottom face `z = 0` and the side face `x = 1`) into a flat **`2 × 1` rectangle**:\n   - Start `A` sits at `(0, 0)`.\n   - Target `B` sits at `(2, 1)`.\n3. By the Pythagorean theorem, the straight diagonal across the `2 × 1` rectangle has length:\n   **`√(2^2 + 1^2) = √5 ≈ 2.236`** (strictly shorter than `1 + √2 ≈ 2.414`!).\n4. By symmetry across the cube''s 6 edges separating the `A`-faces from the `B`-faces, there are **6 tied shortest paths**, each crossing the **midpoint** of a middle edge.',
    15,
    array['nine-dots-four-straight-lines', 'knight-tour-opposite-corners-parity']::text[],
    array['3d-unfolding', 'geodesic', 'geometry', 'spatial-visualization']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Unfolded 2x1 Net:\n+--------+--------+ B (2,1)\n| Face 1 | Face 2 |\n+--------+--------+\nA (0,0)',
    '{}'::jsonb
  ),
  (
    'visual-and-spatial-reasoning',
    'knight-tour-opposite-corners-parity',
    'Knight''s Tour From a1 to h8 Parity Test',
    'Decide whether a chess knight can start at bottom-left corner a1, visit all 64 squares exactly once, and finish on top-right corner h8.',
    E'On a standard **8 × 8 chessboard**, a **knight** begins on the bottom-left corner square **`a1`**. Recall that a chess knight always jumps in an "`L`" shape: `2` squares in one orthogonal direction and `1` square in a perpendicular direction.\n\nIs it possible for the knight to perform an open **Hamiltonian tour** that visits **every one of the 64 squares exactly once** and finishes its final move on the diagonally opposite top-right corner **`h8`**?\n\nState **Yes** or **No** and give a rigorous proof.',
    'advanced'::public.logic_puzzle_difficulty,
    'spatial',
    'adapted_classic'::public.logic_puzzle_provenance,
    'Chessboard Graph Parity Classic (Adapted)',
    null,
    array[
      'Standard 8x8 chessboard; standard chess knight L-move ((+-1, +-2) or (+-2, +-1)).',
      'Visiting all 64 squares once starting at Square #1 (a1) requires exactly 63 knight moves to land on Square #64.'
    ]::text[],
    'Yes or No, plus the parity/bipartite-graph argument.',
    'No (Impossible) — every knight move toggles square color (changes x + y by +-1 or +-3, always odd). Visiting 64 squares takes 63 moves (an odd number), so Square #64 must have the OPPOSITE color of a1, whereas a1 and h8 have the SAME color.',
    array[
      'no',
      'impossible'
    ]::text[],
    array[
      'How many knight moves does it take to visit 64 squares starting on Square #1 (a1) and ending on Square #64?',
      '64 squares require 63 moves! Now examine how a knight''s L-move (+-1, +-2) changes the square color (or coordinate parity x + y mod 2) on EVERY single jump!',
      'Every knight move changes x + y by an ODD amount (+-1 or +-3), so the knight strictly alternates Black -> White -> Black! After 63 (odd!) moves from Dark square a1, what color MUST Square #64 be—and what color is h8?'
    ]::text[],
    E'**Answer: Impossible (`No`).**\n\n**Bipartite Graph / Parity Proof:**\n1. Label squares `(x, y)` for `1 <= x, y <= 8`. A square''s chessboard color is determined by `(x + y) mod 2` (`a1 = (1, 1)` is Dark since `1 + 1 = 2` is even).\n2. Every legal knight move adds `(±1, ±2)` or `(±2, ±1)`, changing `x + y` by `±3` or `±1` — **always an ODD change**! Thus **every knight move switches square color** (Dark ↔ Light).\n3. Visiting all `64` squares once starting at Move `0` (`a1`, Dark) requires **`63` moves** (an **odd** number of color switches).\n4. Therefore, any 64-square knight''s path starting at Dark square `a1` **must end on a Light square**.\n5. However, `h8 = (8, 8)` has `8 + 8 = 16` (even), so **`h8` is ALSO a Dark square**! Hence no tour from `a1` can ever terminate at `h8`.',
    20,
    array['mutilated-chessboard-domino-tiling', 'spider-and-fly-cube-shortest-path']::text[],
    array['bipartite-graph', 'parity', 'chessboard', 'impossibility-proof']::text[],
    'none'::public.logic_puzzle_workspace_type,
    E'Start: a1 = (1,1) [Dark]  --- 63 color-alternating jumps --->  End: h8 = (8,8) [Dark?]',
    '{}'::jsonb
  )
)
insert into public.logic_puzzles (
  user_tracker_id,
  primary_category_id,
  slug,
  title,
  summary,
  statement,
  difficulty,
  puzzle_type,
  provenance,
  source_platform,
  source_url,
  constraints_assumptions,
  expected_answer_format,
  canonical_answer,
  accepted_answers,
  hints,
  solution_explanation,
  estimated_minutes,
  related_puzzle_slugs,
  tags,
  workspace_type,
  visual_prompt,
  workspace_config
)
select
  null,
  category.id,
  seed.slug,
  seed.title,
  seed.summary,
  seed.statement,
  seed.difficulty,
  seed.puzzle_type,
  seed.provenance,
  seed.source_platform,
  seed.source_url,
  seed.constraints_assumptions,
  seed.expected_answer_format,
  seed.canonical_answer,
  seed.accepted_answers,
  seed.hints,
  seed.solution_explanation,
  seed.estimated_minutes,
  seed.related_puzzle_slugs,
  seed.tags,
  seed.workspace_type,
  seed.visual_prompt,
  seed.workspace_config
from seed
join public.logic_puzzle_categories category
  on category.slug = seed.primary_category_slug
  and category.user_tracker_id is null
on conflict (slug) where user_tracker_id is null do update
set primary_category_id = excluded.primary_category_id,
    title = excluded.title,
    summary = excluded.summary,
    statement = excluded.statement,
    difficulty = excluded.difficulty,
    puzzle_type = excluded.puzzle_type,
    provenance = excluded.provenance,
    source_platform = excluded.source_platform,
    source_url = excluded.source_url,
    constraints_assumptions = excluded.constraints_assumptions,
    expected_answer_format = excluded.expected_answer_format,
    canonical_answer = excluded.canonical_answer,
    accepted_answers = excluded.accepted_answers,
    hints = excluded.hints,
    solution_explanation = excluded.solution_explanation,
    estimated_minutes = excluded.estimated_minutes,
    related_puzzle_slugs = excluded.related_puzzle_slugs,
    tags = excluded.tags,
    workspace_type = excluded.workspace_type,
    visual_prompt = excluded.visual_prompt,
    workspace_config = excluded.workspace_config;

-- ---------------------------------------------------------------------------
-- Fix up two small puzzle-clue tightness details idempotently so every
-- arrangement puzzle has a 100% unique solution!
-- ---------------------------------------------------------------------------

-- 1) In four-friends-circular-seating, add the disambiguating detail on Cleo's
--    drink so all 4 drinks (not just Aria/Dev) are 100% uniquely pinned.
update public.logic_puzzles
set statement = E'Four colleagues — **Aria**, **Ben**, **Cleo**, and **Dev** — sit evenly spaced at the **North**, **East**, **South**, and **West** seats around a circular table, all facing inward toward the center. Each orders a different beverage: **Tea**, **Coffee**, **Matcha**, and **Juice**.\n\nUse the clues below to determine every person''s seat and drink:\n1. **Aria** sits at the **North** seat and does not drink Coffee or Juice.\n2. The person drinking **Coffee** sits immediately to **Aria''s left** (remember: everyone faces the center of the table!).\n3. **Ben** sits directly **opposite** the person who ordered **Matcha**.\n4. **Cleo** sits at the **West** seat and prefers **Tea** over Juice, while **Dev** does not drink Juice.\n\nWho sits **opposite Aria**, and what beverage did each colleague order?',
    canonical_answer = 'Ben sits opposite Aria (South) with Juice; Aria = North / Matcha, Dev = East / Coffee, Ben = South / Juice, Cleo = West / Tea.',
    solution_explanation = E'**Unique Assignment:**\n- **Aria:** North — **Matcha**\n- **Dev:** East — **Coffee**\n- **Ben:** South (opposite Aria) — **Juice**\n- **Cleo:** West — **Tea**\n\n**Step-by-Step Proof:**\n1. **Orientation:** Aria sits at **North** facing South (inward), so Aria''s left hand points **East** → **East = Coffee** (Clues 1 & 2). Cleo sits at **West** (Clue 4).\n2. **Place Ben & Dev in `{East, South}`:**\n   - Suppose Ben sat at **East** (Coffee). By Clue 3, Matcha would sit opposite at **West** (Cleo). Then `{Tea, Juice}` remain for `{Aria, Dev}`. Clue 1 forbids Aria = Juice, forcing **Dev = Juice** — contradicting Clue 4! Thus **Ben = South** (opposite Aria) and **Dev = East (Coffee)**.\n3. **Remaining drinks `{Matcha, Tea, Juice}`:**\n   - Since Ben is at **South**, Clue 3 places **Matcha** opposite Ben at **North (Aria)**.\n   - Between `{Cleo (West), Ben (South)}` and `{Tea, Juice}`, Clue 4 states Cleo prefers Tea over Juice → **Cleo = Tea** and **Ben = Juice**.'
where slug = 'four-friends-circular-seating'
  and user_tracker_id is null;

-- 2) In five-talks-conference-scheduling, add Clue 5 (Ethics is earlier than
--    Topology) so (L, E, T, P, A) is the single unique schedule.
update public.logic_puzzles
set statement = E'A symposium organizer must assign five distinct talks — **Acoustics (`A`)**, **Ethics (`E`)**, **Logic (`L`)**, **Probability (`P`)**, and **Topology (`T`)** — into five sequential time slots **Slot 1, Slot 2, Slot 3, Slot 4, and Slot 5** (one talk per slot).\n\nAll five constraints must hold:\n1. **Logic (`L`)** is scheduled strictly **earlier** than **Probability (`P`)**, and **Probability (`P`)** is strictly **earlier** than **Acoustics (`A`)** (`L < P < A`).\n2. **Topology (`T`)** is scheduled **exactly two slots after** **Logic (`L`)** (`slot(T) = slot(L) + 2`).\n3. **Ethics (`E`)** is **not** in Slot 1 and **not** in Slot 5.\n4. **Probability (`P`)** and **Ethics (`E`)** are **not** in adjacent slots (`|slot(P) - slot(E)| > 1`).\n5. **Ethics (`E`)** is scheduled earlier than **Topology (`T`)**.\n\nDetermine the **unique valid schedule** from Slot 1 to Slot 5.',
    solution_explanation = E'**Unique Schedule: `1: Logic, 2: Ethics, 3: Topology, 4: Probability, 5: Acoustics` (`L – E – T – P – A`).**\n\n**Proof of Uniqueness:**\n1. **Bound `slot(L)`:** By Clue 2 (`T = L + 2`), `L ∈ {1, 2, 3}`.\n   - `L = 3` forces `T = 5`, leaving only Slot 4 after `L` for both `P` and `A` (`L < P < A`). Impossible!\n   - `L = 2` forces `T = 4` and `P, A ∈ {3, 5}`, forcing `E = 1` — violating Clue 3 (`E != 1`). Impossible!\n2. **Fix `L = 1` and `T = 3`:**\n   - Clue 5 (`E < T = 3`) combined with Clue 3 (`E != 1`) uniquely forces **`slot(E) = 2`**!\n   - Remaining slots `{4, 5}` must hold `P < A` (Clue 1), giving **`slot(P) = 4`** (`|4 - 2| = 2 > 1`, satisfying Clue 4) and **`slot(A) = 5`**.'
where slug = 'five-talks-conference-scheduling'
  and user_tracker_id is null;

-- ---------------------------------------------------------------------------
-- Primary + cross-cutting category mappings
-- ---------------------------------------------------------------------------

-- Ensure every global puzzle is mapped to its primary category (sort_order = 0)
insert into public.logic_puzzle_category_mapping (puzzle_id, category_id, sort_order)
select
  puzzle.id,
  puzzle.primary_category_id,
  0
from public.logic_puzzles puzzle
where puzzle.user_tracker_id is null
on conflict (puzzle_id, category_id) do update
set sort_order = excluded.sort_order;

-- Add natural secondary category links without duplicating puzzle rows
insert into public.logic_puzzle_category_mapping (puzzle_id, category_id, sort_order)
select
  puzzle.id,
  category.id,
  1
from (
  values
    ('eight-balls-balance-puzzle', 'classic-logic-puzzles'),
    ('twelve-coins-three-weighings', 'classic-logic-puzzles'),
    ('water-jug-three-five-four-liters', 'classic-logic-puzzles'),
    ('hat-color-deduction-line', 'mathematical-reasoning'),
    ('ten-coin-bags-single-digital-weighing', 'weighing-and-measurement'),
    ('four-weights-forty-kilograms-bachet', 'mathematical-reasoning'),
    ('hundred-prisoners-cycle-strategy', 'mathematical-reasoning'),
    ('nine-dots-four-straight-lines', 'lateral-thinking'),
    ('mutilated-chessboard-domino-tiling', 'mathematical-reasoning'),
    ('cheryls-birthday-logic-puzzle', 'arrangement-and-constraint-puzzles')
) as extra(puzzle_slug, category_slug)
join public.logic_puzzles puzzle
  on puzzle.slug = extra.puzzle_slug
  and puzzle.user_tracker_id is null
join public.logic_puzzle_categories category
  on category.slug = extra.category_slug
  and category.user_tracker_id is null
on conflict (puzzle_id, category_id) do update
set sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Provenance source records
-- ---------------------------------------------------------------------------

insert into public.logic_puzzle_sources (
  puzzle_id,
  source_id,
  source_label,
  provenance,
  url,
  attribution_note,
  is_primary
)
select
  puzzle.id,
  case puzzle.provenance
    when 'independently_authored' then 'trackbase-original'
    else 'classic-recreational-logic'
  end,
  puzzle.source_platform,
  puzzle.provenance,
  puzzle.source_url,
  case puzzle.provenance
    when 'independently_authored' then
      'Independently authored for TrackBase with original clues, progressive hints, and verified unique deduction.'
    else
      'Adapted from public-domain recreational mathematics and classic interview folklore; problem text, hints, and explanation written independently for TrackBase.'
  end,
  true
from public.logic_puzzles puzzle
where puzzle.user_tracker_id is null
on conflict (puzzle_id, source_id, source_label) do update
set provenance = excluded.provenance,
    url = excluded.url,
    attribution_note = excluded.attribution_note,
    is_primary = excluded.is_primary;

-- ---------------------------------------------------------------------------
-- Duplicate & referential integrity guard
-- ---------------------------------------------------------------------------

do $$
declare
  duplicate_titles integer;
  total_seeded integer;
  broken_relations integer;
begin
  select count(*) into total_seeded
  from public.logic_puzzles
  where user_tracker_id is null;

  if total_seeded < 30 then
    raise exception 'Expected at least 30 seeded global logic puzzles, found %.', total_seeded;
  end if;

  select count(*) into duplicate_titles
  from (
    select lower(regexp_replace(title, '\s+', ' ', 'g'))
    from public.logic_puzzles
    where user_tracker_id is null
    group by lower(regexp_replace(title, '\s+', ' ', 'g'))
    having count(*) > 1
  ) dupes;

  if duplicate_titles > 0 then
    raise exception 'Logic puzzle seed contains % duplicate normalized title(s).', duplicate_titles;
  end if;

  select count(*) into broken_relations
  from public.logic_puzzles p
  cross join lateral unnest(p.related_puzzle_slugs) as rel_slug
  where p.user_tracker_id is null
    and not exists (
      select 1
      from public.logic_puzzles target
      where target.user_tracker_id is null
        and target.slug = rel_slug
        and target.id <> p.id
    );

  if broken_relations > 0 then
    raise exception 'Logic puzzle seed contains % broken related_puzzle_slugs reference(s).', broken_relations;
  end if;
end $$;
