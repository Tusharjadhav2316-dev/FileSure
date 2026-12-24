# FileSure — Company Intelligence Platform

A responsive, client-side Indian company search application built for the FileSure take-home assignment using a supplied CSV dataset of 600 fictional Indian companies.

> **Current Status:** Complete through Phase 5 (data ingestion, intelligent search, filtering/sorting/pagination, CSV export, Three.js lazy loading, accessibility hardening, and responsive polish). Deployment has **not** been started.

---

## Screenshots

- *Desktop Landing & 3D Corporate District* — add screenshot image to `docs/screenshots/` if publishing visual previews.
- *Desktop Search Results & Export CSV Menu* — add screenshot image.
- *Mobile Landing & Results View* — add screenshot image.

---

## Design & Implementation Highlights

- **Visual System:** Midnight Navy (`#0B1F3A`), Electric Blue (`#2563EB`), and Ice White (`#F5F8FF`) with `Plus Jakarta Sans` display typography and `Inter` body text.
- **3D Experience:** Interactive Three.js miniature corporate district eagerly bundled with the main app so it renders immediately alongside the hero content (no lazy-loading delay/placeholder flash), with `ResizeObserver`, off-screen pause, `prefers-reduced-motion` support, WebGL fallback, and full GPU resource disposal.
- **Data Integrity:** Strictly keys and deduplicates by the 21-character `company_number`; duplicate registered names and previous names remain distinct records.

---

## Features

- **Landing Page & 3D Scene:** Approved FileSure visual identity (Midnight Navy `#0B1F3A`, Electric Blue `#2563EB`, Ice White `#F5F8FF`, `Plus Jakarta Sans` + `Inter`) featuring an eagerly loaded interactive Three.js miniature corporate intelligence district with WebGL fallback, `prefers-reduced-motion` support, off-screen render pause, and full resource disposal.
- **Intelligent Company Search:** Search across registered company names, previous company names, and 21-character company identification numbers (CIN), with typo tolerance via Fuse.js, explicit priority ranking, and deterministic tie-breaking.
- **Duplicate-Name Integrity:** Uniqueness is enforced strictly on `company_number`. Multiple distinct companies sharing the same registered name (such as all five `Manthan Logistics Private Limited` records) or previous name always appear as separate cards.
- **Filters & Sorting:** Dynamic state (10 states) and company status (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) filters derived from the validated dataset, combined with 7 sorting modes (`Relevance`, name A–Z/Z–A, newest/oldest incorporation date, highest/lowest paid-up capital).
- **Pagination:** Client-side pagination (`10`, `20`, or `50` records per page) applied after search, filtering, and sorting, with automatic reset to page `1` and boundary clamping.
- **CSV Export:**
  - **Export all companies:** Downloads all 600 validated records regardless of search, filters, sort, or page.
  - **Export current results:** Downloads every record matching the active search, state/status filters, and sort order (never limited to the current pagination page).
  - Includes UTF-8 BOM for Microsoft Excel compatibility, RFC 4180 escaping, spreadsheet formula-injection neutralization on text fields (never modifying numeric capital values), descriptive date-stamped filenames, and automatic Blob Object URL cleanup.
- **Accessibility:** Semantic landmarks, labeled form controls, keyboard-operable Export CSV menu (`ArrowDown`, `ArrowUp`, `Escape`), `aria-current="page"` pagination, `aria-live` announcements for export confirmations and CIN copy feedback, text-based status and match badges, and visible focus outlines.

---

## Technology Stack

- **React** `19.3` & **TypeScript** `6.0` (strict mode)
- **Vite** `8.4` (`@vitejs/plugin-react` `6.4`)
- **Tailwind CSS** `4.3` (`@tailwindcss/vite` `4.3`)
- **Three.js** `0.188` (3D corporate district scene, eagerly loaded for instant first paint)
- **Lucide React** `1.96` (icons)
- **PapaParse** `5.7` (CSV parsing & test round-trip verification)
- **Fuse.js** `7.5` (fuzzy name matching)
- **Vitest** `5.1`, **React Testing Library** `16.3`, & **jsdom** `29.1`
- **Playwright** `1.66` (installed for future end-to-end testing)
- **ESLint** `10.17` & **typescript-eslint** `8.77`

