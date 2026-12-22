'use strict';

/* ===== Helpers ===== */
const row = (i) => (i / 9) | 0;
const col = (i) => i % 9;
const box = (i) => ((row(i) / 3) | 0) * 3 + ((col(i) / 3) | 0);

// PEERS[i]: indices sharing a row, column or box with i (excluding i)
const PEERS = Array.from({ length: 81 }, (_, i) => {
  const out = [];
  for (let j = 0; j < 81; j++) {
    if (j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))) out.push(j);
  }
  return out;
});

const GIVENS = { easy: 40, medium: 32, hard: 26 };

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ===== Generator / solver ===== */

// Bitmask of digits (bit d) not used by peers of cell i
function candidates(grid, i) {
  let used = 0;
  for (const j of PEERS[i]) if (grid[j]) used |= 1 << grid[j];
  return ~used & 0x3fe;
}

// Fill an empty grid via randomized backtracking
function generateSolution() {
  const grid = new Array(81).fill(0);
  function fill(i) {
    if (i === 81) return true;
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const cand = candidates(grid, i);
    for (const d of digits) {
      if (cand & (1 << d)) {
        grid[i] = d;
        if (fill(i + 1)) return true;
        grid[i] = 0;
      }
    }
    return false;
  }
  fill(0);
  return grid;
}

// Count solutions (stops at `limit`) using the fewest-candidates-first heuristic
function countSolutions(grid, limit = 2) {
  const g = grid.slice();
  let count = 0;
  function solve() {
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = candidates(g, i);
      let n = 0;
      for (let d = 1; d <= 9; d++) if (m & (1 << d)) n++;
      if (n < bestN) { best = i; bestMask = m; bestN = n; if (n === 0) return; }
    }
    if (best === -1) { count++; return; }
    for (let d = 1; d <= 9 && count < limit; d++) {
      if (bestMask & (1 << d)) {
        g[best] = d;
        solve();
        g[best] = 0;
      }
    }
  }
  solve();
  return count;
}

// Remove cells in random order, keeping only removals that preserve uniqueness.
// Returns { puzzle, solution }. Retries with a new solution if the target isn't reached.
function makePuzzle(givens) {
  let best = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const solution = generateSolution();
    const puzzle = solution.slice();
    let remaining = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (remaining <= givens) break;
      const v = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle) === 1) remaining--;
      else puzzle[i] = v;
    }
    if (!best || remaining < best.remaining) best = { puzzle, solution, remaining };
    if (remaining <= givens) break;
  }
  return { puzzle: best.puzzle, solution: best.solution };
}

// Allow running the pure logic under node for checks
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { generateSolution, countSolutions, makePuzzle, PEERS, GIVENS };
}

