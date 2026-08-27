/** Renders a JSON-LD structured-data script. Server component. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // JSON-LD is trusted, generated from our own typed content.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
