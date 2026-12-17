# PROGRESS — night run `night-1218` (18 Dec 2026, until 09:00 IST)

Goal: turn the portfolio into one that gets Hari hired as an **AI / Forward
Deployed Engineer**. Blender-built AI-systems scene, recruiter-first content,
Lighthouse 90+.

## Setup report (03:30 IST) — all green

| Check | Result |
|---|---|
| Git | This folder was **not** a git repo (it is the extracted archive). Ran `git init`, committed the archive as-is on `main` (`ad4449a`), working on branch **`night-1218`**. The GitHub repo at `~/hari-portfolio` was only read, never modified. |
| Docs | Read `AGENTS.md` (here) plus `CLAUDE.md`, `HANDOFF.md`, `NIGHT_PROGRESS.md` (only present in `~/hari-portfolio`). |
| Blender | **Blender 5.1.2** already installed at `/Applications/Blender.app` (not on PATH, no brew install needed). |
| Headless | `Blender -b --factory-startup -P script.py` exported a **Draco-compressed GLB** in 1.4 s. |
| Blender MCP | **Connected and working.** The Blender Lab MCP extension was installed but no Blender was running. Launched Blender with `--online-mode` + a startup script that runs `blmcp.server_start` (port 9876). Verified: read scene, created an emissive sphere via `execute_blender_code`, took a viewport screenshot. |
| MCP CLI mode | `execute_blender_code_for_cli` fails: it looks for `blender` on PATH. Not needed (GUI bridge works). |
| Build | `npm ci` + `npm run build` pass: 23 static pages, 104 kB shared JS. |
| Run | `next start -p 3001` serves `/`, `/os`, `/work`, `/contact`, `/work/retailiq` with HTTP 200. |

## Done
- Setup + verification (above).

## Next
- Research: premium "AI systems" 3D on the web, Blender → glTF optimisation.
- Blender script pipeline (`scripts/blender/`) that builds the AI scene from code.
- Replace the room with the AI scene; posters + mobile fallback.
- Content rewrite: hero, 5 case studies, open source, contact.
- Lighthouse / a11y / SEO pass, then designer + recruiter review loop.

## Decisions
- **Worked in `~/Downloads/hari-portfolio`** (this session's folder) rather than
  `~/hari-portfolio`, which has 112 uncommitted changes on `main`. The baseline
  commit equals that working tree, so the night's work can be moved over as a patch:
  `git -C ~/Downloads/hari-portfolio diff main night-1218 --binary > night.patch`
  then `git -C ~/hari-portfolio apply night.patch`.

## Questions for Hari
- (none yet)
