# Analytics & User-Behavior Tracking

Privacy-friendly analytics for the production deployment: **Vercel Analytics**
(page views / visitors), **Vercel Speed Insights** (real-user Core Web Vitals),
and **Microsoft Clarity** (session recordings, heatmaps, scroll/click maps,
rage-click detection).

Everything loads lazily / `afterInteractive`, none of it is in the LCP path, and
nothing collects data locally by default. No IDs or secrets live in the repo.

| Tool | Needs env var? | Collects when |
|---|---|---|
| Vercel Analytics | No | Only on the Vercel deployment |
| Vercel Speed Insights | No | Only on the Vercel deployment |
| Microsoft Clarity | `NEXT_PUBLIC_CLARITY_ID` | Only when the var is set |

Implementation: `app/layout.tsx` renders `<Analytics />`, `<SpeedInsights />`, and
`<Clarity />`; the Clarity snippet lives in `src/components/analytics/Clarity.tsx`.

---

## 1. Enable Vercel Analytics

`@vercel/analytics` is installed and `<Analytics />` (from `@vercel/analytics/next`)
is in the root layout. There is no code or key to add. To turn it on:

1. Deploy the project to Vercel.
2. Vercel dashboard → your Project → **Analytics** tab → **Enable**.

Off Vercel (local dev, other hosts) the beacon is a no-op, so it "only begins
collecting after deployment to Vercel," as required.

## 2. Enable Vercel Speed Insights

`@vercel/speed-insights` is installed and `<SpeedInsights />` (from
`@vercel/speed-insights/next`) is in the root layout. No key required.

1. Deploy to Vercel.
2. Vercel dashboard → your Project → **Speed Insights** tab → **Enable**.

It reports real-user Core Web Vitals (LCP, CLS, INP, …) from production traffic.

## 3. Create a Microsoft Clarity project

1. Go to <https://clarity.microsoft.com> and sign in (Microsoft / Google / email).
2. **Add new project** → name it (e.g. "Hari K Portfolio") → set the site URL to
   your production domain.
3. Open the project → **Settings → Overview** and copy the **Project ID**
   (a short alphanumeric string). This ID is public — it ships in client HTML and
   is not a secret — but we still keep it out of the repo so each environment owns
   its own.

## 4. Place `NEXT_PUBLIC_CLARITY_ID` locally

Local dev does not need Clarity. Only add the ID locally if you want to test the
snippet against your Clarity project.

```bash
cp .env.example .env.local        # if you don't have .env.local yet
# then edit .env.local:
NEXT_PUBLIC_CLARITY_ID=your_clarity_project_id
```

`.env.local` is gitignored (see `.gitignore`), so this never gets committed.
If the variable is absent, `<Clarity />` renders nothing — dev and previews stay
clean. Restart `npm run dev` after changing env vars.

## 5. Configure `NEXT_PUBLIC_CLARITY_ID` in Vercel

1. Vercel dashboard → your Project → **Settings → Environment Variables**.
2. Add:
   - **Key:** `NEXT_PUBLIC_CLARITY_ID`
   - **Value:** your Clarity Project ID
   - **Environments:** Production (and Preview, if you want recordings on previews).
3. **Redeploy** so the value is inlined into the build (`NEXT_PUBLIC_*` vars are
   read at build time).

## 6. Verify Vercel Analytics is receiving data

1. After deploy + enable, open the production site and click around a few pages.
2. In the browser DevTools → **Network**, filter for `/_vercel/insights` — you
   should see `view` / `event` beacons returning `204`.
3. Vercel dashboard → **Analytics** shows page views within ~30 seconds to a few
   minutes. (Speed Insights data under the **Speed Insights** tab can take a bit
   longer since it needs real-user samples.)

## 7. Verify Clarity session recordings

1. Confirm `NEXT_PUBLIC_CLARITY_ID` is set in the environment you're testing and
   the site has been redeployed.
2. Load the production site. In DevTools → **Network**, look for a request to
   `https://www.clarity.ms/tag/<your-id>` (status `200`) and, shortly after,
   beacons to `clarity.ms`.
3. Browse for 20–30 seconds, scroll, click around (this generates a recording).
4. Clarity dashboard → **Recordings** shows the session within a few minutes;
   **Heatmaps** populate after a handful of sessions.

If you see nothing: the ID is wrong/blank, the deploy predates the env var, or an
ad/tracker blocker is dropping `clarity.ms` (expected for some visitors).

## 8. Privacy considerations

- **Cookieless & anonymous by design.** Vercel Analytics/Speed Insights do not
  use cookies and don't collect personally identifiable information. We never call
  Clarity's `identify()`, so visitors aren't tied to a personal identity.
- **Masking.** Clarity masks the contents of input fields by default. This
  portfolio has no forms or text inputs, so there's little sensitive input to
  begin with. For belt-and-suspenders, set the project's text-masking level in the
  Clarity dashboard → **Settings → Masking → "Mask all text"** (or keep the default
  "Balanced," which already masks sensitive content). Masking level is a dashboard
  setting, not a code flag. To force masking on a specific element if you ever add
  one, add `data-clarity-mask="true"`; to explicitly keep something visible, use
  `data-clarity-unmask="true"`.
- **No extra PII.** We don't pass custom user data, emails, or identifiers to any
  analytics tool. The contact email/phone shown on the page are intentionally
  public content, not analytics data.
- **Transparency.** The footer carries a visible note: *"This site uses
  privacy-friendly analytics to understand how visitors use it."*
- **Loading.** All analytics load after the page is interactive, so tracking can't
  block rendering or capture anything before the user actually sees the page.

## 9. No IDs or secrets committed

- No Clarity ID, Vercel token, or any secret appears in source. The Clarity ID is
  read exclusively from `process.env.NEXT_PUBLIC_CLARITY_ID`
  (`src/components/analytics/Clarity.tsx`).
- `.env.local` and `.env` are gitignored (`.gitignore`); only `.env.example` (with
  an **empty** `NEXT_PUBLIC_CLARITY_ID=`) is tracked.
- Vercel Analytics and Speed Insights need no keys at all.

Quick audit:

```bash
# should return nothing
grep -rn "clarity.ms/tag/" src app | grep -v "NEXT_PUBLIC_CLARITY_ID"
git grep -n "NEXT_PUBLIC_CLARITY_ID" -- '*.local'   # should be empty
```
