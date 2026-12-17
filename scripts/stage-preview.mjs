import { cp, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const stage = await mkdtemp(resolve(tmpdir(), 'hari-portfolio-preview-'))
// Build inputs only. Never upload local environments, git history, audits or runtime state.
const inputs = ['app', 'src', 'public', 'package.json', 'package-lock.json', 'next.config.ts', 'next-env.d.ts', 'tsconfig.json', 'postcss.config.mjs', 'eslint.config.mjs']
for (const input of inputs) await cp(resolve(root, input), resolve(stage, input), { recursive: true })
console.log(stage)
