# ATS Resume Checker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% browser-side PDF/DOCX ATS resume checker tab inside `jobseek` that returns a `0`–`100` score, category breakdown, passing checks, and actionable improvements.

**Architecture:** Separate file extraction (`extractDocx.ts`, `extractPdf.ts`, `extractResume.ts`) from pure deterministic ATS scoring (`analyzeResume.ts`, `keywords.ts`), then connect them to a lazy-capable `AtsChecker.tsx` component integrated via a top tab bar in `App.tsx`.

**Tech Stack:** React 19, TypeScript (`erasableSyntaxOnly`, `verbatimModuleSyntax`), Vite, Vitest + Testing Library, `pdfjs-dist`, `jszip`, `lucide-react`, plain CSS.

**Spec:** [2026-12-15-ats-check-design.md](../specs/2026-12-15-ats-check-design.md)

## Global Constraints

- Accept `.pdf` and `.docx` files only, max `5 MB`.
- Keep all copy in natural Brazilian Portuguese (`src/data/ptBR.ts`).
- Respect `tsconfig.app.json` strict rules (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`).
- Follow `better-ui` CSS rules: transitions name exact properties, `:active` scale `0.96`, `@media (hover: hover)`, `prefers-reduced-motion` guard, and `currentColor` icons.

## Review Focus

- Scanned/image-only PDF (`0` selectable words) must not crash and must return a `fail` on readability (`0/12` text pts) with clear guidance.
- Corrupted or non-PDF/DOCX file (e.g. `.txt` or `.png` renamed) must return a clean PT-BR error without uncaught exceptions.
- DOCX contact info placed solely in `word/header1.xml` or `word/footer1.xml` must trigger the header/footer warning/fail check.
- Multi-column PDF layout vs normal single-column PDF with right-aligned dates must distinguish true columns from single-line right-aligned date spans.
- Keywords like `C#`, `.NET`, `C++`, `Node.js`, and accented Portuguese words (`Gestão`, `São Paulo`) must match accurately.

---

### Task 1: Install PDF & DOCX Parsing Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1:** Install `pdfjs-dist` and `jszip` with `bun add pdfjs-dist jszip`.
- [ ] **Step 2:** Verify TypeScript types resolve cleanly.

---

### Task 2: Define ATS Types & Keyword Matcher

**Files:**
- Create: `src/ats/types.ts`
- Create: `src/ats/keywords.ts`
- Test: `src/ats/__tests__/keywords.test.ts`

- [ ] **Step 1:** Write failing tests for keyword normalization, special symbols (`C#`, `C++`, `.NET`), accent folding, and extracting meaningful terms from a pasted job description.
- [ ] **Step 2:** Implement `src/ats/types.ts` and `src/ats/keywords.ts`.
- [ ] **Step 3:** Run `bun run test src/ats/__tests__/keywords.test.ts` and verify pass.

---

### Task 3: Build DOCX & PDF Extractors

**Files:**
- Create: `src/ats/extractDocx.ts`
- Create: `src/ats/extractPdf.ts`
- Create: `src/ats/extractResume.ts`
- Test: `src/ats/__tests__/extractDocx.test.ts`
- Test: `src/ats/__tests__/extractResume.test.ts`

- [ ] **Step 1:** Write failing tests for `extractDocxFromBuffer` (using real `JSZip` buffers containing paragraphs, tables, textboxes, columns, headers/footers) and `validateResumeFile` (rejecting invalid extensions, empty files, oversized files).
- [ ] **Step 2:** Implement `extractDocx.ts`, `extractPdf.ts` (including X/Y column detection across PDF text items), and `extractResume.ts`.
- [ ] **Step 3:** Run `bun run test src/ats/__tests__/` and verify pass.

---

### Task 4: Build ATS Rules Engine (`analyzeResume`)

**Files:**
- Create: `src/ats/analyzeResume.ts`
- Test: `src/ats/__tests__/analyzeResume.test.ts`

- [ ] **Step 1:** Write failing tests covering strong single-column resume (`>= 85`), scanned-image PDF (`fail`), DOCX with tables/header-only contact (`warn`/`fail`), missing metrics/dates/sections, CPF/emoji trap, and keyword/job-description matching.
- [ ] **Step 2:** Implement `analyzeResume(extracted: ExtractedResume, options: AnalyzeOptions): AtsReport` in `src/ats/analyzeResume.ts` summing to exact `100` points across the 5 categories.
- [ ] **Step 3:** Run `bun run test src/ats/__tests__/analyzeResume.test.ts` and verify pass.

---

### Task 5: Build ATS Checker UI & Integrate Tabs in `App.tsx`

**Files:**
- Modify: `src/data/ptBR.ts`
- Create: `src/components/AtsChecker.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles/tokens.css`
- Modify: `src/styles/global.css`
- Modify: `src/components/__tests__/App.test.tsx`

- [ ] **Step 1:** Add ATS copy strings to `src/data/ptBR.ts` and status color tokens (`--success`, `--warning`, `--danger`) to `src/styles/tokens.css`.
- [ ] **Step 2:** Create `src/components/AtsChecker.tsx` with PDF/DOCX dropzone + replace flow, optional job description textarea, active `Palavras-chave` indicator, score summary card, category bars, **O que melhorar** (`fail`/`warn`), **O que está certo** (`pass`), and keyword match tags.
- [ ] **Step 3:** Wire top tab switcher (**Buscar vagas** | **Verificar currículo (ATS)**) into `src/App.tsx`, sharing active `Palavras-chave` terms.
- [ ] **Step 4:** Add integration tests in `src/components/__tests__/App.test.tsx` verifying tab switching, invalid file rejection, and rendering a scored ATS report.
- [ ] **Step 5:** Run `bun run test`, `bun run lint`, and `bun run build` and verify zero errors/warnings.
