# Hari K — portfolio

Portfolio of an AI & Forward Deployed Engineer. A scroll-driven 3D model of an AI system, built in Blender, tells the story; five case studies and their measured results back it up.

**Live at [hxri.dev](https://hxri.dev)**, deployed on Vercel from `main`.

![The home page: a 3D AI system beside the hero copy](docs/screenshot.webp)

## What's interesting

- **A 3D story that costs almost nothing up front.** The page paints a poster first. three.js, the model and its lighting bake load only after the visitor interacts or the page goes idle: about 630 KB, roughly 360 KB over the wire. Reduced motion, Save-Data, low-memory devices and missing WebGL2 keep the poster.
- **Baked, not lit.** The scene is modelled and light-baked in Blender, exported to glTF with meshopt, and rendered unlit. The camera follows scroll through five chapters, framed so the model never covers the copy.
- **Case studies as stacked cards.** CSS `position: sticky` plus scroll-driven animations, with no scroll listeners. Browsers without scroll-timeline support simply stack the cards.
- **Every number has a source.** Copy lives in typed files under `src/content/`, and each metric is measured, or labelled as an estimate or a simulation.
- **Checked in CI.** Strict TypeScript, ESLint, release-asset checks, `npm audit`, a production build, and Playwright end-to-end tests with axe accessibility scans.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · React Three Fiber + drei · three.js · Blender · Playwright · axe-core · GitHub Actions

## Run it

Requires Node.js 22.

```sh
npm ci
npm run dev        # http://localhost:3000
```

```sh
npm run typecheck && npm run lint
npm run test:e2e   # production build + Playwright
```

## Layout

```
app/                         routes: home, /work, /work/[slug], /case-studies/[id], /contact
src/content/                 all copy, case studies and metrics
src/components/home/         hero, scroll story, work cards
src/components/home/scene/   three.js scene, camera path, story timing
scripts/blender/ai-scene/    Blender build script for the 3D scene
scripts/build-covers.mjs     project cover images
e2e/                         Playwright tests
```

Third-party asset credits are in [docs/STUDIO-SOURCES.md](docs/STUDIO-SOURCES.md) and [docs/licenses](docs/licenses/).
