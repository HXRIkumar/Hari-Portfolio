# Prototype D: running it and releasing it

A static page in `public/proto/d/` (`index.html`, `d.css`, `d.js`), with two parts that load when they
are needed: `ask.js` and `run.js`. The Ask endpoint is `app/api/ask/route.ts`.

```bash
npm run build && npm start   # then open http://localhost:3000/proto/d
```

## Ask

- What it may say lives in `src/ask/evidence.ts`: reviewed records, all already public, each with its test
  conditions. I change a fact there, not in a prompt.
- Without a key it looks records up and shows the reviewed text. With `OPENAI_API_KEY` and `OPENAI_MODEL`
  set on the server, a model writes the answer from the same records. The page says which one it is.
- Limits: 240 characters a question, 40 questions and 12 model answers per visitor in five minutes,
  `ASK_DAILY_LIMIT` model answers a day, 900 output tokens a request, 20 seconds. The counters live in memory,
  so each server instance has its own. The real ceiling is the monthly budget on the OpenAI project: set it first.
- Questions are not logged. OpenAI is asked not to store them (`store: false`).
- Tests: `npx playwright test e2e/ask.spec.ts`. They use a local stub and never call OpenAI.

## Clips

`CLIPS` in `d.js` is the one list for cards and case studies. A new recording needs `SLUG.mp4` and
`SLUG-poster.webp` in `media/`, its real width and height in `CLIPS`, and, where they exist, `captions`,
`transcript` and `full`. Drop `below: true` once the poster keeps its bottom-right corner clear for Play.

## Before it goes public

- [ ] Canonical link, and `og:title`, `og:description`, `og:url`, `og:image` (1200 × 630), `twitter:card`
- [ ] A real favicon. The page declares a transparent one on purpose, so no other icon shows
- [ ] Remove `<meta name="robots" content="noindex">`, then check `robots.txt` and add the page to the sitemap
- [ ] Signed out, in a clean browser: `/proto/d`, `/proto/d/` and `/proto/d#work` open with fonts, logos and posters
- [ ] Signed out: every clip, poster and caption file returns its own content type, and
      `curl -sI -H "Range: bytes=0-511" URL.mp4` returns `206` with a `Content-Range`
- [ ] A real iPhone and Safari on a Mac: first scroll, section stops, the landing, sound on Kist
- [ ] Ask with the real key: one answer, one follow-up, one question it should refuse
