# Design System

The spec asked for a real design system with a typographic point of view. Taste is part of
the deliverable, so this is opinionated, not a kit of options.

---

## 1. Point of view: "Workstation in a dark room"

The visitor is looking at a real machine in a calm, dark studio. The **only color is
emitted light** — the screen powering on is a warm-white bloom; everything else is warm
graphite and off-white. This is deliberately near-monochrome.

Why monochrome:
- It is the single most reliable way to read as *premium and senior*. Every slop portfolio
  reaches for a purple→blue gradient; we don't.
- It lets the **screen content** and **motion** carry all the life (Apple-keynote logic).
- Project case studies can introduce their own brand imagery as the rare splash of color —
  controlled, intentional, earned.

Avoid (named in spec, enforced here): cyberpunk, gaming neon, particle spam, generic SaaS
gradients, AI-slop purple-blue blobs.

---

## 2. Color tokens

Defined as CSS variables (OKLCH for perceptual consistency) in `globals.css`, mapped into
Tailwind. Dark is the default and primary theme; a light theme is optional/secondary.

```css
:root {
  /* surfaces — warm graphite, layered, never pure black */
  --bg:            oklch(0.16 0.004 60);   /* #0B0B0C-ish base canvas */
  --surface-1:     oklch(0.19 0.004 60);   /* raised panels */
  --surface-2:     oklch(0.23 0.005 60);   /* cards, menubar */
  --surface-3:     oklch(0.28 0.006 60);   /* hover/active fills */
  --border:        oklch(0.32 0.006 60 / 0.6);
  --border-strong: oklch(0.42 0.008 60);

  /* text — warm off-whites + greys */
  --fg:            oklch(0.96 0.004 80);   /* primary text */
  --fg-muted:      oklch(0.78 0.005 80);   /* secondary */
  --fg-subtle:     oklch(0.62 0.006 80);   /* tertiary, captions */

  /* emitted light — the ONLY warm accent; the "screen on" glow */
  --glow:          oklch(0.97 0.03 95);    /* warm-white screen bloom */
  --glow-soft:     oklch(0.97 0.03 95 / 0.12);

  /* functional accent — used ONLY for focus/active/AI-live states, low saturation */
  --accent:        oklch(0.80 0.07 230);   /* calm steel-blue, never decorative */
  --accent-quiet:  oklch(0.80 0.07 230 / 0.18);

  /* status (sparse) */
  --success:       oklch(0.80 0.10 155);
  --warning:       oklch(0.83 0.10 80);
  --danger:        oklch(0.68 0.16 25);
}
```

Rules:
- `--accent` is **functional only** (focus rings, active nav item, AI typing indicator). It
  is never a background gradient or a decorative flourish.
- Contrast: body text `--fg` on `--bg` and `--fg-muted` on surfaces must meet **WCAG 2.2 AA**
  (≥4.5:1 body, ≥3:1 large/UI). Verified in `accessibility-strategy.md` §contrast.
- The warm hue (`~60–95`) across greys keeps the screen feeling like aluminum + warm light,
  not cold gunmetal.

---

## 3. Typography

Three faces, max. Self-hosted via `next/font` (no layout shift, no third-party request).

| Role | Face | Why |
|---|---|---|
| Display (hero "HARI K", section titles) | **Satoshi** (variable) — or fallback **General Sans** | distinctive, geometric-humanist; original without being loud |
| UI / body | **Geist Sans** (variable) | precise, modern, superb at small sizes; neutral so it doesn't fight the display |
| Mono (boot sequence, kbd, labels, code, metrics) | **Geist Mono** | the "OS/terminal" voice; used for system chrome and technical detail |

> If licensing for Satoshi is a concern at ship time, fall back to a variable grotesk
> already on hand; the *pairing logic* (expressive display + neutral body + mono system
> voice) is what matters. Decide before Phase 5.

### Type scale (rem, 16px base; modular ~1.2 for UI, larger jumps for display)

| Token | size / line-height | use |
|---|---|---|
| `display-xl` | clamp(3.5rem, 9vw, 8rem) / 0.95 | hero "HARI K" |
| `display-l` | clamp(2.5rem, 5vw, 4rem) / 1.0 | section titles |
| `h1` | 2.0rem / 1.1 | case-study titles |
| `h2` | 1.5rem / 1.2 | |
| `h3` | 1.25rem / 1.3 | |
| `body-l` | 1.125rem / 1.6 | lede paragraphs |
| `body` | 1.0rem / 1.6 | default |
| `small` | 0.875rem / 1.5 | captions |
| `mono-sm` | 0.8125rem / 1.4 | boot lines, labels, metrics |

Tracking: display gets slight negative tracking (`-0.02em`); mono labels get positive
tracking + uppercase for the "system" feel (`0.08em`, `text-transform: uppercase`).

---

## 4. Spacing & layout

- **4px base unit.** Scale: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192`.
- Content max-width: `--measure: 72ch` for prose; `--container: 1200px` for layout; full-bleed
  allowed for the cinematic and hero.
- Generous whitespace is part of the premium read. Sections breathe (`96–128px` vertical
  rhythm on desktop, scaled down responsively).
- Radius scale: `--r-sm 6px`, `--r-md 10px`, `--r-lg 16px`, `--r-xl 24px`. Cards `--r-lg`;
  the workspace "window" `--r-xl` to echo macOS.

---

## 5. Elevation & materials

Dark UI: elevation via **surface lightness + subtle border + soft shadow + faint inner
highlight**, not heavy drop shadows.

```
panel:  bg var(--surface-1); border 1px var(--border);
        box-shadow 0 1px 0 oklch(1 0 0 / 0.04) inset, 0 12px 40px -12px oklch(0 0 0 / 0.6)
```

A restrained, slow background ambiance is allowed ("alive but calm"): a single faint
radial of `--glow-soft` that drifts very slowly, or a barely-there grain. No particles.
Frozen under reduced motion.

---

## 6. Motion tokens

Defined once in `src/lib/motion/tokens.ts`, mirrored as CSS vars. Full table in
`animation-plan.md` §1. Summary: `ease-cinematic` (big 3D moves), `ease-out-expo`
(entrances), `ease-standard` (UI), `ease-out-soft` (reveals); durations `micro 120` →
`long 560`. Restraint over flourish.

---

## 7. Iconography & imagery

- Icons: a single consistent set (Lucide), `1.5px` stroke, sized on the 4px grid.
- Imagery: project screenshots framed in the "window" treatment; consistent corner radius
  and border. Every placeholder asset carries a visible `Placeholder` badge.
- No stock-photo gloss, no 3D-render clichés outside the actual MacBook.

---

## 8. Component style primitives (the "OS" vocabulary)

- **Window frame**: rounded `--r-xl`, `--surface-1`, hairline border, traffic-light dots
  (visual only, not functional close buttons — they don't dismiss content).
- **Menubar / dock**: `--surface-2`, mono labels, active item marked with `--accent` (the
  one place color appears in chrome).
- **Chips/tags**: `--surface-3` fill, `--fg-muted`, mono, for tech stacks.
- **Boot lines**: mono, `--fg-subtle` → `--fg` as each resolves, left-aligned, cursor block.

The "OS" metaphor should be felt through **type voice (mono), window framing, and the
menubar**, not through skeuomorphic clutter. Restraint, again, is the brief.
