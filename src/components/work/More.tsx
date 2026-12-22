import { contributions, mentions } from '@/content/more'
import { Row, Rows, Section } from '@/components/home/Section'
import { TextLink } from '@/components/ui/TextLink'

/** Text between backticks is code. */
function withCode(text: string) {
  return text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}

export function MoreProjects() {
  return (
    <Section id="more" title="More projects">
      <Rows>
        {mentions.map((m) => (
          <Row
            key={m.name}
            name={
              <TextLink href={m.href} arrow="up-right">
                {m.name}
              </TextLink>
            }
          >
            <p>{m.line}</p>
          </Row>
        ))}
      </Rows>
    </Section>
  )
}

export function OpenSource() {
  return (
    <Section id="open-source" title="Open source">
      <Rows>
        {contributions.map((c) => (
          <Row
            key={c.href}
            name={
              <TextLink href={c.href} arrow="up-right">
                {c.project} #{c.href.split('/').pop()}
              </TextLink>
            }
          >
            <p>
              {withCode(c.what)} {c.state}.
            </p>
          </Row>
        ))}
      </Rows>
    </Section>
  )
}
