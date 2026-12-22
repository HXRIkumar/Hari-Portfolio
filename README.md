# hxri.dev

My personal site. I'm Hari K, an AI engineer in Chennai. The site shows the LLM agents and evals I've built, with the numbers behind them, plus my experience and résumé.

It's built with Next.js 15 (App Router), React 19 and TypeScript, and deployed on Vercel.

## Run it

You need Node.js 22.

```sh
npm ci
npm run dev        # http://localhost:3000
```

## Test it

```sh
npm run lint
npm run typecheck
npm run build
npm run check:release -- --built   # release checks against the build
npm run test:e2e                   # builds, then runs Playwright against next start on port 3100
```

`npm run test:e2e:run` runs the Playwright tests against an existing build. CI runs all of these on every push and pull request to `main`.

## Layout

```
app/          routes: /, /work, /work/[slug], /about, /resume
src/content/  site config and content data
e2e/          Playwright tests
scripts/      release checks
```
