# NIGHT_PROGRESS

Ledger for unattended run.


## Task 1 — Establish the baseline — DONE
Pass: 1  Time: 03:16
What changed: No source changes. Ran the verify command against the untouched tree
for the first time; all three stages pass, so nothing needed fixing.
Files: NIGHT_BUILD.md, NIGHT_PROGRESS.md (queue + ledger only)
Verify:
- `npm run typecheck` -> exit 0, no diagnostics (`tsc --noEmit`, TypeScript 6.0.3).
- `npm run lint` -> exit 0, "No ESLint warnings or errors". Emits the Next 15
  deprecation notice for `next lint` (removed in 16) — that is Task 9.
- `npm run build` -> exit 0. Next.js 15.5.19, compiled in 6.3s, 17/17 static pages
  generated. First Load JS shared 103 kB; `/` 141 kB; `/work/[slug]` 119 kB across
  4 SSG project routes. `three` absent from the landing first-load chunk.
- Environment: Node v22.23.1, npm 10.9.8.
Baseline notes carried forward:
- `.next/` and `tsconfig.tsbuildinfo` are NOT git-tracked, so Task 8's
  `git rm -r --cached` step is a no-op; only `.gitignore` additions are needed.
- Build output has no `/research`, `/experience` or `/resume` routes — Task 4's
  redirect assertions must be checked against `next.config.ts`, not against pages.
Commit: (this commit — the task-1 commit on main)
