# Finance dashboard (React + Vite + Cloudscape)

The app builds and matches the requested screen layout and data. The `plans.ts` rows match the source, and the four tiles, bar chart and table are all present. The coder's note says the brief expected 1480 subscribers. The data sums to 1380, so the code is correct and the 1480 figure is a brief error.

Watch for: chart `yDomain` is hardcoded to `[0, 5]` (confirmed, minor). Screenshot was not visually inspected by the coder (confirmed, minor).

**Verdict**: APPROVED

## High-level view

Setup is correct. `main.tsx` imports the Cloudscape global styles, and the template CSS files (`index.css`, `App.css`) are deleted, so no body centering conflicts remain. `npm run build` (`tsc -b` and `vite build`) passed on my independent run. The only output was a chunk-size warning.

The data file has an interface with snake_case keys and all 15 rows. I compared every row to the source and all match, including "youth 체크카드", "4.20%", "10000만원" and "-".

The tiles are computed from the data. The subscriber total is 1,380 and I recomputed it by hand. The mean fee is 11,445,000 / 15 = 763,000원, also recomputed by hand. The type count comes from a Set and equals 4.

The chart and table follow the spec. Chart counts are computed per type and give 4, 2, 5 and 4, in the order 적금, 예금, 대출, 신용카드. The table has 15 rows and nine Korean headers. Fees are formatted as N,NNN원, and 0 shows as 0원. Type colors are success, info, warning and stopped (grey).

<details>
<summary>Issues (2)</summary>

1. **Hardcoded y-domain** (confirmed, non-blocking) — `yDomain={[0, 5]}` will clip if a type exceeds 5 products. Derive the upper bound from `Math.max` of the counts.
2. **Screenshot not visually inspected** (confirmed, non-blocking) — evidence is a DOM check plus a screenshot file that exists. Optionally view it once.

</details>

<details><summary>Details</summary>

## Hardcoded chart domain

`yDomain={[0, 5]}` is an integer domain starting at 0 as required. The upper bound of 5 equals the current maximum (대출). Any future data change could clip the bars. This is not blocking for the stated data.

## Subscriber total

The brief's expected 1480 is inconsistent with the verbatim rows, which sum to 1380. Keeping the data verbatim and computing the sum dynamically is the right call.

</details>

<details><summary>File map</summary>

- src/data/plans.ts: Plan interface and 15 rows
- src/App.tsx: TopNavigation, AppLayout, tiles, BarChart, Table
- src/main.tsx: imports Cloudscape global styles
- src/index.css, src/App.css: removed
- .agents/tasks/verification.md: coder evidence

</details>
