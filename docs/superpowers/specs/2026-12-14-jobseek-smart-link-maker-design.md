# jobseek Version 1 Design: Brazilian Smart Link Maker

**Date:** 2026-12-14  
**Project Folder:** `D:\Projects\open\jobseek`  
**Stack:** Static web app built with Vite + React + TypeScript (Bun or Node toolchain)  
**Interface Language:** Portuguese only (PT-BR)

---

## 1. Intent and Why

Finding jobs in Brazil means checking multiple portals every day (LinkedIn job listings, LinkedIn hiring posts, Gupy, Indeed Brasil, Vagas.com, InfoJobs, Catho, Programathor, and startup career boards). Scraping most of those sites directly is fragile or blocked, and LinkedIn offers no open search API.

Version 1 solves this cleanly without scraping or accounts: a fast, browser-only **smart link maker** in Brazilian Portuguese. The user adds search terms as visual chips and picks a few optional filters once, and `jobseek` builds ready-to-open search links tailored to each Brazilian provider. Version 2 will later build on this by reading a resume to suggest keyword chips automatically.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Eliminate comma/syntax mistakes by using a dedicated **keyword chip input component** with an explicit **Qualquer um (OU / OR)** vs **Todos (E / AND)** mode.
- Turn chips and optional filters (work mode, city/region, freshness, and excluded terms) into accurate, properly encoded search URLs for major Brazilian job providers.
- Show clear filter badges on each provider card so the user knows which filters that portal actually honors in its URL.
- Let the user inspect, copy, open individually, or open selected provider links in one click.
- Save recent searches / presets and chosen providers locally in browser `localStorage`.
- Present all labels, filters, buttons, and hints in natural Brazilian Portuguese (PT-BR).

### Non-Goals (Version 1)
- No resume upload or AI parsing yet (planned for Version 2).
- No scraping, backend server, user login, or database.
- No job-application tracking board or automated applying.
- No English UI toggle in Version 1 (PT-BR only).

### Anti-Goals
- Never generate broken URLs with unencoded spaces, raw quotes, `#` fragments (such as `C#`), or unhandled Portuguese accents (`ç`, `ã`, `é`).
- Never silently drop user chips without showing why, or silently fail if a browser blocks multiple popup tabs.
- Never claim live job counts or scraped salaries from providers.

---

## 3. Constraints

- **Static-only architecture:** Runs 100% in the user's browser; builds to static files (`dist/`) with no backend API keys required.
- **Provider URL limits:** Each Brazilian portal accepts different URL parameters or path slugs; `jobseek` applies every verified filter a portal supports and displays which filters are active on each card.
- **Windows local workspace:** Project lives at `D:\Projects\open\jobseek`, using Vite + React + TypeScript.

---

## 4. Approaches Considered

| Approach | Summary | Tradeoff | Decision |
| :--- | :--- | :--- | :--- |
| **A. Static Web App (Vite + React + TypeScript)** | Pure frontend app with modular, unit-tested TypeScript URL builders and `localStorage` presets | Needs a small backend added later for Version 2 resume AI parsing | **Selected** |
| **B. Full-Stack Web App (Frontend + Node/Bun Server)** | Includes a server from day one | Unnecessary setup and hosting complexity when Version 1 only generates links | Rejected for V1 |
| **C. CLI Script** | Terminal command that prints or opens URLs | Poor usability for non-technical job seekers, no visual chip input, cards, or presets | Rejected |

**Why Approach A:** Version 1 needs zero server logic. TypeScript modules let us strictly unit-test every provider's URL encoding, chip Boolean logic, and Portuguese/tech slug normalization while shipping a fast, shareable static web app.

---

## 5. Product Design (Version 1)

### Keyword & Exclusion Chip Component (`TermChipsInput`)
To prevent comma vs. space confusion and malformed queries, both **Palavras-chave** (required) and **Excluir termos** (optional) use a dedicated visual chip component:
- **Creating chips:** Pressing `Enter`, `,`, or clicking "Adicionar" turns the current text into a visual chip (e.g., `Analista Financeiro`, `React`, `C#`). Pasting comma-separated text splits into individual trimmed chips automatically.
- **No lost typing (builder call):** Any unsubmitted text still sitting in the input box is automatically included as a live draft term when generating links (and committed cleanly on submit/blur) so nothing a user typed is silently ignored.
- **Multi-word preservation:** Spaces inside a single chip stay together as an exact phrase in Boolean queries (`"Analista Financeiro"`), while single words stay unquoted (`React`).
- **Combination mode toggle (`Modo de busca`):**
  - **Qualquer um (OU):** Default. Finds jobs matching at least one chip (`OR` in Boolean providers).
  - **Todos (E):** Finds jobs matching every chip together (`AND` in Boolean providers).
- **Chip management:** Click `×` or press `Backspace` on an empty input to remove the last chip; prevent duplicate chips (case-insensitive).

### Filters & Controls (PT-BR)
- **Modalidade (Work mode):** `Todas` / `Remoto` / `Híbrido` / `Presencial`
- **Localização (City / State):** Free text input (defaults to `Brasil` when blank for portals that require location)
- **Publicação (Freshness):** `Qualquer data` / `Últimas 24 horas` / `Últimos 7 dias` / `Últimos 30 dias`
- **Incluir posts de contratação (Toggle, default ON):** Controls whether the LinkedIn Hiring Posts card is highlighted/enabled, using PT-BR + EN hiring phrases (`"estamos contratando" OR "vaga" OR "hiring"`).

