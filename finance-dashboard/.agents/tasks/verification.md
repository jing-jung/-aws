# Verification

Commands: npx create-vite (--no-interactive), npm install, npm install @cloudscape-design/components @cloudscape-design/global-styles, npm run build (tsc -b + vite build: PASS), vite preview on :4173 (stopped afterwards), headless Edge screenshot + DOM dump.

Verified metrics (DOM tiles match data): total products 15, type count 4, subscriber sum 1,380, mean monthly fee 763,000원 (11,445,000 / 15).
NOTE: the task brief expected 1480 subscribers; the verbatim data sums to 1380 (142+118+53+210+176+61+88+47+39+72+134+97+64+21+58). Data left unchanged.
Chart: 4 bar elements; counts computed 적금 4, 예금 2, 대출 5, 신용카드 4.
Table: 15 rows; type indicators success=4, info=2, warning=5, stopped(grey)=4.
Screenshot: .agents/tasks/screenshot.png (not visually inspected by me; DOM checks only).
Not verified: Korean strings via text search (DOM dump encoding garbled in PowerShell), dev server (not started), git commit (folder is not a git repo).
