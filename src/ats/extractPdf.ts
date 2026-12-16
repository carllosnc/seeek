import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { ExtractedResume } from './types'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

interface PositionedText {
  str: string
  x: number
  y: number
  width: number
  fontName: string
}

const DATE_OR_LOCATION_HINT =
  /^(?:(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez|feb|apr|may|aug|sep|oct|dec)[a-z.]*\s+\d{4}|\d{2}\/\d{4}|\d{4}\s*[-–]\s*(?:\d{4}|atual|present)|[a-z\u00c0-\u017f\s]+,\s*[A-Z]{2})$/i

function isTextItem(item: unknown): item is {
  str: string
  transform: number[]
  width: number
  fontName: string
} {
  return (
    typeof item === 'object' &&
    item !== null &&
    'str' in item &&
    'transform' in item &&
    Array.isArray((item as { transform: unknown }).transform)
  )
}

function groupIntoRows(items: PositionedText[]): PositionedText[][] {
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y
    return a.x - b.x
  })

  const rows: PositionedText[][] = []
  for (const item of sorted) {
    if (!item.str.trim()) continue
    const lastRow = rows[rows.length - 1]
    if (lastRow && Math.abs(lastRow[0].y - item.y) <= 3.5) {
      lastRow.push(item)
    } else {
      rows.push([item])
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.x - b.x)
  }

  return rows
}

function detectPageMultiColumn(
  rows: PositionedText[][],
  pageWidth: number,
): boolean {
  if (rows.length < 8 || pageWidth <= 0) return false

  let multiColumnRowCount = 0
  const minGap = Math.max(70, pageWidth * 0.14)

  for (const row of rows) {
    if (row.length < 2) continue

    let splitIdx = -1
    for (let i = 1; i < row.length; i += 1) {
      const prev = row[i - 1]
      const prevEnd = prev.x + Math.max(prev.width, prev.str.length * 4)
      const gap = row[i].x - prevEnd
      if (gap > minGap) {
        splitIdx = i
        break
      }
    }

    if (splitIdx === -1) continue

    const leftText = row
      .slice(0, splitIdx)
      .map((item) => item.str)
      .join(' ')
      .trim()
    const rightText = row
      .slice(splitIdx)
      .map((item) => item.str)
      .join(' ')
      .trim()

    if (
      leftText.length >= 10 &&
      rightText.length >= 10 &&
      !DATE_OR_LOCATION_HINT.test(rightText)
    ) {
      multiColumnRowCount += 1
    }
  }

  return multiColumnRowCount >= Math.max(4, Math.floor(rows.length * 0.22))
}

/**
 * Extracts text, layout signals, and metadata from a PDF ArrayBuffer in the browser.
 */
export async function extractPdfFromBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSize: number,
): Promise<ExtractedResume> {
  let task: pdfjsLib.PDFDocumentLoadingTask
  let doc: pdfjsLib.PDFDocumentProxy
  try {
    task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
    doc = await task.promise
  } catch {
    throw new Error('Não foi possível ler o PDF. Verifique se ele não está protegido por senha ou corrompido.')
  }

  const allLines: string[] = []
  const edgeLines: string[] = []
  const fontNames = new Set<string>()
  let hasMultiColumnLayout = false
  let imageCount = 0
  let bulletCount = 0

  try {
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber)
      const viewport = page.getViewport({ scale: 1 })
      const content = await page.getTextContent()

      const styles = content.styles as Record<string, { fontFamily?: string }> | undefined
      const items: PositionedText[] = []

      for (const raw of content.items) {
        if (!isTextItem(raw)) continue
        const str = raw.str
        if (!str.trim()) continue
        const x = raw.transform[4] ?? 0
        const y = raw.transform[5] ?? 0
        const fontFamily = styles?.[raw.fontName]?.fontFamily ?? raw.fontName
        if (fontFamily) fontNames.add(fontFamily)

        items.push({
          str,
          x,
          y,
          width: raw.width ?? 0,
          fontName: fontFamily,
        })
      }

      const rows = groupIntoRows(items)
      if (detectPageMultiColumn(rows, viewport.width)) {
        hasMultiColumnLayout = true
      }

      for (const row of rows) {
        const line = row
          .map((item) => item.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()
        if (!line) continue

        const y = row[0].y
        const inEdgeBand = y > viewport.height * 0.94 || y < viewport.height * 0.06
        if (inEdgeBand) {
          edgeLines.push(line)
        }
        allLines.push(line)
        if (/^[•\-*▪►]\s*/.test(line)) {
          bulletCount += 1
        }
      }

      try {
        const ops = await page.getOperatorList()
        for (const fn of ops.fnArray) {
          if (
            fn === pdfjsLib.OPS.paintImageXObject ||
            fn === pdfjsLib.OPS.paintInlineImageXObject
          ) {
            imageCount += 1
          }
        }
      } catch {
        // Operator list inspection is optional; ignore if unavailable.
      }
    }
  } finally {
    await doc.cleanup()
    await task.destroy()
  }

  const text = allLines.join('\n')
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0
  const replacementCount = (text.match(/\uFFFD/g) ?? []).length

  return {
    fileName,
    fileSize,
    format: 'pdf',
    text,
    headerFooterText: edgeLines.join('\n'),
    lines: allLines,
    pageCount: doc.numPages,
    wordCount,
    bulletCount,
    tableCount: 0,
    textBoxCount: 0,
    imageCount,
    hasMultiColumnLayout,
    fonts: Array.from(fontNames),
    hasMojibake: replacementCount >= 3,
  }
}
