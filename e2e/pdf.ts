import { inflateSync } from 'node:zlib'

/**
 * Just enough PDF reading for the résumé test: page count and the text, from the
 * one-page file Chromium prints. Text is mapped through each font's ToUnicode CMap,
 * which Chromium writes for both its Type0 and Type3 fonts. One line per text object.
 */
export function readPdf(bytes: Buffer) {
  const raw = bytes.toString('latin1')
  const objects = new Map<number, string>()
  for (const m of raw.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) objects.set(Number(m[1]), m[2])

  const stream = (id: number) => {
    const body = objects.get(id)!
    const length = Number(body.match(/\/Length (\d+)/)![1])
    const start = body.indexOf('stream') + 'stream'.length
    const offset = body[start] === '\r' ? start + 2 : start + 1
    const data = Buffer.from(body.slice(offset, offset + length), 'latin1')
    return (body.includes('/FlateDecode') ? inflateSync(data) : data).toString('latin1')
  }

  const ref = (body: string, key: string) => {
    const m = body.match(new RegExp(`/${key} (\\d+) 0 R`))
    return m ? Number(m[1]) : undefined
  }

  const pages = [...objects.values()].filter((b) => /\/Type \/Page\b(?!s)/.test(b))

  const text: string[] = []
  for (const page of pages) {
    // Font resource name -> code length and code -> text.
    const fonts = new Map<string, { bytes: number; map: Map<string, string> }>()
    const fontDict = page.match(/\/Font <<([^>]*)>>/)![1]
    for (const [, name, id] of fontDict.matchAll(/\/(\w+) (\d+) 0 R/g)) {
      const toUnicode = ref(objects.get(Number(id))!, 'ToUnicode')
      fonts.set(name, toUnicode ? parseCMap(stream(toUnicode)) : { bytes: 1, map: new Map() })
    }

    const contents = ref(page, 'Contents')!
    let font = fonts.values().next().value!
    let line = ''
    for (const [, fontName, hex, op] of stream(contents).matchAll(/\/(\w+) [\d.]+ Tf|<([0-9a-fA-F]*)>\s*(Tj)|\b(BT)\b/g)) {
      if (fontName) font = fonts.get(fontName) ?? font
      else if (hex !== undefined) {
        for (let i = 0; i < hex.length; i += font.bytes * 2) {
          line += font.map.get(hex.slice(i, i + font.bytes * 2).toLowerCase()) ?? ''
        }
      } else if (op === undefined && line) {
        text.push(line)
        line = ''
      }
    }
    if (line) text.push(line)
  }
  return { pages: pages.length, text: text.join('\n') }
}

function parseCMap(cmap: string) {
  const map = new Map<string, string>()
  const utf16 = (hex: string) =>
    String.fromCharCode(...(hex.match(/.{4}/g) ?? []).map((h) => parseInt(h, 16)))
  const range = cmap.match(/begincodespacerange\s*<([0-9a-fA-F]+)>/)
  const bytes = range ? range[1].length / 2 : 1

  for (const block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const [, src, dst] of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      map.set(src.toLowerCase(), utf16(dst))
    }
  }
  for (const block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const [, lo, hi, dst, list] of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]*)\])/g)) {
      const from = parseInt(lo, 16)
      const items = list?.match(/[0-9a-fA-F]+/g)
      for (let code = from; code <= parseInt(hi, 16); code++) {
        const key = code.toString(16).padStart(lo.length, '0')
        if (items) map.set(key, utf16(items[code - from]))
        else {
          const base = parseInt(dst!.slice(-4), 16) + (code - from)
          map.set(key, utf16(dst!.slice(0, -4) + base.toString(16).padStart(4, '0')))
        }
      }
    }
  }
  return { bytes, map }
}
