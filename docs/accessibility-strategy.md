# Accessibility Strategy

Target: **WCAG 2.2 AA.** The governing principle: **the content is never locked behind the
animation.** The 3D cinematic is enhancement; the portfolio is fully usable — keyboard, screen
reader, reduced motion — with the WebGL turned off entirely.

---

## 1. The accessible equivalent (non-negotiable)

Because the "OS" is real, routed DOM (`architecture.md` §1), the accessible experience isn't
a bolted-on alt — it *is* the site:

- Every section is a real route with semantic HTML, rendered server-side. Turn off JS/WebGL
  and you still get the full, navigable portfolio.
- The cinematic `<canvas>` is `aria-hidden="true"` and `role="presentation"` — it carries no
  information a SR user needs, because all of it exists as DOM.
- A persistent **"Skip the animation"** skip-link (and **"Skip to content"**) is the first
  focusable element. "Skip the animation" jumps the scroll/scene straight to the booted
  workspace state and moves focus into the workspace.

---

## 2. Keyboard navigation (entire workspace)

- **Logical tab order** follows visual order; no positive `tabindex`. Interactive elements
  are real `<a>`/`<button>` (or shadcn primitives that render them).
- **Section switching** (the "OS menubar") is a list of real links; operable with
  Enter/Space and arrow keys (roving tabindex within the menubar, `aria-current="page"` on
  the active item).
- **No keyboard trap** anywhere. The assistant panel and any dialog/lightbox use a focus
  trap *while open* with `Esc` to close and focus restoration to the trigger.
- **Visible focus** on every interactive element: 2px `--accent` ring with offset, meeting
  WCAG 2.2 **2.4.11 Focus Not Obscured** and **2.4.13 Focus Appearance**. Never
  `outline: none` without a replacement.
