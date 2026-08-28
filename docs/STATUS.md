# Hari K — Portfolio OS · Status

_A shareable "what's built and how it works" overview. Written for a designer or
engineer who hasn't seen the code. Last updated: 2026-06-21._

---

## 1. The concept

A personal portfolio that reads as a **product, not a template**. The metaphor: you
*enter Hari's workspace*. The page opens on a cinematic **3D MacBook**; as you scroll, the
laptop turns to face you, opens, powers on with an Apple logo, and **boots into a real,
usable website rendered inside its screen** — a "portfolio OS." Restraint over flash:
tasteful, calm, distinctly Apple-premium.

The 3D is theatre. The actual content (About, Work, Contact) is real, routed, crawlable
HTML — it works with WebGL off, on phones, and for screen readers.

---

## 2. The user flow (top to bottom)

1. **Hero.** A closed MacBook sits to the right, in a faint **dark-studio atmosphere**
   (barely-there graphite/navy depth + a soft vignette + film grain — depth you sense, not
   effects you see). An identity block on the left — portrait, "HARI K", a rotating one-line
   identity, a sharp tagline, and two buttons (Explore Projects / Download Résumé). A soft
   light tracks your cursor across the dark lid so it feels alive. A quiet "Scroll to
   explore" cue sits at the bottom.
2. **Scroll → boot.** As you scroll, the laptop flies to center, the lid opens at a steady
   pace, and the screen wakes — the **Apple logo is already loading on the screen as it
   opens**, holds through the fully-open moment, **dissolves to a brief time-aware greeting**
   (e.g. "Good evening"), then crossfades to the site. It's one continuous boot — a clean
   logo → greeting → content dissolve, never discrete stages.
3. **In-screen browser.** A real browser window fills the laptop's screen — traffic-light
   chrome, **About / Work** tabs, an address pill (`harik.dev/…`). Content starts at the
   top of **About** and holds; as you keep scrolling it **scrubs About → Work** as one
   continuous motion (the tab + address update with it). Clicking a project opens its
   **case study** inside the browser (the page scroll locks while you read it).
4. **Recede.** Scroll past and the **whole laptop fades and recedes** as one object.
5. **Journey.** A 2023 → 2026 timeline (foundations → ML projects → products → production
   AI) with a scroll-drawn progress line.
6. **Contact.** The closing beat: a **faux terminal** that "prints" the ways to reach Hari
   — `$ contact --list` revealing email, GitHub, LinkedIn, and résumé as real links.

On phones / reduced-motion / no-WebGL, the same content is shown as a clean **flat,
stacked layout** (no 3D) — hero, About, Work — with Journey and Contact below.

---

## 3. Sections that exist now

| Section | Where | Notes |
|---|---|---|
| **About** | In-screen browser tab + flat fallback | **Editorial**: a narrative lead, a compact "Current Focus" list, and a "Selected Technologies" row (not a big-card grid) |
| **Work** | In-screen browser tab, `/work`, `/work/[slug]` | **4 projects**, each with a full case study (problem / approach / outcomes / stack) |
| **Journey** | Home, below the laptop | 2023 → 2026 timeline with a **progression that peaks at 2026** (the present is largest/brightest + a "Now" marker); absorbed the old "Experience" section |
| **Contact** | Home closing section + `/contact` | A short **human closing statement** ("…building tools people choose to use") then a terminal-style block; includes the résumé download |

The in-screen browser is tuned for **pro-app density** (Linear/Vercel/GitHub feel): thin
chrome that recedes, small type, compact spacing, clean hierarchy — a real site running on
a laptop, not a screenshot.

Removed/merged: a separate **Experience** page (career/education/skills) was folded into
**Journey**. Old links `/experience` → home and `/resume` → contact now redirect.

The 4 projects: **Talbotiq PMS**, **Apollo Tyres CAD Tool**, **Smart Resume AI**,
**Machine Learning Projects**.

---

## 4. Tech stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict).
- **Styling:** Tailwind CSS v4 (CSS-first tokens), self-hosted fonts (Satoshi display,
  Geist sans/mono).
- **3D:** React Three Fiber + drei + three.js; a compressed MacBook GLB.
- **Motion/scroll:** Lenis (smooth scroll) + GSAP ScrollTrigger, wired to a single
  animation loop; Framer Motion for small DOM interactions.
- **State:** Zustand for discrete UI state; **per-frame motion never goes through React.**
- **Hosting:** Vercel.

---

## 5. Key technical approach (how the trick works)

**The core idea — real DOM over a projected screen rectangle.** We do *not* render the
website as a texture inside Three.js. Instead, every frame we take the four corners of the
laptop's 3D screen, project them to 2D screen pixels, and position a **real HTML browser
element** exactly over that rectangle. So the "website in the laptop" is genuine,
selectable, accessible DOM — it just happens to sit on top of the 3D screen. When settled,
the camera is placed **perpendicular** to the open screen and pulled back so the whole
laptop is framed like an Apple product shot; the projected rectangle is therefore a clean
match for the screen's true **1.54 aspect ratio** (a real MacBook's).

