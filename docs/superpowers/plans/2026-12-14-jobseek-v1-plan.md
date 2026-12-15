# jobseek Version 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal, single-column Brazilian job smart link maker (`jobseek`) in Portuguese (PT-BR) using Vite, React, and TypeScript at `D:\Projects\open\jobseek`.

**Architecture:** Pure client-side React application with zero backend. A shared normalization module turns chip terms, unsubmitted draft input, exclusions, work mode, city, and freshness into verified URLs across 9 Brazilian job providers, while `localStorage` persists active providers and saved search presets.

**Tech Stack:** Vite, React 19, TypeScript, `@fontsource/inter`, plain CSS variables (neutral palette, single column), Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-jobseek-smart-link-maker-design.md`

## Global Constraints
- **Interface language:** Portuguese only (PT-BR); no English UI toggle in Version 1.
- **Visual design:** As simple as possible, neutral color palette, `Inter` font (`@fontsource/inter`), single-column centered layout (`max-width: 720px`).
- **UI polish (`better-ui`):** `1px` neutral borders for structure and inputs, `0.96` active scale over `150ms ease-out` on `:not(:disabled)` buttons, named `transition-property` (never `all`), `@media (hover: hover)` for hover rules, and `prefers-reduced-motion: reduce` fallback.
- **Safety & honesty:** Never auto-scrape providers, never include unencoded `#` fragments or raw accents in slugs, and never fail silently if a browser blocks batch popup tabs.
- **Git commits:** End every commit message with `Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>`.

## Review Focus
1. **Unsubmitted draft text in keyword/exclusion inputs** -> If the user types `React` without pressing Enter and immediately clicks a link or saves a preset, the draft text must still be included live in generated URLs (tested in Task 2 and Task 5).
2. **Special tech symbols (`C#`, `C++`, `.NET`, `Node.js`, `UI/UX`) and Portuguese accents (`São Paulo`, `Estágio`, `Híbrido`)** -> Path-slug portals must map symbols cleanly (`c-sharp`, `c-plus-plus`, `dotnet`, `nodejs`) and strip diacritics instead of producing broken `#` fragments or 404 slugs (tested in Task 2).
3. **Empty inputs and case-insensitive duplicates** -> Whitespace-only submissions are ignored, duplicate chips like `react` and `React` are prevented, and zero active terms shows a calm PT-BR empty state instead of broken empty links (tested in Task 2 and Task 4).
4. **Corrupted `localStorage` data** -> Invalid JSON or wrong shapes stored under `jobseek` keys must fall back safely to default providers and empty presets without crashing (tested in Task 3).
5. **Popup blocker during batch `Abrir selecionados`** -> When `window.open` returns `null` for blocked tabs, the UI displays a clear PT-BR notice telling the user how many tabs were blocked and to allow popups or open cards individually (tested in Task 5).

---

### Task 1: Project Scaffold, Neutral Inter Theme, and Test Runner

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `src/styles/tokens.css`
- Create: `src/styles/global.css`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/test/setup.ts`

**Interfaces:**
- Consumes: None
- Produces: Working Vite + React + TypeScript + Vitest toolchain with `@fontsource/inter`, neutral single-column CSS tokens, and smoke test script `bun run test`.

- [ ] **Step 1: Initialize git and scaffold Vite + React + TypeScript**

Run in `D:\Projects\open\jobseek`:
```powershell
git init
bun create vite . --template react-ts --no-interactive
```
If `bun create vite` fails on existing `docs/` folder, scaffold into a temp subfolder and move template files cleanly without overwriting `docs/`.

- [ ] **Step 2: Install runtime font and test dependencies**

```powershell
bun add @fontsource/inter
bun add -d vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 3: Configure `vite.config.ts` with Vitest `jsdom` environment and update `package.json` scripts**

Add `"test": "vitest run"` and `"test:watch": "vitest"` to `package.json`, and configure `test: { environment: "jsdom", setupFiles: "./src/test/setup.ts" }` in `vite.config.ts`. Create `src/test/setup.ts` importing `@testing-library/jest-dom/vitest`.

