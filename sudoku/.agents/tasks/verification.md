# Verification

- `node --check script.js`: passed.
- Generator under node (30 puzzles per difficulty, via `module.exports` guard): every puzzle had exactly one solution (`countSolutions === 1`), was a subset of a valid solved board (no row/col/box duplicates), and had the exact given count. Easy 40, medium 32, hard 26. Slowest generation: 108 ms.
- No browser tool available, so DOM code was reviewed by reading it:
  - Selection: delegated click on `#board` sets `selected`; arrows clamp within 0-8 (first arrow press selects the center).
  - Entry: keys 1-9 and pad call `inputDigit`; givens are ignored (`editable()`); a wrong digit increments mistakes; notes pruned in peers.
  - Notes: `n` key or 메모 button toggles mode; the digit bit toggles in the cell's notes and renders as a 3x3 mini grid.
  - Erase: Backspace/Delete/지우기 clears value and notes of non-given cells.
  - Hint: fills the solution value, hints++; shows a Korean toast if no cell is selected or the cell is already correct.
  - Undo: history stores prior value/notes of the cell and its peers plus the mistakes and hints counters; Ctrl+Z also works.
  - Timer: 1s interval, reset on new game, stopped on win.
  - Completion: `render()` detects all cells equal to the solution, stops the timer, shows the overlay with time, mistakes and hints.
  - Highlights: peer, same-number and conflict (red) classes are recomputed on each render.
- Not a git repository, so nothing was committed.

- Iteration 2: review APPROVED with only non-blocking notes (no browser run available; undo is disabled after the puzzle is solved, by design). No code changes; node --check re-run passed.
