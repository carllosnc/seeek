# jobseek ATS Resume Checker Design

**Date:** 2026-12-15
**Status:** Approved

## Intent & Scope

Add a client-side **ATS Check** tab to `jobseek` so Brazilian job seekers can upload a **PDF** or **DOCX** resume (and re-upload updated versions) to receive an immediate `0` to `100` compatibility score, a clear breakdown of what is already right, and an actionable checklist of what needs to be improved.

## Approaches Considered

1. **100% Browser-Side Parsing & Rules Engine (Chosen):** Uses `pdfjs-dist` for PDF text + coordinate extraction and `jszip` + `DOMParser` for DOCX XML inspection. Keeps resumes completely private on the user's device, requires zero backend or AI API keys, and fits `jobseek`'s static Cloudflare Workers hosting.
2. **Backend Worker + AI Critique (Rejected):** Adds server deployment, API token management, usage costs, and sends sensitive personal resume data off-device.

## File Support & Constraints

- **Accepted formats:** `.pdf` and `.docx` only (up to `5 MB`). Other formats are rejected with a clear PT-BR validation message.
- **Lazy parser loading:** `pdfjs-dist` and `jszip` are dynamically imported only when a user analyzes a file so the `Buscar vagas` tab stays fast.
- **Privacy:** All parsing and scoring run locally in browser memory. Resumes are never persisted to `localStorage` or sent over the network.

## ATS Scoring Model (`100` Points)

1. **Leitura do arquivo (`25 pts`):**
   - Valid `.pdf` or `.docx` within size limit (`5 pts`).
   - Selectable text present (`>= 80` words / `>= 400` chars; catches scanned-image PDFs) (`12 pts`).
   - Ideal length (`1`–`2` pages for PDF; `250`–`1000` words for DOCX) (`5 pts`).
   - Clean character encoding without mojibake / replacement glyphs (`3 pts`).
2. **Layout seguro para ATS (`20 pts`):**
   - Single-column reading flow (detects multi-column X-band text in PDF and `<w:cols w:num=">1">` in DOCX) (`7 pts`).
   - No layout tables, floating text boxes, or visual-heavy traps (`<w:tbl>`, `<w:txbxContent>`, `<v:textbox>` in DOCX; excessive images in PDF) (`7 pts`).
   - Contact details in the document body rather than isolated in DOCX headers/footers or extreme page edges (`6 pts`).
3. **Contato e seções padrão (`20 pts`):**
   - Reachable contact info: email (`3 pts`), phone (`3 pts`), LinkedIn/GitHub/portfolio link (`2 pts`).
   - Standard PT-BR / EN headings (`Resumo/Objetivo`, `Experiência`, `Formação`, `Habilidades`) (`8 pts`).
   - Consistent employment/education date ranges with months (`4 pts`).
4. **Impacto e clareza (`15 pts`):**
   - Quantifiable metrics (`%`, `R$`, `$`, team/volume numbers) (`6 pts`).
   - Bullet points, strong action verbs, and avoidance of dense text walls or passive openings (`6 pts`).
   - Absence of ATS/privacy traps (`CPF`, `RG`, decorative symbol/emoji bullets) (`3 pts`).
5. **Palavras-chave e aderência (`20 pts`):**
   - Matches against active `Palavras-chave` from `jobseek` and/or an optional pasted job description.
   - If neither is supplied, awards up to `12/20` based on general skill/role density and prompts the user to add target keywords or a job description for an exact `20/20` match audit.

## Rating Tiers

- `85`–`100`: `Excelente`
- `70`–`84`: `Bom`
- `50`–`69`: `Regular`
- `0`–`49`: `Crítico`

## UI Integration

- Top navigation tabs in `App.tsx`: **Buscar vagas** (existing 2-column link maker) and **Verificar currículo (ATS)** (2-column ATS uploader + results panel).
- Left column: PDF/DOCX drag-and-drop / file picker (with instant replace/re-check), active `Palavras-chave` summary badge, optional job description textarea, and **Analisar currículo** button.
- Right column: Overall score card (`0`–`100` + tier badge + category progress bars), **O que melhorar** list (`fail` and `warn` items with concrete tips), **O que está certo** list (`pass` items), and **Palavras-chave** matched/missing badges.