### Provider Cards, Filter Transparency, and Actions
- **Provider selection:** Checkboxes let the user pick which providers are active (persisted in `localStorage`).
- **Per-card layout:** Provider name, category tag (`Vagas`, `Posts`, `Tech`, `Startups`), active filter badges (showing which of `Modalidade`, `Local`, `Período`, `Exclusões` this portal supports), generated URL preview, **Abrir** link button (`target="_blank" rel="noopener noreferrer"`), and **Copiar** button with instant `"Copiado!"` feedback.
- **Slug-only portals with multiple chips (builder call):** Portals that only accept a single path slug (`Vagas.com`, `Catho`) behave according to `Modo de busca`:
  - In **Todos (E)** mode: chips combine into one hyphenated slug (e.g., `vagas-de-react-typescript`).
  - In **Qualquer um (OU)** mode: the card displays one direct link chip/button per search term so every chip remains searchable without losing alternatives.
- **Presets (`Buscas salvas`):** Save current chips + mode + filters under a short label in `localStorage` for one-click reload or removal.
- **Abrir selecionados:** Opens checked provider links sequentially on user click, showing a friendly Portuguese notice if the browser blocks popup tabs.

### Verified Starter Brazilian Providers & URL Rules

All query parameters use `encodeURIComponent`. Path slugs run through a shared `toSlug` helper: map special tech symbols first (`c#` -> `c-sharp`, `c++` -> `c-plus-plus`, `.net` -> `dotnet`, `node.js` -> `nodejs`), replace `/` and `&` with spaces, strip accents via NFD normalization, lowercase, keep `[a-z0-9]`, and collapse spaces to single `-`.

1. **LinkedIn Vagas** (`https://www.linkedin.com/jobs/search/`)
   - Supports: `keywords`, `location`, `f_WT` (`1` Presencial, `2` Híbrido, `3` Remoto), `f_TPR` (`r86400`, `r604800`, `r2592000`), and `NOT (...)` exclusions.
2. **LinkedIn Posts de Contratação** (`https://www.linkedin.com/search/results/content/`)
   - Supports: `keywords` formatted as `("estamos contratando" OR "vaga" OR "hiring") AND (<chips expression>)` + optional `NOT (...)`, `sortBy=date_posted`, `datePosted` (`past-24h`, `past-week`, `past-month`).
3. **Gupy** (`https://portal.gupy.io/job-search/term=<encoded>`) *(live HTTP 200 verified)*
   - Appends `&workplaceType=remote` when `Remoto` is selected *(live HTTP 200 verified)*. In `OU` mode with multiple chips, generates one link per chip or joins with spaces cleanly (builder call: one link per chip in `OU` mode, space-joined in `E` mode, matching Gupy's plain term search).
4. **Indeed Brasil** (`https://br.indeed.com/jobs`)
   - Supports: `q` (Boolean terms + `-excluded`), `l` (city/location when provided). Note: automated non-browser bots get 403, while real browsers open normally.
5. **Vagas.com** (`https://www.vagas.com.br/vagas-de-<slug>`) *(live HTTP 200 verified)*
   - Slug-based search; supports multi-link display in `OU` mode and combined slug in `E` mode.
6. **InfoJobs Brasil** (`https://www.infojobs.com.br/empregos.aspx?palabra=<encoded>`) *(live HTTP 200 verified)*
   - Query parameter `palabra`.
7. **Catho** (`https://www.catho.com.br/vagas/<slug>/`) *(live HTTP 200 verified)*
   - Slug-based search; supports multi-link display in `OU` mode and combined slug in `E` mode.
8. **Programathor** (`https://programathor.com.br/jobs?q=<encoded>`) *(live HTTP 200 verified)*
   - Query parameter `q` (tagged `Tech`).
9. **Startups ATS via Google (Greenhouse e Lever)** (`https://www.google.com/search`)
   - Builds `q` dynamically from `(site:boards.greenhouse.io OR site:jobs.lever.co)` + `<chips Boolean expression>` + location (`"<city>"` or `(Brasil OR Brazil)`) + work mode terms only when selected (`("Remoto" OR "Remote")` for Remoto, `("Híbrido" OR "Hybrid")` for Híbrido, `("Presencial" OR "On-site")` for Presencial) + `-excluded` terms.

### Architecture & File Layout
- `src/lib/normalize.ts`: Shared helpers for chip parsing, Boolean expression building, special-symbol slug normalization (`toSlug`), and query construction.
- `src/providers/`: Typed provider registry and pure URL builder functions (no duplicated URL-encoding logic).
- `src/lib/storage.ts`: Safe `localStorage` wrapper for saved presets and selected providers.
- `src/data/ptBR.ts`: Centralized PT-BR copy and labels.
- `src/components/`: `TermChipsInput`, `FiltersBar`, `ProviderCard`, `PresetsBar`.
- Unit tests (`vitest`) covering chip normalization, Boolean `OU`/`E` expressions, exclusions, special characters (`C#`, `C++`, accents), dynamic Google ATS queries, and all 9 provider builders.

---

## 6. Visual Direction & Left to the Builder

### Visual Direction (User Specified)
- **As simple as possible:** Minimal, distraction-free UI with no unnecessary chrome, sidebars, dashboards, or clutter.
- **One-column layout:** Centered single-column flow (`max-width` ~720px) with search & filters at the top, compact saved presets bar, and provider link cards stacked cleanly below.
- **Neutral palette:** Calm neutral surfaces (off-white background, white/light-gray cards, crisp `1px` neutral borders, dark charcoal text, and a single understated dark-neutral primary action style).
- **Typography:** `Inter` font throughout (`@fontsource/inter` or Google Fonts fallback).

### Left to the Builder
- Exact spacing, border radius, and micro-interaction polish following `better-ui` accessibility and polish principles (`0.96` press scale on enabled buttons, `prefers-reduced-motion` support, clear focus rings).
- Test suite setup with `vitest` and browser smoke verification of the running app.
