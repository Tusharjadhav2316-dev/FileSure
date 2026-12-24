import Fuse from 'fuse.js'
import type { Company } from '../types/company'
import {
  DEFAULT_SEARCH_CONFIG,
  MATCH_PRIORITY,
  type CompanySearchConfig,
  type CompanySearchResult,
  type MatchType,
} from '../types/search.types'
import {
  normalizeCompanyNumberForComparison,
  normalizeNameForComparison,
  normalizeSearchQuery,
} from '../utils/normalizeSearchQuery'

interface IndexedCompany {
  company: Company
  normalizedNumber: string
  normalizedName: string
  normalizedOldName: string
}

export interface CompanySearchEngine {
  readonly config: Readonly<CompanySearchConfig>
  search: (query: string) => CompanySearchResult[]
}

function buildResult(
  company: Company,
  matchType: MatchType,
  matchedField: keyof Company,
  matchedValue: string,
  score: number,
): CompanySearchResult {
  return {
    company,
    matchType,
    matchedField,
    matchedValue,
    score,
    rankPriority: MATCH_PRIORITY[matchType],
  }
}

/**
 * Inserts a candidate result for a company, keeping only the highest-priority
 * (and, on ties, lowest-score) match per unique `company_number`.
 * Never merges distinct companies that share the same registered name.
 */
function upsertBestResult(
  byCompanyNumber: Map<string, CompanySearchResult>,
  candidate: CompanySearchResult,
): void {
  const key = candidate.company.company_number
  const existing = byCompanyNumber.get(key)

  if (!existing) {
    byCompanyNumber.set(key, candidate)
    return
  }

  if (
    candidate.rankPriority < existing.rankPriority ||
    (candidate.rankPriority === existing.rankPriority &&
      candidate.score < existing.score)
  ) {
    byCompanyNumber.set(key, candidate)
  }
}

function compareResults(
  a: CompanySearchResult,
  b: CompanySearchResult,
): number {
  if (a.rankPriority !== b.rankPriority) {
    return a.rankPriority - b.rankPriority
  }

  if (a.score !== b.score) {
    return a.score - b.score
  }

  // Deterministic, locale-independent final tie-breaker on unique identifier.
  if (a.company.company_number < b.company.company_number) {
    return -1
  }
  if (a.company.company_number > b.company.company_number) {
    return 1
  }
  return 0
}

function resolveSearchConfig(
  overrides?: Partial<CompanySearchConfig>,
): CompanySearchConfig {
  return {
    ...DEFAULT_SEARCH_CONFIG,
    ...overrides,
  }
}

/**
 * Creates a reusable search engine instance with pre-normalized records and
 * separate Fuse.js indexes for registered and previous company names.
 *
 * Separate indexes ensure missing `old_name` values (510/600 records) never
 * distort relevance scores and keep `fuzzy-current-name` vs
 * `fuzzy-previous-name` attribution exact. `company_number` is intentionally
 * excluded from fuzzy matching.
 */
