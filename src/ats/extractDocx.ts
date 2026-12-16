import JSZip from 'jszip'
import type { ExtractedResume } from './types'

function countMojibake(text: string): boolean {
  const replacementCount = (text.match(/\uFFFD/g) ?? []).length
  return replacementCount >= 3
}

function getAttrByLocalName(el: Element, localName: string): string | null {
  for (const attr of Array.from(el.attributes)) {
    const name = attr.localName || attr.name.split(':').pop() || attr.name
    if (name === localName) return attr.value
  }
  return null
}

function extractParagraphsAndMetrics(doc: Document): {
  lines: string[]
  bulletCount: number
  tableCount: number
  textBoxCount: number
  imageCount: number
  hasMultiColumnLayout: boolean
  fonts: string[]
} {
  const allElements = Array.from(doc.getElementsByTagName('*'))
  let tableCount = 0
  let textBoxCount = 0
  let imageCount = 0
  let bulletCount = 0
  let hasMultiColumnLayout = false
  const fontSet = new Set<string>()
  const lines: string[] = []

  for (const el of allElements) {
    const local = el.localName || el.nodeName.split(':').pop() || el.nodeName

    if (local === 'tbl') tableCount += 1
    if (local === 'txbxContent') textBoxCount += 1
    if (local === 'drawing' || local === 'pict') imageCount += 1

    if (local === 'cols') {
      const numRaw = getAttrByLocalName(el, 'num')
      const num = numRaw ? Number.parseInt(numRaw, 10) : 1
      if (Number.isFinite(num) && num > 1) {
        hasMultiColumnLayout = true
      }
    }

    if (local === 'rFonts') {
      const font =
        getAttrByLocalName(el, 'ascii') ??
        getAttrByLocalName(el, 'hAnsi') ??
        getAttrByLocalName(el, 'cs')
      if (font?.trim()) fontSet.add(font.trim())
    }

    if (local === 'p') {
      const descendants = Array.from(el.getElementsByTagName('*'))
      let hasNumPr = false
      const parts: string[] = []

      for (const child of descendants) {
        const childLocal =
          child.localName || child.nodeName.split(':').pop() || child.nodeName
        if (childLocal === 'numPr') hasNumPr = true
        if (childLocal === 't' && child.textContent) {
          parts.push(child.textContent)
        }
        if (childLocal === 'tab') {
          parts.push(' ')
        }
      }

      const line = parts.join('').replace(/\s+/g, ' ').trim()
      if (line) {
        lines.push(line)
        if (hasNumPr || /^[•\-*]\s+/.test(line)) {
          bulletCount += 1
        }
      }
    }
  }

  return {
    lines,
    bulletCount,
    tableCount,
    textBoxCount,
    imageCount,
    hasMultiColumnLayout,
    fonts: Array.from(fontSet),
  }
}

/**
 * Extracts text and structural ATS signals directly from a DOCX ArrayBuffer.
 */
export async function extractDocxFromBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSize: number,
): Promise<ExtractedResume> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(buffer)
  } catch {
    throw new Error('Não foi possível abrir o arquivo DOCX. Verifique se o arquivo não está corrompido.')
  }

  const documentEntry = zip.file('word/document.xml')
  if (!documentEntry) {
    throw new Error('Arquivo DOCX inválido: conteúdo principal não encontrado.')
  }

  const parser = new DOMParser()
  const docXml = await documentEntry.async('text')
  const docDom = parser.parseFromString(docXml, 'application/xml')
  const body = extractParagraphsAndMetrics(docDom)

  const headerFooterLines: string[] = []
  const auxPaths = Object.keys(zip.files).filter((path) =>
    /^word\/(header|footer)\d*\.xml$/i.test(path),
  )
  for (const auxPath of auxPaths) {
    const auxFile = zip.file(auxPath)
    if (!auxFile) continue
    const auxXml = await auxFile.async('text')
    const auxDom = parser.parseFromString(auxXml, 'application/xml')
    const auxExtracted = extractParagraphsAndMetrics(auxDom)
    headerFooterLines.push(...auxExtracted.lines)
  }

  const text = body.lines.join('\n')
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 450))

  return {
    fileName,
    fileSize,
    format: 'docx',
    text,
    headerFooterText: headerFooterLines.join('\n'),
    lines: body.lines,
    pageCount: estimatedPages,
    wordCount,
    bulletCount: body.bulletCount,
    tableCount: body.tableCount,
    textBoxCount: body.textBoxCount,
    imageCount: body.imageCount,
    hasMultiColumnLayout: body.hasMultiColumnLayout,
    fonts: body.fonts,
    hasMojibake: countMojibake(text),
  }
}
