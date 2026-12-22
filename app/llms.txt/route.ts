import { about } from '@/content/about'
import { education, period, roles } from '@/content/experience'
import { heroLead, heroMeta } from '@/content/hero'
import { contributions, mentions } from '@/content/more'
import { projects } from '@/content/projects'
import { siteConfig } from '@/content/site'

export const dynamic = 'force-static'

/** A plain-text map of the site for language models, built from the same content as the pages. */
export function GET() {
  const url = siteConfig.url
  const lines = [
    `# ${siteConfig.title}`,
    '',
    `> ${heroLead} ${heroMeta.place}. ${heroMeta.school}. ${heroMeta.open}.`,
    '',
    ...about.intro.flatMap((paragraph) => [paragraph, '']),
    '## Selected work',
    '',
    ...projects.flatMap((p) => {
      const { figure, claim, baseline, sample, source } = p.evidence
      return [
        `- [${p.name}](${url}/work/${p.slug}): ${p.line}`,
        `  Result: ${figure} ${claim}, vs ${baseline}.`,
        `  Measured: ${sample}`,
        `  Source: ${source.href}`,
        `  Code: ${p.repoUrl}`,
        ...(p.liveUrl ? [`  Live: ${p.liveUrl}`] : []),
      ]
    }),
    '',
    '## More projects',
    '',
    ...mentions.map((m) => `- [${m.name}](${m.href}): ${m.line}`),
    '',
    '## Open source',
    '',
    ...contributions.map((c) => `- [${c.project} #${c.href.split('/').pop()}](${c.href}): ${c.what} ${c.proof} (${c.state})`),
    '',
    '## Experience',
    '',
    ...roles.map((r) => `- ${r.role}, ${r.org}, ${period(r)}, ${r.place}. ${r.summary}`),
    `- ${education.degree}, ${education.school}, ${period(education)}, ${education.place}.`,
    '',
    '## Pages',
    '',
    `- [Work](${url}/work): all projects with their results`,
    `- [About](${url}/about): about me, how I work, experience and education`,
    `- [Résumé](${url}/resume), also as a PDF: ${url}${siteConfig.resumePdf}`,
    '',
    '## Contact',
    '',
    `- Email: ${siteConfig.email}`,
    `- GitHub: ${siteConfig.github}`,
    `- LinkedIn: ${siteConfig.linkedin}`,
    '',
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
