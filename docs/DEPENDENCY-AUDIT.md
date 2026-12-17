# Dependency audit — 22 October 2026

Local, lockfile-based snapshot after the dependency maintenance pass. This is
**not a penetration test, proof of exploitability, or a deployment approval**.

| Check | Observed result |
| --- | --- |
| `npm audit --omit=dev --json` | **0 reported production dependency vulnerabilities** |
| `npm audit --json` | **12 high, 0 critical**, all development-only dependency paths |
| Underlying advisories | **2**; the other entries propagate those findings through parent packages |
| Inspected versions | Node **22.23.1**, Next.js **15.5.28**, Sharp **0.35.5**, `eslint-config-next` **15.5.28**, Lighthouse **13.5.0** |

A zero production count means the advisory database reported no matching known
issues in that dependency subset at this check. It does not establish that every
runtime code path, build tool, server configuration, or future release is safe.

## Changes and remaining findings

Compatible package updates were applied. The unused `@lhci/cli` wrapper was
removed and Lighthouse declared directly: no Lighthouse CI configuration,
upload, or `lhci` command was found in this repository or its CI workflow.
The performance harness already invokes `node_modules/lighthouse/cli/index.js`.
This removes unnecessary tooling without removing the measurement capability.
Lighthouse changed from 12.6.1 to 13.5.0, so new results must record their tool
version rather than being treated as directly comparable old measurements.

| Root advisory | Installed path and reported condition | Fix availability / decision |
| --- | --- | --- |
| `braces` — [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) | `eslint-config-next → @next/eslint-plugin-next → fast-glob → micromatch → braces@3.0.3`. The report concerns excessive recursion from deeply nested input patterns. | No patched published version was available when checked; npm's latest was 3.0.3. The [upstream discussion](https://github.com/micromatch/braces/issues/70) includes a maintainer response disputing the practical security characterization. Retain the finding; use reviewed lint configuration, not arbitrary user-supplied patterns. |
| `basic-ftp` — [GHSA-c475-qrg2-pj4r](https://github.com/patrickjuchli/basic-ftp/security/advisories/GHSA-c475-qrg2-pj4r) | `lighthouse@13.5.0 → puppeteer-core@25.15.0 → @puppeteer/browsers@3.2.5 → proxy-agent@8.0.2 → pac-proxy-agent@9.1.0 → get-uri@8.0.1 → basic-ftp@5.3.1`. A malicious FTP directory listing can cause excessive parser CPU use. | Fixed in **6.2.1**; latest was **6.2.3**. The parent still requires `^5.3.1`, so this is not a range-compatible patch. Do not force the major version through an untested override. Recheck the parent releases. |

Both leaf packages are marked `dev: true` in the inspected lockfile and absent
from the production audit. This is dependency classification, **not a complete
reachability proof**. The lint issue would require a problematic pattern to reach
the parser. The FTP parser is present in the proxy tooling; `get-uri` can call
`Client.list()` while retrieving an FTP resource. Our performance harness audits
the local HTTP site using installed Chrome, but environment/proxy configuration
or future tooling use can change that exposure. Do not use untrusted proxy/PAC
configuration or FTP sources for these checks; keep CI unprivileged and its
configuration reviewed. These precautions are not a patch or a security guarantee.

Do not run `npm audit fix --force` to make the count disappear. The audit proposed
downgrades to `eslint-config-next@14.2.35` and `lighthouse@10.2.0`; those are not
accepted fixes for this Next.js 15 project. Do not silently downgrade the stack,
disable linting, or add a breaking override. Record and review these remaining
development-tool findings before release.

## Recheck before release

Use **Node 22.19 or later within 22.x**. Lighthouse 13.5.0 requires `>=22.19`;
the inspected local Node 22.23.1 satisfies that requirement. Confirm the actual
CI/deployment runtime rather than relying only on the broad `22.x` engine entry.

```bash
node --version
npm audit --omit=dev --json
npm audit --json
npm ls next sharp lighthouse eslint-config-next braces basic-ftp --all
node node_modules/lighthouse/cli/index.js --version
npm run typecheck
npm run lint
npm run build
npm run check:release -- --built
npm run check:studio
npm run test:release
npm run test:e2e:run
npm run test:webkit
```

`npm audit` is a network-dependent advisory check and returns nonzero while these
findings remain; do not suppress its output or interpret that exit as a build
failure. Rerun after any lockfile change and immediately before release. Run a
fresh native-browser/Lighthouse measurement separately, without Blender rendering
or competing test browsers. Review deployment authorization and the final domain
through [Deployment readiness](DEPLOYMENT-READINESS.md).
