# PROGRESS — night run `night-1218` (18 Dec 2026, until 09:00 IST)

Goal: turn the portfolio into one that gets Hari hired as an **AI / Forward
Deployed Engineer**. Blender-built AI-systems scene, recruiter-first content,
Lighthouse 90+.

## Where it stands (read this first)

- **Run it:** `npm ci && npm run build && npx next start -p 3001` → http://localhost:3001
  (open it in a window ≥ 900 px wide with a mouse/trackpad to get the scroll story).
- **Home = a scroll-driven 3D story** through a Blender-built AI system; each stop is
  a chapter about you (Work → Skills → How I build → Open source → Production), then
  the full case studies, "How I work", open source and contact.
- **Verified (05:10 IST, local `next start`, Apple M4):**
  - `npm run typecheck`, `npm run lint`, `npm run build`: clean.
  - Playwright: **170/170** full suite + the new home/story specs (13/13).
  - Lighthouse medians (3 runs): home desktop **100/100/100/100** (LCP 0.75 s),
    home mobile **92/100/100/100**, /work mobile 93/100/100/100.
  - Frame time at DPR 2, full-screen canvas, uncapped: p95 **4.7–5.3 ms** at every
    chapter (runtime caps DPR at 1.5 for MacBook Air headroom).
  - 3D payload: GLB ~340 KiB (~85 KB gzipped) + bake ~140 KiB + poster ~100 KiB.
- Nothing deployed or pushed. All work is on branch `night-1218` in this folder.

## Setup report (03:30 IST) — all green

| Check | Result |
|---|---|
| Git | This folder was **not** a git repo (it is the extracted archive). Ran `git init`, committed the archive as-is on `main` (`ad4449a`), working on branch **`night-1218`**. The GitHub repo at `~/hari-portfolio` was only read, never modified. |
| Docs | Read `AGENTS.md` (here) plus `CLAUDE.md`, `HANDOFF.md`, `NIGHT_PROGRESS.md` (only present in `~/hari-portfolio`). |
| Blender | **Blender 5.1.2** already installed at `/Applications/Blender.app` (not on PATH, no brew install needed). |
| Headless | `Blender -b --factory-startup -P script.py` exported a **Draco-compressed GLB** in 1.4 s. |
| Blender MCP | **Connected and working.** Launched Blender with `--online-mode` + a startup script that runs `blmcp.server_start` (port 9876). The whole scene is built live through the MCP. |
| MCP CLI mode | `execute_blender_code_for_cli` fails: it looks for `blender` on PATH. Not needed (GUI bridge works). |
| Build | `npm ci` + `npm run build` pass. |

## Done

1. **Blender scene, fully procedural** — `scripts/blender/ai-scene/build_scene.py`
   builds the "inference floor": GPU racks (compute) → transformer stack with
   causal-attention cells (model) fed by a retrieval store (RAG) with agent tools
   orbiting it → a mint **eval gate** on the output stream → production gateway
   serving traffic, plus a prompt console where requests enter. Idempotent; ran
   live in Blender via the MCP; source saved as `assets/ai-scene/ai-scene.blend`.
2. **Bake + export** — `bake_export.py`: one joined static mesh, down-facing faces
   culled, smart-UV + concave island packing, Cycles **COMBINED bake from the hero
   camera** (keeps glossy highlights), AgX baked in. Animated parts export as
   separate meshes carrying a `Tag` colour attribute that drives the shaders.
3. **Web assets** — `optimize.mjs`: meshopt GLB + WebP bake. **~477 KiB on disk,
   ~290 KB over the wire** (GLB 83 KB gzipped). Budget was 3 MB.
4. **Runtime** — `src/components/home/scene/*`: unlit bake (`<Canvas flat>`) +
   tiny shaders (GPU shimmer, causal attention + rising activation wave, stream
   pulses, fresnel glass, orbiting tools, 14 tokens walking prompt → model →
   evals → production). Pauses off-screen / hidden tab, ±2.6° parallax,
   PerformanceMonitor DPR ladder → poster.
5. **Poster first** — `HeroStage`: the poster (captured from the runtime itself,
   `capture-poster.mjs`) is the LCP image and the full experience on phones,
   reduced-motion, Save-Data, low-memory and no-WebGL2. Desktop upgrades on
   first intent (pointer/key/wheel) or after 4.5 s idle; three.js is never in
   first-load JS.
6. **New homepage** — hero line exactly as requested, proof strip, five case
   studies (Problem → What I built → Result → Stack), "How I work", open source,
   contact. Navy design tokens site-wide.

