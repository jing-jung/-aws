# Sudoku web app (Korean UI, dependency-free)

Single-page Sudoku in index.html, style.css and script.js. A puzzle is generated at runtime by randomized backtracking, then cells are removed only while a solution counter confirms the puzzle stays unique. Givens are 40, 32 and 26 for 쉬움, 보통 and 어려움. The UI covers selection, number pad and keyboard entry, notes, erase, hint, undo, timer, mistake counter and a completion overlay.

Watch for: the DOM layer has not been run in a browser (possible, non-blocking). Ctrl/Meta+digit is treated as a plain digit entry (confirmed, minor).

**Verdict**: APPROVED

## High-level view
The pure logic (generator, uniqueness check, peers) is separated from the browser code and exposed through a `module.exports` guard. That is how the coder verified 30 puzzles per difficulty for uniqueness and exact given counts. The evidence file shows these results, so I did not re-run them.

The game state is a single object that `render()` redraws in full. Highlights (peer, same-number, conflict) are recomputed on each render. Undo snapshots the edited cell and its peers, plus the mistake and hint counters.

<details>
<summary>Issues (2)</summary>

1. **No browser run** — possible, non-blocking. Open index.html once to confirm layout and key handling.
2. **Modifier+digit input** — confirmed, minor. Ctrl/Meta+1-9 enters a digit and blocks browser shortcuts such as tab switching. Skip digit handling when ctrlKey or metaKey is set.

</details>

<details>
<summary>Details</summary>

## Requirement coverage
I read all three files against the request, and every listed feature is present. Difficulty select and 새 게임 call `newGame`. Arrow keys clamp within the board. Notes mode, erase, hint and undo behave as described in verification.md. Hint reports a Korean message if no cell is selected or the cell is already correct. Completion stops the timer and shows time, mistakes and hints. Undo is disabled after solving, which is by design.

## Evidence gaps
verification.md says no browser was available, so rendering and responsive CSS rest on code reading. The logic checks are present and specific, which meets the evidence bar.

## Modifier keys
The keydown handler matches `/^[1-9]$/` without checking ctrlKey or metaKey, so Ctrl+1 enters a digit and calls preventDefault. Minor.

</details>

<details>
<summary>File map</summary>

- index.html: Korean markup, controls, status bar
- style.css: board, highlights, responsive layout
- script.js: generator, solver, game state, rendering, events

</details>