**The 3D laptop.** One GLB model. The lid's meshes are grouped onto a hinge pivot and
rotated about the measured hinge axis to open/close. Lighting is deliberately dim, large,
and soft (a "workstation in a dark room") so the aluminium reads as a gradient, not a
blown-out hotspot. The screen is a black panel whose backlight ramps up during boot.

**The scroll system.** A single requestAnimationFrame loop reads the scroll position once
per frame and writes plain values to shared objects (open progress, content scrub, screen
rectangle). The 3D scene and the browser read those values in their own loops. **Nothing
about per-frame motion is React state**, so scrolling never triggers re-renders. A tall
"track" section (370vh — `TRACK_VH` in `HomeExperience.tsx`; measured at 3330px on a
900px-tall viewport) drives the whole sequence; the laptop stays pinned (sticky) while
its progress is scrubbed, then releases into Journey.

**The boot choreography.** Lid-open, screen wake, Apple-logo fade, and browser handoff are
overlapping curves on the same scroll timeline — tuned so there's no dead-black gap and no
perceptible lag between stages.

**Performance.** Three.js is **not** in the landing's first-load JavaScript — it's loaded
lazily. A capability gate routes phones, low-end GPUs, reduced-motion, and no-WebGL users
to the flat fallback (zero Three.js).

Measured 2026-08-28 (Lighthouse 13.4.1, `next start` on localhost, Apple M4): desktop
**97–98** performance on `/` and **100** on `/work`, `/contact` and the case studies;
accessibility **100** and SEO **100** everywhere; best-practices **96** everywhere (the
two `/_vercel/*` beacon 404s, which resolve on Vercel). Desktop LCP 0.7–1.2s, TBT 0ms,
CLS 0. **Mobile `/` is 84 with LCP 4.5s** — the hero photo, served through `/_next/image`
without `fetchpriority=high` on its preload, is the LCP element. Full table and how to
reproduce: `docs/DEPLOYMENT.md` §3.2. The older "100 across the board / mobile 99" figures
did not reproduce.

**Accessibility.** Every section is a real SSG route, crawlable and keyboard/screen-reader
usable with WebGL off. The rotating identity line, decorative motion, and the boot are all
hidden from assistive tech or given a static path; reduced-motion is respected throughout.

---

## 6. Real vs. placeholder (honest)

| Item | Status |
|---|---|
| Portrait photo | **Real** (`/images/hari.webp`) |
| Email | **Real** (`hari.k@talbotiq.com`) |
| Apple-logo boot mark | **Real asset present** (trademark use is Hari's call) |
| Overall structure, flow, copy tone | **Real / final-ish** |
| Project case-study details (metrics, write-ups) | **Owner-supplied prose in `src/content/projects.ts`** — treat every figure in it as the owner's claim, not something this repo verified |
| Project screenshots | **Real** — real captures under `public/images/projects/<slug>/`; no `placeholder: true` remains on any project cover |
| Per-project architecture diagrams | **Placeholder** — badged section on each case study, awaiting owner-verified diagrams |
| Résumé PDF | **Placeholder** — a stub file |
| GitHub / LinkedIn handles | **Placeholder** — `hari-k` |
| Journey entries, focus areas, interests | **Realistic placeholder** — to be confirmed |

Anything not yet real shows a visible **"Placeholder"** badge so nothing fake reads as
final. A full content-swap checklist exists (paths + formats for each field).

---

## 7. Known open issues / honest caveats

- **Logo-hold is scroll-speed dependent.** The ~1s Apple-logo hold is driven by scroll
  position, not a timer, so a very fast flick shortens it. Acceptable; could be made
  time-based if desired.
- **In-screen experience is desktop-only.** Phones/reduced-motion get the flat fallback by
  design — the laptop boot and in-screen browser aren't shown there.
- **Closed hero laptop is intentionally dark.** The cursor edge-light lifts it, but it's
  restrained by design (matte, calm). Could be brightened if it reads too dark.
- **In-screen layout responds to the viewport, not the browser's own width** (so it uses
  the desktop 2-column layout inside the screen). Looks right at typical sizes; a true
  container-responsive pass is a possible upgrade.
- **Project imagery is placeholder.** The Work grid and case studies need real screenshots
  to feel fully credible.

---

## 8. Planned but NOT built yet

- **Per-tech brand logos.** Skills/stack chips (TypeScript, Python, React, etc.) should
  eventually show their brand icons — would appear on the About focus areas, the case-study
  **Stack** chip rows, and anywhere tech is listed. _Recorded for later._
- **Hero redesign.** A premium-portfolio hero redesign is planned; Hari will provide
  inspiration/reference images. _Recorded for later._
- **Heavier micro-interactions** (recorded as possible later polish, deliberately NOT built
  now to keep restraint): keyboard/cursor glow on the closed lid, shifting screen
  reflections, and similar. Atmosphere + hierarchy + storytelling first.
- **Held feature ideas** (deliberately deferred until real content lands): an "Ask Hari" AI
  assistant docked in the workspace; live mini-demos embedded in case studies; per-project
  accent theming of the browser chrome; in-browser ⌘K / keyboard tab navigation.
- **Real content swap.** Replacing all placeholders with Hari's real bio, project details,
  screenshots, résumé, and links (checklist already prepared).

---

_Build status: `dev`, `build`, `lint`, and `typecheck` all pass. The site is fully
navigable today with placeholders clearly marked._
