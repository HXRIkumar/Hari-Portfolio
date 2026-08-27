import Script from 'next/script'

/**
 * Microsoft Clarity — session recordings, heatmaps, scroll/click maps, and
 * rage-click detection.
 *
 * - Loads ONLY when NEXT_PUBLIC_CLARITY_ID is set, so local dev and preview
 *   builds stay clean unless you opt in. Renders nothing otherwise.
 * - Injected via next/script with strategy="afterInteractive" so it never blocks
 *   rendering or the LCP path.
 * - The project ID comes from the environment only — never hardcoded — and is
 *   JSON-serialized into the snippet so it can't break out of the string.
 *
 * Masking: Clarity masks input fields by default, and the project's text-masking
 * level (Mask / Balanced) is set in the Clarity dashboard, not in code. See
 * docs/ANALYTICS_SETUP.md → Privacy.
 */
export function Clarity() {
  const projectId = process.env.NEXT_PUBLIC_CLARITY_ID

  if (!projectId) return null

  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window,document,"clarity","script",${JSON.stringify(projectId)});`}
    </Script>
  )
}
