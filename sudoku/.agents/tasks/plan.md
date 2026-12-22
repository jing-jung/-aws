# Implementation Plan

Greenfield, dependency-free web app. No build step, no tests (per request). Korean UI. Opens by double-clicking index.html, so use plain `<script src="script.js">` (no ES modules; they fail on file://).

## Design decisions
- Plain HTML/CSS/JS in three files. Rationale: matches "no build step"; classic script works from file://.
- Unique-solution check: a backtracking solver that counts solutions and stops at 2. Rationale: simple and fast enough for 9x9 with MRV heuristic.
- Undo via a history stack of per-action cell snapshots. Rationale: small state, easy to reverse exactly.
- Render by rebuilding cell classes/content from state on every change (`render()`). Rationale: 81 cells is cheap, avoids sync bugs.

## File structure
- `index.html`: header (title 스도쿠, difficulty `<select>` 쉬움/보통/어려움, 새 게임 button), status bar (timer, 실수 n/…, 힌트 n), `#board` container (81 cells generated in JS), controls row (되돌리기, 지우기, 메모 toggle, 힌트), number pad 1-9, completion overlay/message (`#message`, hidden by default). `lang="ko"`, viewport meta.
- `style.css`: CSS variables, `.board` as 9x9 CSS grid with `aspect-ratio: 1`, width `min(92vw, 480px)`; thick borders on box edges (cells with col index 2,5 get right border, row 2,5 get bottom border, via classes or nth-child), `.given` / `.user` colors, `.selected`, `.peer` (row/col/box), `.same` (same number), `.conflict` (red text/background), notes as 3x3 mini-grid inside cell, number pad as 9-column grid with large touch targets, media query for <480px, win message style.
- `script.js`: all logic (sections below).

## State model
```
state = {
  solution: number[81],   // full solved grid
  given: boolean[81],     // locked cells
  values: number[81],     // 0 = empty
  notes: Set<number>[81] or number[81] bitmask,
  selected: index | -1,
  notesMode: boolean,
  mistakes: number, hints: number,
  seconds: number, timerId,
  history: [],            // undo stack
  solved: boolean
}
```
Index helpers: `row(i)=i/9|0`, `col(i)=i%9`, `box(i)`, and a precomputed `PEERS[i]` list.

## Generator and uniqueness
1. `generateSolution()`: fill an empty grid with backtracking, trying digits in shuffled order per cell.
2. `countSolutions(grid, limit=2)`: backtracking that picks the empty cell with fewest candidates (MRV), counts completions, returns early at `limit`.
3. `makePuzzle(givens)`: copy the solution, visit cells in random order, try removing each cell (and optionally its 180° symmetric partner); keep the removal only if `countSolutions === 1`; stop once the empty count reaches `81 - givens`. Targets: 쉬움 40, 보통 32, 어려움 26. If the target isn't reachable (very rare for 26), accept the fewest givens achieved. Run in a normal call (fast enough); no workers.

## Gameplay rules
- Input digit on selected non-given cell:
  - Notes mode: toggle the digit in the cell's notes (only if cell is empty).
  - Normal mode: set value, clear that cell's notes, remove the digit from peers' notes. If value != solution[i], increment mistakes. Cell remains shown (conflict highlighting marks it red).
- Erase: clears value and notes of a non-given cell.
- Hint: needs a selected non-given cell that is empty or wrong; set to solution value, clear notes, hints++, prune peer notes. If no cell selected, pick nothing and show a brief Korean prompt ("칸을 먼저 선택하세요").
- Conflicts: a non-empty cell conflicts if any peer holds the same value (computed in `render`). Givens count as conflict sources too.
- Win: every cell filled and equal to the solution (equivalently, no empties and no conflicts). Stop timer, show "축하합니다! 퍼즐 완성" with time, mistakes, hints; lock further input.
- Timer: `setInterval` 1s, formatted mm:ss, started on new game, stopped on win. Pause when the tab is hidden is optional; skip.

## Undo design
Before any mutating action (input, notes toggle, erase, hint), push `{i, value, notes, mistakes, hints}` of the cell's prior state, plus an array of changed peer notes `[{j, notes}]` when peer notes were pruned. Undo pops the entry and restores all of it, including the mistakes and hints counters. Clear history on new game. Undo is a no-op when the stack is empty or the game is solved.

## UI wiring
- Build the 81 `div.cell` elements once in `initBoard()`; each has `data-i`. One delegated `click` handler on `#board` sets `selected`.
- `keydown` on `document`: 1-9 → input; Backspace/Delete → erase; arrow keys → move selection (clamped, `preventDefault`); `n` → toggle notes; `z`/Ctrl+Z → undo (optional); `h` skip.
- Number pad buttons and control buttons use `click` handlers calling the same action functions as the keyboard.
- Difficulty `<select>` change starts a new game at that level; 새 게임 starts a new game at the current level.
- `render()` updates every cell's classes (`given`, `selected`, `peer`, `same`, `conflict`), text or notes mini-grid, the status bar, notes-toggle active state, and the win message.
- Show "생성 중…" is unnecessary; generation is well under a second.

## Ordered steps
- [ ] 1. Create `index.html` with the structure above and links to `style.css` and `script.js` (script at end of body).
      Files: index.html
      Verify: open in a browser; page loads with no console errors (before script logic exists, the layout skeleton shows).
- [ ] 2. Create `style.css` with the grid, box borders, cell state classes, notes mini-grid, number pad, responsive rules, and win overlay.
      Files: style.css
      Verify: open in a browser at desktop width and at ~360px width (devtools device mode); the board stays square and fully visible, with no horizontal scroll.
- [ ] 3. Create `script.js` part A: helpers, PEERS, solution generator, `countSolutions`, `makePuzzle`.
      Files: script.js
      Verify: in the browser console, for each difficulty, call `makePuzzle` and confirm the given count (≈40/32/26), `countSolutions(puzzle) === 1`, and the puzzle is a subset of the solution. Run it ~20 times; check the slowest call stays under about 1 s.
- [ ] 4. Create `script.js` part B: state, `newGame`, `render`, input/erase/notes/hint/undo, timer, win detection, event wiring.
      Files: script.js
      Verify: manual play-through in a browser: (a) click and arrow-key selection; (b) given cells ignore input; (c) keyboard and pad entry; (d) Backspace/Delete/erase; (e) notes mode shows small numbers and entering a value clears them and prunes peers; (f) row/col/box and same-number highlights; (g) a duplicate turns red; (h) a wrong digit raises the mistake counter; (i) hint fills the correct value and raises the hint counter; (j) undo reverses each of these, including counters; (k) timer ticks and resets on 새 게임; (l) difficulty change gives the right given count; (m) filling every cell correctly (use hints) stops the timer and shows the completion message.
- [ ] 5. Final polish pass: Korean labels, light comments, check mobile width, confirm opening by double-click (file://) works with no console errors.
      Files: index.html, style.css, script.js
      Verify: open `index.html` directly from the file system in a browser; repeat the quick smoke test (new game, enter number, undo, hint).

## Gaps and assumptions
- Mistakes counter has no game-over limit (displayed as plain count), since the request doesn't ask for one.
- A wrong digit stays on the board (red via conflict only when it duplicates a peer); mistake is counted once per wrong placement.
- No persistence (localStorage) and no automated tests, per the constraints.