export function createCompanySearchEngine(
  companies: readonly Company[],
  configOverrides?: Partial<CompanySearchConfig>,
): CompanySearchEngine {
  const config = resolveSearchConfig(configOverrides)

  const indexed: IndexedCompany[] = companies.map((company) => ({
    company,
    normalizedNumber: normalizeCompanyNumberForComparison(
      company.company_number,
    ),
    normalizedName: normalizeNameForComparison(company.name),
    normalizedOldName: normalizeNameForComparison(company.old_name),
  }))

  const indexedWithOldName = indexed.filter(
    (entry) => entry.normalizedOldName.length > 0,
  )

  const baseFuseOptions = {
    includeScore: true,
    threshold: config.fuzzyThreshold,
    distance: config.fuzzyDistance,
    ignoreLocation: config.fuzzyIgnoreLocation,
    minMatchCharLength: 2,
  }

  const currentNameFuse = new Fuse<IndexedCompany>(indexed, {
    ...baseFuseOptions,
    keys: [{ name: 'normalizedName', weight: config.currentNameWeight }],
  })

  const previousNameFuse = new Fuse<IndexedCompany>(indexedWithOldName, {
    ...baseFuseOptions,
    keys: [{ name: 'normalizedOldName', weight: config.previousNameWeight }],
  })

  const search = (rawQuery: string): CompanySearchResult[] => {
    const query = normalizeSearchQuery(rawQuery)
    if (query.isEmpty) {
      return []
    }

    const bestByCompanyNumber = new Map<string, CompanySearchResult>()
    const hasNormalizedName = query.normalizedName.length > 0

    // 1. Exact & partial matching across identifier and names
    for (const entry of indexed) {
      const { company, normalizedNumber, normalizedName, normalizedOldName } =
        entry

      // Company number matching (exact and substring only — never fuzzy)
      if (normalizedNumber === query.normalizedCompanyNumber) {
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(
            company,
            'exact-company-number',
            'company_number',
            company.company_number,
            0,
          ),
        )
      } else if (normalizedNumber.includes(query.normalizedCompanyNumber)) {
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(
            company,
            'partial-company-number',
            'company_number',
            company.company_number,
            0,
          ),
        )
      }

      if (!hasNormalizedName) {
        continue
      }

      // Current registered name matching
      if (normalizedName === query.normalizedName) {
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(company, 'exact-current-name', 'name', company.name, 0),
        )
      } else if (normalizedName.startsWith(query.normalizedName)) {
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(company, 'current-name-prefix', 'name', company.name, 0),
        )
      } else if (normalizedName.includes(query.normalizedName)) {
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(
            company,
            'current-name-contains',
            'name',
            company.name,
            0,
          ),
        )
      }

      // Previous company name matching (only when populated)
      if (normalizedOldName.length > 0) {
        if (normalizedOldName === query.normalizedName) {
          upsertBestResult(
            bestByCompanyNumber,
            buildResult(
              company,
              'exact-previous-name',
              'old_name',
              company.old_name,
              0,
            ),
          )
        } else if (normalizedOldName.startsWith(query.normalizedName)) {
          upsertBestResult(
            bestByCompanyNumber,
            buildResult(
              company,
              'previous-name-prefix',
              'old_name',
              company.old_name,
              0,
            ),
          )
        } else if (normalizedOldName.includes(query.normalizedName)) {
          upsertBestResult(
            bestByCompanyNumber,
            buildResult(
              company,
              'previous-name-contains',
              'old_name',
              company.old_name,
              0,
            ),
          )
        }
      }
    }

    // 2. Typo-tolerant fuzzy matching for sufficiently long name queries only
    if (query.meaningfulLength >= config.minFuzzyQueryLength) {
      const currentFuzzyMatches = currentNameFuse.search(query.normalizedName)
      for (const match of currentFuzzyMatches) {
        const score = match.score ?? 1
        if (score > config.maxFuzzyScore) {
          continue
        }
        const company = match.item.company
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(company, 'fuzzy-current-name', 'name', company.name, score),
        )
      }

      const previousFuzzyMatches = previousNameFuse.search(query.normalizedName)
      for (const match of previousFuzzyMatches) {
        const score = match.score ?? 1
        if (score > config.maxFuzzyScore) {
          continue
        }
        const company = match.item.company
        upsertBestResult(
          bestByCompanyNumber,
          buildResult(
            company,
            'fuzzy-previous-name',
            'old_name',
            company.old_name,
            score,
          ),
        )
      }
    }

    return Array.from(bestByCompanyNumber.values()).sort(compareResults)
  }

  return {
    config,
    search,
  }
}

/**
 * Pure, React-independent search function over the validated company dataset.
 * Never mutates the input array or individual `Company` records.
 */
export function searchCompanies(
  companies: readonly Company[],
  query: string,
  configOverrides?: Partial<CompanySearchConfig>,
): CompanySearchResult[] {
  return createCompanySearchEngine(companies, configOverrides).search(query)
}