/* ===== Game (browser only) ===== */
if (typeof document !== 'undefined') {
  const state = {
    solution: [], given: [], values: [], notes: [],
    selected: -1, notesMode: false,
    mistakes: 0, hints: 0, seconds: 0, timerId: null,
    history: [], solved: false,
  };

  const $ = (id) => document.getElementById(id);
  const boardEl = $('board');
  const cells = [];

  function initBoard() {
    for (let i = 0; i < 81; i++) {
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.i = i;
      el.setAttribute('role', 'gridcell');
      if (col(i) === 2 || col(i) === 5) el.classList.add('bx');
      if (row(i) === 2 || row(i) === 5) el.classList.add('by');
      if (col(i) === 8) el.classList.add('last-col');
      if (row(i) === 8) el.classList.add('last-row');
      boardEl.appendChild(el);
      cells.push(el);
    }
    boardEl.addEventListener('click', (e) => {
      const el = e.target.closest('.cell');
      if (el) { state.selected = +el.dataset.i; render(); }
    });

    const pad = $('pad');
    for (let d = 1; d <= 9; d++) {
      const b = document.createElement('button');
      b.textContent = d;
      b.addEventListener('click', () => inputDigit(d));
      pad.appendChild(b);
    }
  }

  function newGame() {
    const level = $('difficulty').value;
    const { puzzle, solution } = makePuzzle(GIVENS[level]);
    state.solution = solution;
    state.values = puzzle.slice();
    state.given = puzzle.map((v) => v !== 0);
    state.notes = new Array(81).fill(0);
    state.selected = -1;
    state.mistakes = 0;
    state.hints = 0;
    state.seconds = 0;
    state.history = [];
    state.solved = false;
    $('message').classList.add('hidden');
    showToast('');
    clearInterval(state.timerId);
    state.timerId = setInterval(() => { state.seconds++; renderStatus(); }, 1000);
    render();
  }

  /* --- History / actions --- */

  // Record prior state of the given cells (plus counters) before a change
  function pushHistory(indices) {
    state.history.push({
      cells: indices.map((i) => ({ i, value: state.values[i], notes: state.notes[i] })),
      mistakes: state.mistakes,
      hints: state.hints,
    });
  }

  function undo() {
    if (state.solved || !state.history.length) return;
    const h = state.history.pop();
    for (const c of h.cells) { state.values[c.i] = c.value; state.notes[c.i] = c.notes; }
    state.mistakes = h.mistakes;
    state.hints = h.hints;
    render();
  }

  // Place value v (non-given cell i), clearing its notes and pruning peers' notes
  function placeValue(i, v) {
    state.values[i] = v;
    state.notes[i] = 0;
    for (const j of PEERS[i]) state.notes[j] &= ~(1 << v);
  }

  function editable() {
    return !state.solved && state.selected >= 0 && !state.given[state.selected];
  }

  function inputDigit(d) {
    if (!editable()) return;
    const i = state.selected;
    if (state.notesMode) {
      if (state.values[i]) return;
      pushHistory([i]);
      state.notes[i] ^= 1 << d;
    } else {
      if (state.values[i] === d) return;
      pushHistory([i, ...PEERS[i]]);
      placeValue(i, d);
      if (d !== state.solution[i]) state.mistakes++;
    }
    render();
  }

  function erase() {
    if (!editable()) return;
    const i = state.selected;
    if (!state.values[i] && !state.notes[i]) return;
    pushHistory([i]);
    state.values[i] = 0;
    state.notes[i] = 0;
    render();
  }

  function hint() {
    if (state.solved) return;
    if (state.selected < 0) { showToast('칸을 먼저 선택하세요'); return; }
    const i = state.selected;
    if (state.given[i] || state.values[i] === state.solution[i]) {
      showToast('이미 맞는 칸입니다');
      return;
    }
    pushHistory([i, ...PEERS[i]]);
    placeValue(i, state.solution[i]);
    state.hints++;
    showToast('');
    render();
  }

  function toggleNotes() {
    state.notesMode = !state.notesMode;
    render();
  }

  function moveSelection(dr, dc) {
    if (state.selected < 0) { state.selected = 40; }
    else {
      const r = Math.min(8, Math.max(0, row(state.selected) + dr));
      const c = Math.min(8, Math.max(0, col(state.selected) + dc));
      state.selected = r * 9 + c;
    }
    render();
  }

  let toastTimer = null;
  function showToast(text) {
    $('toast').textContent = text;
    clearTimeout(toastTimer);
    if (text) toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2000);
  }

  /* --- Rendering --- */

  function fmtTime(s) {
    const m = String((s / 60) | 0).padStart(2, '0');
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }

  function renderStatus() {
    $('timer').textContent = fmtTime(state.seconds);
    $('mistakes').textContent = state.mistakes;
    $('hints').textContent = state.hints;
  }

  function checkWin() {
    return state.values.every((v, i) => v === state.solution[i]);
  }

  function render() {
    const sel = state.selected;
    const selVal = sel >= 0 ? state.values[sel] : 0;
    const peers = sel >= 0 ? new Set(PEERS[sel]) : new Set();

    for (let i = 0; i < 81; i++) {
      const el = cells[i];
      const v = state.values[i];
      const conflict = v !== 0 && PEERS[i].some((j) => state.values[j] === v);

      el.classList.toggle('given', state.given[i]);
      el.classList.toggle('selected', i === sel);
      el.classList.toggle('peer', i !== sel && peers.has(i));
      el.classList.toggle('same', i !== sel && selVal !== 0 && v === selVal);
      el.classList.toggle('conflict', conflict);

      if (v) {
        el.textContent = v;
      } else if (state.notes[i]) {
        let html = '';
        for (let d = 1; d <= 9; d++) html += `<span>${state.notes[i] & (1 << d) ? d : ''}</span>`;
        el.innerHTML = `<div class="notes">${html}</div>`;
      } else {
        el.textContent = '';
      }
    }

    $('notes').setAttribute('aria-pressed', state.notesMode);
    $('notes-state').textContent = state.notesMode ? '켬' : '끔';
    renderStatus();

    if (!state.solved && checkWin()) {
      state.solved = true;
      clearInterval(state.timerId);
      renderStatus();
      const msg = $('message');
      msg.innerHTML = `<strong>축하합니다! 퍼즐 완성</strong><span>시간 ${fmtTime(state.seconds)} · 실수 ${state.mistakes} · 힌트 ${state.hints}</span>`;
      msg.classList.remove('hidden');
    }
  }

  /* --- Event wiring --- */

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    const k = e.key;
    if (/^[1-9]$/.test(k)) inputDigit(+k);
    else if (k === 'Backspace' || k === 'Delete') erase();
    else if (k === 'ArrowUp') moveSelection(-1, 0);
    else if (k === 'ArrowDown') moveSelection(1, 0);
    else if (k === 'ArrowLeft') moveSelection(0, -1);
    else if (k === 'ArrowRight') moveSelection(0, 1);
    else if (k === 'n' || k === 'N') toggleNotes();
    else if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) undo();
    else return;
    e.preventDefault();
  });

  $('new-game').addEventListener('click', newGame);
  $('difficulty').addEventListener('change', (e) => { newGame(); e.target.blur(); });
  $('undo').addEventListener('click', undo);
  $('erase').addEventListener('click', erase);
  $('notes').addEventListener('click', toggleNotes);
  $('hint').addEventListener('click', hint);

  initBoard();
  newGame();
}