- [ ] **Step 4: Configure PT-BR `index.html` and neutral single-column CSS**

Set `<html lang="pt-BR">` and title `jobseek — Gerador inteligente de links de vagas` in `index.html`.
Create `src/styles/tokens.css` with neutral palette variables (`--bg: #fafafa`, `--surface: #ffffff`, `--surface-muted: #f4f4f5`, `--border: #e4e4e7`, `--border-strong: #d4d4d8`, `--text: #18181b`, `--text-muted: #52525b`, `--accent: #18181b`, `--accent-text: #fafafa`, `--radius-sm: 6px`, `--radius-md: 10px`, `--font-sans: 'Inter', system-ui, sans-serif`) and `src/styles/global.css` with single-column container (`max-width: 720px; margin: 0 auto`), button press scale (`0.96` on `:not(:disabled):active`), `@media (hover: hover)`, and `@media (prefers-reduced-motion: reduce)`. Import `@fontsource/inter/400.css`, `500.css`, `600.css`, `700.css` in `src/main.tsx`.

- [ ] **Step 5: Verify build and empty test runner**

Run:
```powershell
bun run build
bun run test -- --passWithNoTests
```
Expected: `dist/` builds cleanly with exit code 0 and Vitest exits cleanly.

- [ ] **Step 6: Commit scaffold**

```powershell
git add package.json bun.lock index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts src/
git commit -m "chore: scaffold vite react typescript project with neutral inter theme" -m "Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>"
```

---

### Task 2: Normalization Helpers & All 9 Brazilian Provider Builders (TDD)

**Files:**
- Create: `src/providers/types.ts`
- Create: `src/lib/normalize.ts`
- Create: `src/providers/brazilProviders.ts`
- Test: `src/providers/__tests__/normalize.test.ts`
- Test: `src/providers/__tests__/brazilProviders.test.ts`

**Interfaces:**
- Consumes: None
- Produces:
  - `WorkMode = 'all' | 'remote' | 'hybrid' | 'onsite'`
  - `Freshness = 'any' | '24h' | '7d' | '30d'`
  - `CombineMode = 'or' | 'and'`
  - `SearchQuery` (`terms: string[]`, `draftTerm?: string`, `excludeTerms: string[]`, `draftExclude?: string`, `combineMode: CombineMode`, `workMode: WorkMode`, `location: string`, `freshness: Freshness`, `includeHiringPosts: boolean`)
  - `ProviderId = 'linkedin_jobs' | 'linkedin_posts' | 'gupy' | 'indeed_br' | 'vagas' | 'infojobs' | 'catho' | 'programathor' | 'google_ats'`
  - `ProviderLink` (`label: string`, `url: string`)
  - `ProviderCardResult` (`id: ProviderId`, `name: string`, `category: 'Vagas' | 'Posts' | 'Tech' | 'Startups'`, `appliedFilters: string[]`, `links: ProviderLink[]`)
  - `mergeActiveTerms(terms: string[], draft?: string): string[]`
  - `dedupeTerms(terms: string[]): string[]`
  - `toSlug(term: string): string`
  - `formatBooleanTerm(term: string): string`
  - `buildBooleanQuery(terms: string[], mode: CombineMode): string`
  - `PROVIDERS_META: ReadonlyArray<{ id: ProviderId; name: string; category: ProviderCardResult['category'] }>`
  - `generateProviderLinks(query: SearchQuery, enabledIds?: ProviderId[]): ProviderCardResult[]`

- [ ] **Step 1: Write failing tests for normalization helpers (`src/providers/__tests__/normalize.test.ts`)**

