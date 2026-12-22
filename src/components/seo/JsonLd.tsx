type Node = Record<string, unknown>

/** One JSON-LD script. Pass a node, or several to publish them as one @graph. */
export function JsonLd({ data }: { data: Node | Node[] }) {
  const doc = Array.isArray(data)
    ? { '@context': 'https://schema.org', '@graph': data }
    : { '@context': 'https://schema.org', ...data }
  // "<" is escaped so text in the data can never close the script tag.
  const json = JSON.stringify(doc).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
