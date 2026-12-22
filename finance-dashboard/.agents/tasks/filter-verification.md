# Filter / 5th tile / sort verification
Changed: src/App.tsx only (plans.ts, main.tsx untouched).
- SegmentedControl (전체/적금/예금/대출/신용카드, default 전체) inside the 상품 목록 Container, above the Table.
- Tiles computed from filtered rows; mean fee guarded for empty set; 5th tile 대상 고객군 수; ColumnLayout columns=5.
- Table: empty state, controlled sortingColumn/sortingDescending/onSortingChange; only 가입자 수 has sortingField + numeric comparator (Number(a)-Number(b)); sort applied on top of filtered rows.
- Chart and TopNavigation unchanged (chart uses all `plans`).

## Ran
- `npm run build` (tsc -b + vite build): PASS (only chunk-size warning).
- Headless Edge (--remote-debugging-port, CDP via node script in %TEMP%, not in project) against the already-running dev server http://localhost:5173/ (no new server started).

## Observed (rows | tiles 상품/유형/가입자/평균월납입액/고객군)
- 전체: 15 | 15 / 4 / 1,380 / 763,000원 / 6
- 적금: 4 | 4 / 1 / 494 / 325,000원 / 3
- 예금: 2 | 2 / 1 / 263 / 5,000,000원 / 2
- 대출: 5 | 5 / 1 / 307 / 0원 / 4
- 신용카드: 4 | 4 / 1 / 316 / 36,250원 / 3
- Sort in 전체: click header once -> first row plan 14 (21), last plan 4 (210); click again -> first plan 4 (210), last plan 14 (21).
- Sort + filter: 대출 with descending kept -> first plan 7 (88), last plan 9 (39).
- Chart after filtering (대출 selected): bar rect heights 208/104/260/208 = 4/2/5/4 ratios (scale 52px/unit), so chart unaffected by filter; 4 bars in every state.

## Not verified
- No visual screenshot inspection; DOM/CDP checks only.
- Empty state not triggered (no filter yields zero rows with current data).
- Not a git repo, so no commit.