Cover:
- `toSlug('C#') === 'c-sharp'`, `toSlug('C++') === 'c-plus-plus'`, `toSlug('.NET Core') === 'dotnet-core'`, `toSlug('Node.js') === 'nodejs'`, `toSlug('São Paulo / UI/UX') === 'sao-paulo-ui-ux'`, `toSlug('Analista de Dados') === 'analista-de-dados'`
- `formatBooleanTerm('React') === 'React'`, `formatBooleanTerm('Analista Financeiro') === '"Analista Financeiro"'`
- `buildBooleanQuery(['React', 'Analista Financeiro'], 'or') === '(React OR "Analista Financeiro")'`
- `buildBooleanQuery(['React', 'TypeScript'], 'and') === '(React AND TypeScript)'`
- `mergeActiveTerms(['React'], 'TypeScript') === ['React', 'TypeScript']` and ignores duplicate/blank draft `'react'` or `'   '`

- [ ] **Step 2: Run normalization tests to verify failure**

Run: `bun run test src/providers/__tests__/normalize.test.ts`
Expected: FAIL because `src/lib/normalize.ts` does not exist yet.

- [ ] **Step 3: Implement `src/providers/types.ts` and `src/lib/normalize.ts`**

Implement `dedupeTerms`, `mergeActiveTerms`, `toSlug` (symbol replacements before NFD accent removal), `formatBooleanTerm`, and `buildBooleanQuery`.

- [ ] **Step 4: Run normalization tests to verify pass**

Run: `bun run test src/providers/__tests__/normalize.test.ts`
Expected: PASS.

- [ ] **Step 5: Write failing tests for all 9 Brazilian providers (`src/providers/__tests__/brazilProviders.test.ts`)**

Cover:
- Empty terms + blank draft returns `[]`
- Draft-only input (`terms: []`, `draftTerm: 'React'`) generates links for all enabled providers
- `linkedin_jobs`: encodes `keywords`, `location` (`Brasil` fallback when empty), `f_WT` (`3` remote, `2` hybrid, `1` onsite, omitted when `all`), `f_TPR` (`r86400`, `r604800`, `r2592000`), and `NOT (...)` exclusions
- `linkedin_posts`: omitted when `includeHiringPosts: false`; when true includes `("estamos contratando" OR "vaga" OR "hiring") AND (...)`, `sortBy=date_posted`, `datePosted=past-24h|past-week|past-month`
- `gupy`: `https://portal.gupy.io/job-search/term=...`, appends `&workplaceType=remote` only when `workMode === 'remote'`, produces one link per chip in `or` mode and combined in `and` mode
- `indeed_br`: `https://br.indeed.com/jobs?q=...` with `-term` exclusions and `&l=` when location provided
- `vagas` and `catho`: slug normalization (`C#` -> `vagas-de-c-sharp` / `/vagas/c-sharp/`), multiple links in `or` mode, combined slug in `and` mode
- `infojobs`: `https://www.infojobs.com.br/empregos.aspx?palabra=...`
- `programathor`: `https://programathor.com.br/jobs?q=...`
- `google_ats`: dynamic `(site:boards.greenhouse.io OR site:jobs.lever.co)` query reflecting actual `workMode` (`("Remoto" OR "Remote")`, `("Híbrido" OR "Hybrid")`, `("Presencial" OR "On-site")`, or omitted for `all`), `location` (or `(Brasil OR Brazil)`), and `-excluded` terms
- Every `ProviderCardResult` reports non-empty `appliedFilters` matching only filters that provider actually applied.

- [ ] **Step 6: Run provider tests to verify failure**

Run: `bun run test src/providers/__tests__/brazilProviders.test.ts`
Expected: FAIL because `src/providers/brazilProviders.ts` does not exist yet.

- [ ] **Step 7: Implement `src/providers/brazilProviders.ts`**

Use a clean provider descriptor table/registry without duplicating URL-building boilerplate. Keep `generateProviderLinks` pure and deterministic.

- [ ] **Step 8: Run all Task 2 tests to verify pass**

Run: `bun run test src/providers/`
Expected: PASS across all tests in both files.

- [ ] **Step 9: Commit Task 2**

```powershell
git add src/providers/ src/lib/normalize.ts
git commit -m "feat: add term normalization and brazilian job provider url builders" -m "Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>"
```

---

### Task 3: Local Storage Persistence & PT-BR Copy Dictionary (TDD)

