import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { extractDocxFromBuffer } from '../extractDocx'

async function makeDocxBuffer(options: {
  bodyXml: string
  headerXml?: string
  footerXml?: string
}): Promise<ArrayBuffer> {
  const zip = new JSZip()
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
     <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>`,
  )
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
     <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                 xmlns:v="urn:schemas-microsoft-com:vml">
       <w:body>${options.bodyXml}</w:body>
     </w:document>`,
  )
  if (options.headerXml) {
    zip.file(
      'word/header1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
       <w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${options.headerXml}</w:hdr>`,
    )
  }
  if (options.footerXml) {
    zip.file(
      'word/footer1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
       <w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${options.footerXml}</w:ftr>`,
    )
  }
  return zip.generateAsync({ type: 'arraybuffer' })
}

describe('extractDocxFromBuffer', () => {
  it('extracts paragraphs, bullet points, fonts, and structural counts cleanly', async () => {
    const buf = await makeDocxBuffer({
      bodyXml: `
        <w:p>
          <w:r>
            <w:rPr><w:rFonts w:ascii="Calibri"/></w:rPr>
            <w:t>Maria Silva</w:t>
          </w:r>
        </w:p>
        <w:p>
          <w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr>
          <w:r><w:t>Desenvolvi APIs em Node.js reduzindo latência em 35%.</w:t></w:r>
        </w:p>
      `,
    })

    const res = await extractDocxFromBuffer(buf, 'curriculo.docx', buf.byteLength)
    expect(res.format).toBe('docx')
    expect(res.text).toContain('Maria Silva')
    expect(res.text).toContain('Desenvolvi APIs em Node.js')
    expect(res.bulletCount).toBe(1)
    expect(res.tableCount).toBe(0)
    expect(res.textBoxCount).toBe(0)
    expect(res.hasMultiColumnLayout).toBe(false)
    expect(res.fonts).toContain('Calibri')
  })

  it('detects tables, text boxes, multi-column sections, and header/footer contact text', async () => {
    const buf = await makeDocxBuffer({
      bodyXml: `
        <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Skill A</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
        <w:p><w:r><w:pict><v:shape><v:textbox><w:txbxContent><w:p><w:r><w:t>Caixa</w:t></w:r></w:p></w:txbxContent></v:textbox></v:shape></w:pict></w:r></w:p>
        <w:sectPr><w:cols w:num="2"/></w:sectPr>
      `,
      headerXml: `<w:p><w:r><w:t>maria@email.com | (11) 99999-0000</w:t></w:r></w:p>`,
    })

    const res = await extractDocxFromBuffer(buf, 'layout-complexo.docx', buf.byteLength)
    expect(res.tableCount).toBe(1)
    expect(res.textBoxCount).toBe(1)
    expect(res.hasMultiColumnLayout).toBe(true)
    expect(res.headerFooterText).toContain('maria@email.com')
  })

  it('rejects a corrupt buffer that is not a valid DOCX archive', async () => {
    const bad = new TextEncoder().encode('not a zip file').buffer
    await expect(extractDocxFromBuffer(bad, 'fake.docx', bad.byteLength)).rejects.toThrow()
  })
})