7. **Round 2 (Hari's feedback ~04:15 and ~04:30: "feels like a video", "tags feel
   like AI", "transformer looks crossed", "awkward placement", "tell a story")**:
   - Hero is now a **pinned, scroll-driven 3D story** (900vh): the camera follows one
     request through the system, and each stop says something about Hari —
     01 Work (5 project sleds slide out of the GPU rack, top to bottom, each with a
     card) → 02 Skills (retrieval store + embedding cloud, skills as chips) → 03 How I
     build (camera flies *between* two transformer layers while they fire) →
     04 Open source (eval gate flashing as tokens pass) → 05 Production (Xeno) →
     pull back. Chapter rail (click to jump) + "Skip to the work".
   - All floating tags and the flow caption removed. Copy shortened.
   - Blender v2: project sleds are real GPU nodes (chassis, board, heatsinks, glowing
     chip) baked in a second pass *pulled out*; transformer has no cage or crossing
     orbit ring (smoked-glass layers + a light core); agent tools orbit low; hero
     camera 65 mm (calm product shot, no wide-angle distortion); bake is now
     view-independent so the camera can fly.
   - Runtime: opening light surge, blue compute packets, white retrieval chunks,
     mint production requests, embedding cloud lit by a moving query, world-sized
     points, per-station FOV.

8. **Round 3 (morning, with Hari):** direction agreed: keep and upgrade the AI-system
   story (not six new worlds), aimed at startup founders. Done:
   - Real 3D story on phones (portrait framing, bottom captions); low-memory /
     Save-Data / reduced-motion keep the poster (+ chapter stills for reduced motion).
   - Story cards now read Problem → Built → Result → **Learned**; full case studies
     gain "What I learned".
   - Facts: Xeno internship in the past tense, "Open to full-time roles" badge,
     contact asks for full-time (internships considered), "Path so far" with Tata
     Electronics (Hosur) first.
   - Blender: project sleds get their own 2048² bake (sharper close-ups) and are baked
     in two staggered passes so no sled shadows its neighbour (also cut bake time).

9. **Round 4 — your career context (Dec 2026):** positioning is now "AI & Forward
   Deployed Engineer — I ship LLM features *and customer integrations* to production".
   - Xeno, TalbotIQ, Apollo, Tata rewritten from your context (dates, bullets, stacks).
   - Stacks you'd missed, added **only where your repos/docs show them**: Xeno
     RabbitMQ, S3, CloudFront; TalbotIQ Vertex AI (Gemini), Cloud Run/Cloud SQL,
     pytest, GitHub Actions, SSO/MFA; Loop Prisma, PostgreSQL, OpenTelemetry, Langfuse,
     MCP, Promptfoo, Docker, GitHub Actions; CHECKMATE PyTorch / Hugging Face DINOv2.
   - Loop now uses last night's real numbers: 114/114 live eval runs (38 cases × 3),
     0/864 ungrounded numbers, p95 9.4 s, ~$0.002/request, evals gate CI at 90%.
   - New sections: "More AI work" (AURA, Smart Resume Analyser, TalkSense, with repo
     links) and a grouped Skills map (AI · forward deployed · backend · data/infra ·
     analytics).
   - Open source re-checked on GitHub: Promptfoo #12391 **open**, Instructor #3011
     **closed, fix shipped via #3056**. Neither is shown as merged.
   - Not added: technologies you haven't used yet. If you want any market-demand tool
     on the site (e.g. pgvector/RAG, Kafka, Airflow), build it into Loop first (a day
     or two each), then it goes in honestly and you can defend it in interviews.
   - "TalbotIQ · part-time [verify]" left out of the copy until you confirm.

10. **Verification (11:30 IST, current build, local `next start`, Apple M4):**
    - Playwright full suite **172/172**; home + a11y 30/30 after the final copy fixes.
    - Lighthouse medians (3 runs each): home desktop **100/100/100/100**, home mobile
      **93/100/100/100**, /work mobile 95, /work desktop 100.
    - 3D payload (v4): GLB 362 KB + room bake 127 KB + sled bake 142 KB + poster 109 KB
      = **722 KiB raw, 459 KiB over the wire** (budget 3 MB). three.js stays out of the
      first-load JS and loads only on intent.
    - **60 fps on a MacBook Air is not measured here** (no Air available). The build
      has an on-device meter: open `http://localhost:3001/?fps` on the Air to see live
      fps, p95 frame time, DPR and GPU. On the M4 it holds a vsync-locked 60 fps at
      DPR 1.5 (2160×1350); uncapped p95 is ~5 ms. The runtime drops DPR (1.5 → 1.25 → 1)
      and finally falls back to the poster if frames stay below 45 fps.
    - Lighthouse on **every other sitemap route** (1 run each): /contact, /demo/contentops
      and all seven /work/* case studies score **96–98 mobile, 100 desktop**, with
      accessibility, best practices and SEO at 100.
    - Headline: your career context (Dec 2026) replaced the original brief's wording
      with "I ship LLM features and customer integrations to production".
11. **Hero fit (Hari's feedback, 18 Dec afternoon):** the model no longer bleeds off the
    right edge. On desktop the whole model fits the column between the copy and the
    page container's right edge (where the nav ends), centred on the copy, and grows
    into the story as you scroll (`heroFrame()` in `story.ts` ⇄ `.story__frame` in
    `home.css`, checked equal at 1710×983). The static (reduced-motion) hero stops at
    the same line; its stills row now spans the full width. Tried a higher hero camera
    for a taller silhouette: it only added empty floor, so the camera is unchanged.
    The "Open to full-time roles" pill is gone; the lede now says it in a sentence.

## Next
- Done since: v3 bake (raised-floor tiles, pod detail), hover-to-name + click-to-fly,
  WebKit 13/13, phone chapter carousel (stills captured from the live scene).
- Optimisation idea: give the project sleds their own small atlas (pass B costs ~14 min).
- Further polish passes: designer + recruiter review of every chapter at 1440 and ~1000 px.
- Your call: answers to the questions below (titles, NDA, Apollo figure, CHECKMATE).

## Decisions
- **Worked in `~/Downloads/hari-portfolio`** (this session's folder) rather than
  `~/hari-portfolio`, which has 112 uncommitted changes on `main`. The baseline
  commit equals that working tree, so the night's work moves over as a patch:
  `git -C ~/Downloads/hari-portfolio diff main night-1218 --binary > night.patch`
  then `git -C ~/hari-portfolio apply night.patch`.
- **Bake recipe:** COMBINED + unlit runtime (exact Blender look, cheapest shader).
  It started camera-view (glossy highlights) and moved to view-independent
  (`ABOVE_SURFACE`) once the camera started flying; sleds get a second bake pass
  pulled out.
- **No bloom pass.** Glow = baked light spill + bright emissive shaders + additive
  token halos. Saves a post-processing dependency and 2–4 ms/frame at DPR 2.
- **meshopt, not Draco**: decoder is ~8 KB vs ~75 KB.
- **The v6 studio room still lives at `/workspace`** (noindex; its 150+ tests now
  target it) and the DOM desktop at `/os`. Neither is in the main nav any more.
- **Story only where it can be smooth:** ≥ 900 px, fine pointer, motion allowed.
  Phones, tablets, reduced-motion and no-WebGL2 get the poster + normal layout
  (all content is in the sections below the story either way).
- **No permanent scene tags** (your feedback): part names show on hover, and a click
  flies to that chapter. The flow caption under the scene was removed.
- **Content honesty rules** (from a sourced research pass over your repos,
  handover docs, test reports and GitHub):
  - Named Xeno, TalbotIQ and Apollo Tyres because you listed them tonight;
    **no** client names, account/row counts, internal codes or NDA identifiers.
  - Xeno case study shows the documented work (integrations, production
    debugging, rollback-safe DB changes). **No LLM work is documented at Xeno, so
    none is claimed.**
  - TalbotIQ: architecture-level only, no links (NDA).
  - Apollo time saving shown as "team estimate, not a controlled study".
  - CHECKMATE labelled "R&D · simulated results only".
  - Promptfoo #12391 shown as **open, in review**; Instructor #3011 as **fix shipped
    in v1.18 via maintainers' #3056** (it was closed, not merged). The Streamlit
    typo PR is left out.
  - Loop shown as a June 2026 solo build, **not** as a take-home; its live demo is
    not linked (it was broken in Sept and has not been re-verified).

## Questions for Hari
0. **Review the five "Learned" lines** in `src/content/case-studies.ts` (`story.learned`).
   They are written from decisions documented in your repos, but they speak in your
   voice, so please confirm or rewrite them.
1. **Xeno title**: the offer letter says "FDE - Intern" / "Forward *Development*
   Engineer"; resumes say "Forward Deployed Engineer Intern" or "Software
   Engineering Intern". I used **Forward Deployed Engineer Intern**. OK?
2. **Hero claim**: "I ship LLM features to production" is backed by Axiom (deployed
   on Cloud Run) and Loop, not by Xeno work. Any LLM work at Xeno you can mention?
3. **TalbotIQ NDA**: may TalbotIQ / Axiom be named publicly? Note
   `Hari-builds-ideas/pms-talbotiq` and `talbotiq-web` are **public on GitHub** —
   is that allowed under the NDA?
4. **Apollo**: was "11–15 h → 15 min" measured or endorsed by Apollo? What was your
   personal share of the three-person team? (Copy says "What I built".)
5. **CHECKMATE**: your own notes say "don't publish yet". You asked for it tonight,
   so it is in, clearly labelled as simulated. Keep it?
6. **Loop**: "Loop" or "Loopwise"? Should the live demo be linked once re-verified?
7. **CGPA** 9.07 vs 9.01 (not shown on the site; for the résumé).
8. The Obsidian vault path in `~/.claude/CLAUDE.md` doesn't exist; the active vault is
   `~/Track_of_everything_personal/Personal`.

## Content sources
Case-study facts come from: `~/pms-talbotiq/docs/{HANDOVER,FINAL_TEST_RESULT,AGENT_ARCHITECTURE}.md`,
`~/Apollo-tyres/README.md` + the Apollo vault handoff, `~/Developer/xeno-loop/README.md`,
`~/Downloads/CHECKMATE Workspace/CHECKMATE/{README,docs/RESULTS}.md`, your résumé PDFs
(qualitative bullets only), and `gh pr view` for the open-source PRs.