**Files:**
- Create: `src/lib/storage.ts`
- Create: `src/data/ptBR.ts`
- Test: `src/lib/__tests__/storage.test.ts`

**Interfaces:**
- Consumes: `ProviderId`, `SearchQuery`, `PROVIDERS_META` from `src/providers/types.ts` and `src/providers/brazilProviders.ts`
- Produces:
  - `SearchPreset` (`id: string`, `name: string`, `query: SearchQuery`, `createdAt: number`)
  - `loadSelectedProviders(): ProviderId[]`
  - `saveSelectedProviders(ids: ProviderId[]): void`
  - `loadPresets(): SearchPreset[]`
  - `savePreset(name: string, query: SearchQuery): SearchPreset[]`
  - `deletePreset(id: string): SearchPreset[]`
  - `PT_BR` centralized Portuguese copy object in `src/data/ptBR.ts`

- [ ] **Step 1: Write failing tests for storage helpers (`src/lib/__tests__/storage.test.ts`)**

Cover:
- Default selected providers returns all 9 `ProviderId`s when `localStorage` is empty
- Saving and reloading selected providers filters out unknown IDs
- Corrupted JSON in `localStorage` falls back cleanly to defaults / `[]` without throwing
- `savePreset` trims name, stores query, returns newest-first list, and `deletePreset` removes by `id`

- [ ] **Step 2: Run storage tests to verify failure**

Run: `bun run test src/lib/__tests__/storage.test.ts`
Expected: FAIL because `src/lib/storage.ts` does not exist yet.

- [ ] **Step 3: Implement `src/lib/storage.ts` and `src/data/ptBR.ts`**

Guard every `localStorage.getItem`/`setItem` and `JSON.parse` with `try/catch` and shape validation. Put all PT-BR labels, filter options (`Todas`, `Remoto`, `Híbrido`, `Presencial`; `Qualquer data`, `Últimas 24h`, `Últimos 7 dias`, `Últimos 30 dias`), hints, and error/popup messages in `src/data/ptBR.ts`.

- [ ] **Step 4: Run storage tests to verify pass**

Run: `bun run test src/lib/__tests__/storage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit Task 3**

```powershell
git add src/lib/storage.ts src/lib/__tests__/storage.test.ts src/data/ptBR.ts
git commit -m "feat: add safe localstorage presets and pt-br copy dictionary" -m "Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>"
```

---

### Task 4: Reusable `TermChipsInput` Component & Simple Filters Bar (TDD)

**Files:**
- Create: `src/components/TermChipsInput.tsx`
- Create: `src/components/FiltersBar.tsx`
- Test: `src/components/__tests__/TermChipsInput.test.tsx`

**Interfaces:**
- Consumes: `WorkMode`, `Freshness`, `CombineMode` from `src/providers/types.ts`, `PT_BR` from `src/data/ptBR.ts`
- Produces:
  - `TermChipsInput({ id, label, placeholder, terms, draft, onTermsChange, onDraftChange, helperText }): JSX.Element`
  - `FiltersBar({ combineMode, workMode, location, freshness, includeHiringPosts, onChange }): JSX.Element`

- [ ] **Step 1: Write failing tests for `TermChipsInput` (`src/components/__tests__/TermChipsInput.test.tsx`)**

Cover:
- Typing `Analista Financeiro` and pressing `Enter` creates one chip `"Analista Financeiro"` and clears draft
- Typing `,` or pasting `"React, TypeScript, Node.js"` splits and adds multiple chips cleanly
- Duplicate chip (e.g., `react` when `React` exists) or blank string is ignored
- Clicking the chip remove button (`Remover React`) removes that chip; pressing `Backspace` on empty input removes the last chip
- Typing without pressing Enter invokes `onDraftChange` immediately so parent state receives live draft text

- [ ] **Step 2: Run component tests to verify failure**

Run: `bun run test src/components/__tests__/TermChipsInput.test.tsx`
Expected: FAIL because `TermChipsInput.tsx` does not exist yet.

- [ ] **Step 3: Implement `TermChipsInput.tsx` and `FiltersBar.tsx`**

Keep the UI minimal and clean:
- `TermChipsInput` renders pills inside a bordered neutral box (`border: 1px solid var(--border)`), `Adicionar` button when draft is non-empty, accessible remove buttons (`aria-label="Remover <termo>"`), and short PT-BR helper text.
- `FiltersBar` renders the `Qualquer um (OU)` / `Todos (E)` segmented control, compact work mode, city, and freshness controls, and the `Incluir posts de contratação` checkbox in clean single-column rows.

- [ ] **Step 4: Run component tests to verify pass**

Run: `bun run test src/components/__tests__/TermChipsInput.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit Task 4**