- The cinematic is **not** in the tab order (it's presentational). Scroll-driven content has
  keyboard-reachable equivalents; nothing requires a scroll gesture to access.
- **Target size** (2.5.8): interactive targets ≥ 24×24 CSS px (we use ≥ 44px for primary).

---

## 3. Focus management when sections switch

Section changes are client soft-navigations, so we manage focus manually (SPA a11y):

1. On section change, move focus to the new section's heading (`<h1>`/`<h2 tabindex="-1">`)
   or a section landmark wrapper.
2. Announce the change via a polite `aria-live` region ("Projects. 4 case studies.").
3. Preserve and restore per-section scroll/focus when returning (stored in
   `useWorkspaceStore`).
4. Update `document.title` per section (also good for SEO/history).
5. Respect deep links: landing on `/work/apollo-tyres` focuses that case study's heading.

---

## 4. `prefers-reduced-motion`

Detected once, drives `usePrefsStore`, re-evaluated on change. Behavior table is in
`animation-plan.md` §6. Essentials:

- The pinned scroll cinematic is **not created** under reduced motion; the scene jumps to the
  booted pose (or shows the poster).
- Framer Motion via `<MotionConfig reducedMotion="user">`; reveals become instant.
- Background ambiance frozen. Boot lines shown complete. Assistant text not "typed."
- Parallax/auto-playing motion disabled. Any unavoidable motion respects 2.3.3
  (Animation from Interactions) and 2.2.2 (Pause/Stop/Hide) — the background drift, if any,
  is ≤5s or pausable.

---

## 5. Screen-reader narrative

- **Landmarks**: `<header>` (skip links + chrome), `<main>` (content), `<nav>` (section
  switcher), `<footer>` (contact). One `<h1>` per page; logical heading hierarchy.
- **The hero** reads as: name (`<h1>`), current role (the RoleSwitcher exposes a stable
  accessible label, e.g. `aria-label="Hari K — AI Engineer, Software Developer, Product
  Builder, Machine Learning Engineer, Research Enthusiast"`; the visual rotation is
  decorative and `aria-hidden`, so SR users get the full list, not a flicker).
- **Boot sequence** is decorative (`aria-hidden`); the workspace it reveals is the real
  content. A SR user who skips the animation lands directly in the workspace.
- **Images**: meaningful `alt` for screenshots/diagrams; decorative images `alt=""`.
  Architecture diagrams get a text description (figure + figcaption or `aria-describedby`).
- **Live regions**: section changes (polite), assistant responses (polite), tool-call
  navigation ("Opening Apollo Tyres project") announced before the route changes.

---

## 6. The AI assistant a11y

- Launcher is a labelled `<button>` (`aria-expanded`, `aria-controls`).
- Panel is a labelled region/dialog; on mobile (full-screen sheet) it's a modal dialog with
  focus trap + `Esc`; on desktop (non-modal popover) focus is not trapped but `Esc` closes.
- Message list: `role="log"` `aria-live="polite"` `aria-relevant="additions"`. Streaming text
  updates politely (debounced so SR isn't spammed per token).
- Composer: real `<textarea>` with a visible label, `Enter` to send / `Shift+Enter` newline,
  send is a real button. Status ("Hari AI is thinking…") announced.
- **Tool-driven navigation** is announced and is also a real navigation (history entry), so
  it's reversible with the back button — never a silent context jump.
- Errors are announced (`role="alert"`) with a recovery affordance.

---

## 7. Color & contrast

Tokens chosen to pass AA (`design-system.md` §2):

| Pair | Ratio target |
|---|---|
| `--fg` on `--bg` | ≥ 7:1 (AAA-ish for body) |
| `--fg-muted` on `--surface-1/2` | ≥ 4.5:1 |
| `--fg-subtle` (captions/large only) | ≥ 4.5:1 at ≥18.66px/bold, else bump to `--fg-muted` |
| UI borders / focus ring `--accent` | ≥ 3:1 against adjacent (1.4.11 Non-text Contrast) |
| Active nav (`--accent`) text/icon | ≥ 4.5:1 |

- **Never color-only**: active nav uses `aria-current` + a shape/underline, not just hue;
  status uses icon + text, not just red/green.
- *Planned*: automated contrast checks in CI + manual spot-checks, re-confirmed when tokens
  change. **Today there is no automated contrast check.** What is actually verified: the
  Playwright suite asserts one `h1` per route, the lightbox keyboard contract, focus return
  and `aria-live` announcements, and Lighthouse's accessibility category scores **100** on
  every route (which includes its contrast audit) — see `DEPLOYMENT.md` §3.

---

## 8. Forms, motion-safety, and robustness

- Any form (contact, composer) has labels, error text tied via `aria-describedby`,
  `aria-invalid`, and no reliance on placeholder-as-label.
- **2.5.7 Dragging Movements**: nothing requires a drag; the scroll cinematic has the
  skip-link equivalent.
- **2.4.7 / 2.4.11 / 2.4.13** focus visibility & not-obscured: chrome (sticky menubar) must
  not cover the focused element — scroll-padding accounts for it.
- Respect `forced-colors` / Windows High Contrast: ensure focus and borders survive (test
  with `forced-colors: active`).
- Zoom to 200% (1.4.4) and 400% reflow (1.4.10) without loss of content or horizontal scroll.

---

## 9. Testing & CI

- **Automated**: ESLint `jsx-a11y` — **in place** (`npm run lint`). Lighthouse a11y ≥ 90 —
  **met**, 100 on every route measured. `axe-core` / `@axe-core/playwright` on each route —
  **in place** (`e2e/a11y.spec.ts`): WCAG 2.0/2.1/2.2 A + AA on all 7 routes, the 404 page,
  and the open lightbox dialog. **0 violations** at the time of writing. Scans run with
  reduced motion emulated so they read the settled page, not a mid-transition opacity.
- **Manual checklist per phase** (*aspirational — no record of a completed pass exists in
  this repo*): keyboard-only walkthrough, VoiceOver (macOS/iOS) + NVDA pass, reduced-motion
  pass, 200%/400% zoom, forced-colors, focus-order audit. Reduced-motion is the one item now
  covered automatically (an e2e fallback spec).
- **Definition of done** for any interactive feature includes its keyboard + SR path, not
  just the mouse path.
- **Also asserted in `e2e/a11y.spec.ts`**, because axe cannot check these: every `<img>`
  has an `alt` attribute that is either explicitly empty (decorative) or meaningful — the
  filename, a redundant "image of…" prefix, or fewer than 3 characters all fail; heading
  order never skips a level and there is exactly one `h1` per route (headings inside the
  `inert` 3D workspace are excluded, since they are not in the reading order); and the
  JSON-LD parses with real `@context`/`@type` and absolute URLs.
- Fixed by this pass: the lightbox's full-bleed backdrop button carried the same
  `aria-label` as the visible X, so a screen reader announced "Close image viewer" twice
  for one visible control. The backdrop is mouse-only by design and is now `aria-hidden`
  (safe because `tabIndex={-1}` keeps it out of the tab order).
