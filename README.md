# FileSure — Company Intelligence Platform

A fast, responsive, client-side company search platform built with React, TypeScript, Tailwind CSS v4, Fuse.js, PapaParse, and Three.js for exploring a curated dataset of **600 Indian companies**.

Search by **registered name**, **previous company name**, **21-character CIN**, or **typo-tolerant fuzzy query** — then filter, sort, paginate, inspect, and export matching records to Excel-safe CSV.

---

## Table of Contents

- [Key Features](#key-features)
- [Design & 3D Experience](#design--3d-experience)
- [Tech Stack](#tech-stack)
- [Dataset Overview & Integrity Rules](#dataset-overview--integrity-rules)
- [Search Engine & Ranking](#search-engine--ranking)
- [CSV Export](#csv-export)
- [Getting Started](#getting-started)
- [Scripts & Verification](#scripts--verification)
- [Deployment](#deployment)
- [Architecture](#architecture)
- [Known Limitations](#known-limitations)

---

## Key Features

- **Instant Multi-Mode Search:** Exact and partial CIN matching, exact/prefix/substring search on registered and previous names, and typo-tolerant fuzzy matching via Fuse.js.
- **Previous Name Discovery:** Finds companies even after a name change (`90` records have recorded previous names), displaying the current registered company with a `Previous Name Match` indicator and preserving the `old_name` value.
- **Duplicate-Name Safe:** Multiple companies sharing the exact same registered name (such as all five `Manthan Logistics Private Limited` records) or previous name always remain separate records keyed strictly by `company_number`.
- **Dynamic Filters:** Filter by **State** (`10` states) and **Company Status** (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) derived directly from the validated dataset.
- **7 Sorting Modes:** `Relevance` (preserves search ranking), Company Name (`A–Z` / `Z–A`), Incorporation Date (Newest / Oldest), and Paid-up Capital (Highest / Lowest) without mutating source data.
- **Pagination:** Client-side pagination (`10`, `20`, or `50` records per page) applied after search, filtering, and sorting, with automatic page reset on control changes and safe boundary clamping.
- **Excel-Ready CSV Export:** Export all `600` companies or all records matching the active search, filters, and sort order (never limited to the current pagination page), with UTF-8 BOM, RFC 4180 escaping, formula-injection protection, and date-stamped filenames.
- **Accessible & Responsive:** Verified across desktop (`1440×900`), laptop (`1366×768`), tablet (`768×1024`), and mobile (`390×844` / `375×812`) with semantic landmarks, keyboard-operable Export CSV menu (`ArrowDown`, `ArrowUp`, `Escape`), `aria-live` feedback for copy/export actions, `aria-current="page"`, and visible focus outlines.

---

## Design & 3D Experience

- **Color Palette:** Midnight Navy `#0B1F3A`, Electric Blue `#2563EB`, and Ice White `#F5F8FF`
- **Typography:** `Plus Jakarta Sans` for display headings and `Inter` for body text
- **Interactive 3D Corporate District:** Built with Three.js (`CorporateDistrictScene.tsx`) featuring a marble circular plinth, glass curtain-wall HQ buildings, skybridges, a floating magnifying glass, frosted intelligence cards, animated connection pulses, and pointer parallax.
  - **Eagerly loaded** alongside the hero bundle so the 3D district renders immediately on first paint with no lazy-load placeholder flash.
  - Includes `ResizeObserver`, `IntersectionObserver` off-screen pause, pixel ratio capping (`≤ 2`), `prefers-reduced-motion` static rendering, a graceful WebGL fallback, and full GPU resource disposal on unmount.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & Language | React `19.3`, TypeScript `6.0` (strict mode) |
| Build Tool | Vite `8.4` (`@vitejs/plugin-react` `6.4`) |
| Styling | Tailwind CSS `4.3` (`@tailwindcss/vite` `4.3`) |
| 3D Graphics | Three.js `0.188` |
| Icons | Lucide React `1.96` |
| CSV Processing | PapaParse `5.7` |
| Fuzzy Search | Fuse.js `7.5` |
| Testing | Vitest `5.1`, React Testing Library `16.3`, `jsdom` `29.1`, Playwright `1.66` (installed for future E2E) |
| Linting | ESLint `10.17`, `typescript-eslint` `8.77` |

---

## Dataset Overview & Integrity Rules

The supplied CSV dataset is stored at `public/companies.csv` and fetched via a deployment-safe URL derived from Vite's `import.meta.env.BASE_URL`.

| Column | Required | Type / Format | Validation Rule |
| --- | --- | --- | --- |
| `company_number` | Yes | 21-char string | Unique identifier (used as React key and deduplication key) |
| `name` | Yes | string | Registered name; duplicates are valid and preserved |
| `old_name` | No | string | Previous name; empty string `""` when absent |
| `state` | Yes | string | Must be non-empty |
| `incorporated` | Yes | `YYYY-MM-DD` | Valid strict UTC calendar date |
| `status` | Yes | string | `Active`, `Amalgamated`, `Strike Off`, or `Under Liquidation` |
| `paid_up_capital_inr` | Yes | finite number ≥ 0 | Parsed strictly into a JS `number` |

### Verified Dataset Benchmarks (`companiesCsv.integration.test.ts`)

- **Records:** `600` total (`600` valid, `0` invalid, `600` unique 21-character CINs)
- **Previous names:** `90` populated, `510` empty
- **Statuses:** `Active` (`339`), `Amalgamated` (`91`), `Strike Off` (`85`), `Under Liquidation` (`85`)
- **States (`10`):** Uttar Pradesh (`70`), Delhi (`70`), Gujarat (`67`), Rajasthan (`65`), Karnataka (`62`), Maharashtra (`60`), West Bengal (`57`), Tamil Nadu (`52`), Kerala (`52`), Telangana (`45`)
- **Incorporation dates:** `1985-01-05` to `2024-12-17`
- **Paid-up capital:** `₹2,00,000` to `₹4,99,00,000`

---

## Search Engine & Ranking

The search engine (`src/features/companies/services/companySearchService.ts`) is completely decoupled from React:

1. **Query Normalization (`normalizeSearchQuery.ts`):**
   - For names: trims whitespace, lowercases, replaces common punctuation with spaces, and collapses repeated spaces without stripping meaningful words (`Private`, `Limited`, `India`, `Industries`, `Technologies`).
   - For company numbers: trims and uppercases while preserving internal characters verbatim.
2. **Dual Single-Key Fuse.js Indexes:**
   - Separate indexes for `normalizedName` (`600` records) and non-empty `normalizedOldName` (`90` records) keep scoring unskewed by empty `old_name` values and preserve exact field attribution.
   - `company_number` is **never** fuzzy-matched to prevent returning misleading lookalike identifiers.
3. **Explicit Priority Ranking (`MATCH_PRIORITY`):**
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
4. **Deduplication & Determinism:** Results are deduplicated strictly by `company_number` (keeping the highest-priority, lowest-score match). Ties break by ascending internal score (`0` for exact/prefix/substring, Fuse score for fuzzy), then locale-independent ascending `company_number`.
5. **Fuzzy Thresholds (`DEFAULT_SEARCH_CONFIG`):** `minFuzzyQueryLength: 3`, `fuzzyThreshold: 0.35`, `fuzzyIgnoreLocation: true`, `maxFuzzyScore: 0.4`. In Fuse.js v7.5.0, `fuzzyThreshold` gates raw Bitap accuracy (`errors / patternLen`), after which field-length normalization (`score ** fieldNorm`) produces the final `result.score` filtered by `maxFuzzyScore`.

---

## CSV Export

Data flows cleanly inside `useCompanyResults()`:

```text
Validated dataset (useCompanies)
  → Search engine (useCompanySearch)
  → State & status filters (filterCompanies)
  → Sorting (sortCompanies; Relevance preserves Phase 3 order)
  → [Export Current Results uses this full filtered + sorted list]
  → Pagination (paginateCompanies; 10 / 20 / 50 per page)
  → Company result cards
```

Open **Export CSV** in the results toolbar:

| Action | Filename | Scope |
| --- | --- | --- |
| **Export all companies (600)** | `filesure-all-companies-YYYY-MM-DD.csv` | Entire validated directory regardless of search, filters, sort, or page |
| **Export current results (N)** | `filesure-search-results-YYYY-MM-DD.csv` | All `N` matching filtered & sorted records across every page (disabled when `N === 0`) |

**Export headers:** `Company Number`, `Registered Company Name`, `Previous Company Name`, `State`, `Incorporation Date`, `Company Status`, `Paid-up Capital (INR)`.

Includes UTF-8 BOM (`\uFEFF`), RFC 4180 quoting/escaping, formula-injection prefixing (`'` for text cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` — never altering numeric capital), and automatic Blob Object URL cleanup.

---

## Getting Started

```bash
git clone https://github.com/Tusharjadhav2316-dev/FileSure.git
cd FileSure
npm install
npm run dev
```

---

## Scripts & Verification

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npx vitest run --maxWorkers=2` | Run the full Vitest suite (`10` files, `91` tests) |
| `npm test` | Run Vitest once with default worker settings |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Type-check and build production assets into `dist/` |
| `npm run preview` | Preview the production build locally |

### Test Coverage Summary

- **Dataset validation & normalization:** `validateAndNormalize.test.ts` (`22` tests) + `companiesCsv.integration.test.ts` (`1` real CSV test)
- **Search engine & Fuse.js scoring:** `companySearch.test.ts` (`26` tests) + `companySearch.integration.test.ts` (`9` real CSV tests)
- **Filters, sorting & pagination:** `resultsComposition.test.ts` (`8` tests) + `companyResults.integration.test.ts` (`3` real CSV tests)
- **CSV export:** `csvExport.test.ts` (`10` tests) + `companyExportService.test.ts` (`3` tests) + `companyExport.integration.test.ts` (`4` real CSV tests)
- **UI & user flows:** `App.test.tsx` (`5` tests)

---

## Deployment

This project is a static client-side Vite application with **no required environment variables**.

Recommended Vercel settings:
- **Framework Preset:** `Vite`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** None required

---

## Architecture

```text
FileSure/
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
├── package-lock.json
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## Known Limitations

- **Approximate fuzzy matching:** Multi-error typos (such as `"kaveriya tardng"` or `"mnahtan logistcis"`) are returned by Fuse.js internally but excluded by `maxFuzzyScore: 0.4` to limit unrelated noise. Both `fuzzyThreshold` and `maxFuzzyScore` are configurable in `CompanySearchConfig`.
- **Single-key Fuse weights:** Because registered and previous names use separate single-key Fuse indexes, Fuse.js normalizes each sole key weight to `1.0`; current-name precedence is enforced explicitly by `MATCH_PRIORITY`.
- **Bundle size trade-off:** `CorporateDistrictScene` is eagerly bundled so the 3D hero renders immediately on first load without a lazy-load flash, bringing the main JS bundle to ~`896 kB` (`244 kB` gzipped).