```powershell
git add src/components/TermChipsInput.tsx src/components/FiltersBar.tsx src/components/__tests__/TermChipsInput.test.tsx
git commit -m "feat: add reusable term chips input component and search filters bar" -m "Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>"
```

---

### Task 5: Provider Cards, Presets Bar, App Assembly & Browser Verification (TDD)

**Files:**
- Create: `src/components/ProviderCard.tsx`
- Create: `src/components/PresetsBar.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: `generateProviderLinks`, `PROVIDERS_META`, `TermChipsInput`, `FiltersBar`, `storage`, `PT_BR`
- Produces: Complete single-column `jobseek` PT-BR web application.

- [ ] **Step 1: Write failing integration tests (`src/components/__tests__/App.test.tsx`)**

Cover:
- Renders PT-BR interface, empty state initially (`Adicione pelo menos uma palavra-chave para gerar os links`)
- Typing `React` (even before pressing Enter) immediately displays generated cards with valid URLs and `Abrir` / `Copiar` actions
- Switching `Qualquer um (OU)` to `Todos (E)` updates LinkedIn boolean query (`OR` -> `AND`) and slug portals (`vagas-de-...`)
- Saving a preset, clearing inputs, and clicking the saved preset restores chips and filters
- Unchecking a provider hides its card from active links and persists selection
- Clicking `Abrir selecionados` when `window.open` returns `null` shows the PT-BR popup-blocked notice instead of failing silently
- Clicking `Copiar` copies the URL via `navigator.clipboard.writeText` and shows `Copiado!`

- [ ] **Step 2: Run integration tests to verify failure**

Run: `bun run test src/components/__tests__/App.test.tsx`
Expected: FAIL against starter `App.tsx`.

- [ ] **Step 3: Implement `ProviderCard.tsx`, `PresetsBar.tsx`, and `App.tsx`**

Assemble everything into one centered `720px` single-column flow:
1. Simple header: `jobseek` + 1-line PT-BR subtitle.
2. Search card (`TermChipsInput` for keywords + optional exclusions + `FiltersBar`).
3. Compact `PresetsBar` (save current search / one-click load / delete).
4. Provider toggle strip + `Abrir selecionados` button (with popup notice area) + stacked single-column `ProviderCard` list (checkbox or filter badges, link preview, `Abrir`, `Copiar`).

- [ ] **Step 4: Run full test suite and production build**

Run:
```powershell
bun run test
bun run build
```
Expected: All unit + integration tests PASS and `bun run build` outputs `dist/` with zero TypeScript/Vite errors.

- [ ] **Step 5: Browser smoke verification**

Start the local Vite preview/dev server, open it in `openbot_browser`, test adding keyword chips (`C#`, `Analista Financeiro`), toggling `OU` / `E`, filtering `Remoto`, checking `Inter` font + single-column neutral layout, verifying generated URLs, and inspecting console errors (expect zero errors). Stop the dev server cleanly afterward.

- [ ] **Step 6: Commit Task 5**

```powershell
git add src/components/ProviderCard.tsx src/components/PresetsBar.tsx src/App.tsx src/components/__tests__/App.test.tsx
git commit -m "feat: complete single-column jobseek smart link maker v1" -m "Co-authored-by: OpenBot <335604065+openbotgit[bot]@users.noreply.github.com>"
```