---

## Dataset Structure

The supplied dataset lives at `public/companies.csv` (served via Vite's `import.meta.env.BASE_URL`).

| Column | Required | Type / Format | Notes |
| --- | --- | --- | --- |
| `company_number` | Yes | 21-char string | Unique identifier (never use `name` as a React key) |
| `name` | Yes | string | Registered name; duplicates are valid |
| `old_name` | No | string | Previous name; empty string `""` when absent |
| `state` | Yes | string | One of 10 states in the dataset |
| `incorporated` | Yes | `YYYY-MM-DD` | Valid ISO calendar date |
| `status` | Yes | string | `Active`, `Amalgamated`, `Strike Off`, or `Under Liquidation` |
| `paid_up_capital_inr` | Yes | finite number ≥ 0 | Parsed as a JS `number` |

---

## Search Engine & Ranking

Search logic lives in `src/features/companies/services/companySearchService.ts` and is independent of React UI components:

- **Query Normalization:** Trims whitespace, lowercases names, normalizes common punctuation to spaces, and collapses repeated spaces without stripping meaningful words (`Private`, `Limited`, `India`, etc.). Company numbers are trimmed and uppercased with internal characters preserved.
- **Dual Fuse.js Indexes:** Separate single-key indexes for `normalizedName` (600 records) and non-empty `normalizedOldName` (90 records) prevent empty `old_name` values from distorting relevance scores and keep field attribution exact. `company_number` is excluded from fuzzy matching.
- **Ranking Priority Order:**
  1. `exact-company-number`
  2. `exact-current-name`
  3. `exact-previous-name`
  4. `partial-company-number`
  5. `current-name-prefix`
  6. `previous-name-prefix`
  7. `current-name-contains`
  8. `previous-name-contains`
  9. `fuzzy-current-name`
  10. `fuzzy-previous-name`
- **Tie-breakers:** Ascending internal relevance score (`0` for exact/prefix/substring, Fuse score for fuzzy), then locale-independent ascending `company_number`.
- **Fuzzy Threshold Details (`DEFAULT_SEARCH_CONFIG`):** `fuzzyThreshold: 0.35` gates raw Bitap accuracy (`errors / patternLen` with `ignoreLocation: true`). Fuse.js then applies field-length normalization (`score ** fieldNorm`), so a final `result.score` can exceed `0.35` (e.g., `"kaveriya traidng"` scores `0.353553`). `maxFuzzyScore: 0.4` filters the final adjusted score.

---

## Filters, Sorting, Pagination & CSV Export

Data flows cleanly in one direction inside `useCompanyResults()`:

```text
Validated Phase 2 dataset (useCompanies)
  → Phase 3 search engine (useCompanySearch)
  → State & status filtering (filterCompanies)
  → Sorting (sortCompanies; Relevance preserves Phase 3 order)
  → [Export Current Results reads this complete filtered+sorted list]
  → Pagination (paginateCompanies; 10 / 20 / 50 per page)
  → Company result cards
```

### Exporting CSV Data

Open the **Export CSV** menu in the results toolbar:
- **Export all companies (600)** → downloads `filesure-all-companies-YYYY-MM-DD.csv`
- **Export current results (N)** → downloads `filesure-search-results-YYYY-MM-DD.csv` (disabled when `N === 0`)

Exported CSV headers:
`Company Number`, `Registered Company Name`, `Previous Company Name`, `State`, `Incorporation Date`, `Company Status`, `Paid-up Capital (INR)`

---

## Getting Started

### Installation

```bash
npm install
```

### Local Development

```bash
npm run dev
```

### Testing & Verification Commands

| Command | Description |
| --- | --- |
| `npx vitest run --maxWorkers=2` | Run all unit, component, and real-CSV integration tests |
| `npm run test` | Run Vitest once with default worker settings |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Run strict TypeScript checking (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm run build` | Type-check and build production assets into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Architecture Overview

```text
filesure-company-search/
├── public/
│   ├── companies.csv
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── companies/
│   │   │   ├── CompanyCard.tsx
│   │   │   ├── CompanyResults.tsx
│   │   │   ├── CompanySearchSection.tsx
│   │   │   ├── ExportCsvMenu.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── ResultsToolbar.tsx
│   │   │   └── SearchFilters.tsx
│   │   ├── landing/
│   │   │   ├── CTASection.tsx
│   │   │   ├── FeaturesSection.tsx
│   │   │   ├── HeroSection.tsx
│   │   │   └── HowItWorksSection.tsx
│   │   ├── layout/
│   │   │   ├── Footer.tsx
│   │   │   └── Navbar.tsx
│   │   └── three/
│   │       └── CorporateDistrictScene.tsx
│   ├── features/
│   │   └── companies/
│   │       ├── components/DatasetStatus.tsx
│   │       ├── hooks/
│   │       │   ├── useCompanies.ts
│   │       │   ├── useCompanyExport.ts
│   │       │   ├── useCompanyResults.ts
│   │       │   └── useCompanySearch.ts
│   │       ├── services/
│   │       │   ├── companiesCsv.integration.test.ts
│   │       │   ├── companyDataService.ts
│   │       │   ├── companyExport.integration.test.ts
│   │       │   ├── companyExportService.test.ts
│   │       │   ├── companyExportService.ts
│   │       │   ├── companySearch.integration.test.ts
│   │       │   ├── companySearch.test.ts
│   │       │   └── companySearchService.ts
│   │       ├── types/
│   │       │   ├── company.ts
│   │       │   ├── results.types.ts
│   │       │   └── search.types.ts
│   │       ├── utils/
│   │       │   ├── csvExport.ts
│   │       │   ├── csvExport.test.ts
│   │       │   ├── filterCompanies.ts
│   │       │   ├── formatters.ts
│   │       │   ├── normalizeCompany.ts
│   │       │   ├── normalizeSearchQuery.ts
│   │       │   ├── paginateCompanies.ts
│   │       │   ├── resultsComposition.test.ts
│   │       │   ├── sortCompanies.ts
│   │       │   ├── validateAndNormalize.test.ts
│   │       │   ├── validateCompany.ts
│   │       │   └── validateDataset.ts
│   │       └── index.ts
│   ├── hooks/useScrollReveal.ts
│   ├── test/setup.ts
│   ├── App.test.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── eslint.config.js
├── index.html
├── package.json
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## Known Limitations

- **Approximate fuzzy matching:** Multi-error typos (such as `"kaveriya tardng"` or `"mnahtan logistcis"`) are returned by Fuse.js internally but excluded by `maxFuzzyScore: 0.4` to avoid weak noise. Thresholds are configurable via `CompanySearchConfig`.
- **Single-key Fuse weights:** Because registered and previous names live in separate single-key Fuse indexes, Fuse.js normalizes each index's sole key weight to `1.0`. Current-name precedence is enforced by `MATCH_PRIORITY`.
- **Main JS bundle size:** Because `CorporateDistrictScene` is eagerly imported so the 3D hero renders immediately on first load without a lazy-load flash, the main bundle is ~`896 kB` (`244 kB` gzipped).
- **Browser ANGLE warning:** Chromium logs a non-fatal Three.js internal `texImage3D` warning (`FLIP_Y or PREMULTIPLY_ALPHA`) on WebGL initialization with no visual impact.
- **Not deployed:** Production deployment configuration has not been added yet.
