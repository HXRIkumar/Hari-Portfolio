# Deployment readiness — local candidate

This is a **release checklist, not evidence of a public deployment**. No hosting
project, DNS record, tracking service, paid feature or public release is created
by these checks. The September measurements in older documents are historical;
rerun the gates on the exact candidate being released.

## Repeatable gates

Use Node **22.19 or later within 22.x**: Lighthouse 13.5.0 requires `>=22.19`.
The inspected local runtime is **22.23.1**; verify the actual CI/deployment
runtime too. Keep the lockfile and use `npm ci` in a clean checkout/CI job.
Do not reinstall over a running development server or run a build concurrently
with `next dev` sharing `.next`.

```bash
npm run check:release
npm run check:studio
npm run test:release
npm run typecheck
npm run lint
npm run build
npm run check:release -- --built
npm run test:e2e:run
npm run test:webkit
```

`check:release` is read-only and offline. It checks the Node major, required
scripts and notices, literal public-asset references, obvious secret/private-file
markers, and downloadable tar contents **without extracting or executing them**.
It does not fetch links, run a browser, certify security or measure performance.
The credential scan is deliberately described as a heuristic, not a guarantee.

Read [Dependency audit](DEPENDENCY-AUDIT.md) for the dated security snapshot and
retest commands: production-package audit reports zero matching advisories, while
12 high development-tool entries remain from two upstream advisories. These are
recorded limitations, not proof of runtime exploitability or a clean full audit.
Recheck the exact lockfile before release; do not use forced major upgrades or
the audit tool's proposed downgrades just to suppress warnings.

`--built` additionally inspects the existing production build's canonical/social
metadata and required routes. It does not rebuild stale output for you.
`--production` requires a non-placeholder public HTTPS origin and matching built
metadata; a localhost candidate is intentionally blocked by that mode.

Before the final candidate build, set `NEXT_PUBLIC_SITE_URL` to the approved
production origin in the deployment environment. Rebuild after changing it.
Then run `npm run check:release -- --production` in that same environment. A
successful check validates URL structure and build consistency, **not domain
ownership, DNS, availability, link destinations or permission to publish**.

## Required owner choices / review

- Choose the public domain and authorize the actual deployment. No public domain
  is invented or purchased by this implementation.
- The current résumé app requests the latest résumé by email. The unapproved
  placeholder was moved out of `public/` to
  `assets/archive/hari-k-resume-placeholder.pdf` so it cannot be shared as a real
  résumé. Supply/approve a real PDF before linking a download; the current
  request-by-email flow can ship without one.
- Keep private employer/client names, contacts and artifacts out of published
  screenshots and downloadable material. Review them visually, not only with a
  string scanner. Never upload permission-chat screenshots.
- Retain `docs/STUDIO-SOURCES.md` and `docs/licenses/henry-portfolio-MIT.txt` with
  redistributed source. Do not describe adapted furniture topology as original.
  Retain the Poly Haven plant provenance record as well; its source is CC0.
- Confirm the existing Satoshi font license for the intended publication scope
  or substitute the already self-hosted Geist/system fonts. Do not claim a license
  review has been completed by this preflight.
- Review each outbound project/demo link immediately before release. Portfolio
  evidence should distinguish demos, verified functionality and private work.

## Environment and telemetry

The website has no required API keys, paid service, database or AI inference call.
Its real project content, studio and local interactive demos work without env
configuration. The optional settings are:

| Variable | Purpose | Release handling |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical, OG, sitemap and JSON-LD base | Set the final HTTPS origin before building. Never copy localhost into Production. |
| `NEXT_PUBLIC_CLARITY_ID` | Optional recording integration | Leave empty unless explicitly approved and privacy configuration reviewed. |
| `VERCEL`, `VERCEL_ENV` | Platform-provided telemetry gate | Vercel components render only for `VERCEL=1` + `VERCEL_ENV=production`. Do not fake these for local QA. |
| `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL` | Existing canonical fallback | Used when no explicit origin is set. Prefer an explicit approved domain. |

Vercel Analytics/Speed Insights components no longer mount in local or Preview
builds. This prevents requests to unavailable local platform endpoints; it does
not enable dashboard products or guarantee a free plan. Enabling a product,
accepting charges or adding Clarity is a separate owner decision. Before any
recording integration is enabled, review its masking and consent requirements
for the intended audience and jurisdiction. Never treat “after interactive” as a
privacy safeguard.

`.env.example` leaves the canonical variable empty, making it safe to copy for
local work. `.vercelignore` excludes editable Blender assets, local QA output and
local env files from CLI uploads; optimized website assets remain in `public/`.
Source control ignore rules are not a substitute for reviewing the final upload.

The editable v6 Blender file is about 154 MB and is **not a website runtime
dependency**. Keep it backed up privately. Before a future Git-based release,
choose an explicit source-asset storage approach (for example, an approved LFS
setup or separate private archive); do not blindly stage the large dirty tree
or presume a normal Git hosting upload will accept this file. No LFS/account
configuration or upload has been performed here. CLI deployment preparation
already excludes the entire `assets/` directory through `.vercelignore`.

The ContentOps starter's loopback URLs are intentional **downloaded demo setup**,
not public portfolio links. They require the recipient to run that project
locally. Its authenticated workflow credential names are references, not API
tokens. A remote ContentOps backend is not deployed with this portfolio.

## Final preview and production verification

After all implementation changes are included in one build:

1. Run the full Chromium suite, focused WebKit suite, and keyboard-only paths.
   Verify direct `/work`, case-study and `/contact` routes without WebGL.
2. Check the actual native-GPU path: initial idle, hover → click entry, direct
   entry, back to room, manual exploration and paused/hidden idle. Capture fresh
   measurements; screenshots alone do not prove smoothness.
3. Measure desktop and mobile loading on the production candidate, including
   no-WebGL, reduced motion and Save-Data. Run performance tests without Blender
   rendering or competing test browsers. Report observed hardware and limitations.
4. Visually inspect phone, tablet and laptop layouts, social-card images, project
   galleries, contrast and focus. Automated accessibility is not a full screen-reader
   certification; perform a VoiceOver/NVDA smoke test before broad sharing.
5. Only after deployment is authorized, verify the real HTTPS URL, redirects,
   favicon, OG image, sitemap, robots, cache headers and external project links.
   Check Preview protection/noindex and the final Production indexing decision.
   Confirm no `localhost` or private-IP URLs appear in share metadata.
6. If enabled, verify analytics endpoints on the actual platform. Otherwise
   verify that no tracking requests are made. Do not silently enable a dashboard
   product just to make a console warning disappear.

Preserve the current source and editable Blender versions, record the final build
ID and test results, and inspect the staged diff before any eventual commit/push.
This working tree contains substantial pre-existing changes; “build passes” does
not mean all of those changes are reviewed or commit-ready.

## Technical references

- [Next.js metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata):
  metadata stays in Server Components and is emitted by the framework.
- [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables):
  `VERCEL` identifies platform exposure; `VERCEL_ENV` distinguishes Production,
  Preview and Development. System-variable exposure must be enabled on the project.
- [Vercel Web Analytics setup](https://vercel.com/docs/analytics/quickstart):
  dashboard enablement creates platform analytics routes after a deployment.

These references inform configuration; they are not authorization to deploy or
enable a service. No test counts or Lighthouse scores are asserted in this file.
