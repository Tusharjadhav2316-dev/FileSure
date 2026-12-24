import type { Company } from './company'

export type MatchType =
  | 'exact-company-number'
  | 'partial-company-number'
  | 'exact-current-name'
  | 'exact-previous-name'
  | 'current-name-prefix'
  | 'previous-name-prefix'
  | 'current-name-contains'
  | 'previous-name-contains'
  | 'fuzzy-current-name'
  | 'fuzzy-previous-name'

/**
 * Explicit ranking priority tiers (lower number = higher priority).
 *
 * Follows the required ordering:
 * 1. Exact company number
 * 2. Exact registered company name
 * 3. Exact previous company name
 * 4. Partial company number (identifier match prioritized over partial name matches)
 * 5. Registered name prefix match
 * 6. Previous name prefix match
 * 7. Registered name substring match
 * 8. Previous name substring match
 * 9. Fuzzy registered name match
 * 10. Fuzzy previous name match
 */
export const MATCH_PRIORITY: Readonly<Record<MatchType, number>> = {
  'exact-company-number': 0,
  'exact-current-name': 1,
  'exact-previous-name': 2,
  'partial-company-number': 3,
  'current-name-prefix': 4,
  'previous-name-prefix': 5,
  'current-name-contains': 6,
  'previous-name-contains': 7,
  'fuzzy-current-name': 8,
  'fuzzy-previous-name': 9,
}

export interface CompanySearchResult {
  company: Company
  matchType: MatchType
  matchedField: keyof Company
  matchedValue: string
  /**
   * Deterministic relevance value where lower is stronger:
   * - `0` for exact, prefix, and substring matches
   * - Fuse.js distance score (`0` to `maxFuzzyScore`) for fuzzy matches
   *
   * Note: This is an internal ranking score, not a user-facing percentage.
   */
  score: number
  /** Numeric rank tier derived from `MATCH_PRIORITY[matchType]`. */
  rankPriority: number
}

export interface NormalizedSearchQuery {
  /** Original unmodified query text as provided by the caller. */
  original: string
  /** Surrounding whitespace removed, original casing/punctuation retained. */
  trimmed: string
  /** Lowercased, punctuation-normalized string for name comparison. */
  normalizedName: string
  /** Uppercased, trimmed string with internal characters preserved for CIN comparison. */
  normalizedCompanyNumber: string
  /** Count of non-whitespace characters in `normalizedName`. */
  meaningfulLength: number
  /** True when the query contains no meaningful search characters. */
  isEmpty: boolean
}

export interface CompanySearchConfig {
  /** Queries shorter than this length use exact/substring matching only (no fuzzy). */
  minFuzzyQueryLength: number
  /**
   * Fuse.js Bitap `threshold` applied to raw accuracy (`errors / patternLen` when
   * `fuzzyIgnoreLocation` is true). Final returned `result.score` can exceed this
   * value after Fuse.js applies field-length normalization (`score ** fieldNorm`).
   */
  fuzzyThreshold: number
  /** Fuse.js `distance` parameter (used when `fuzzyIgnoreLocation` is false). */
  fuzzyDistance: number
  /** When true, Fuse matches anywhere within the company name string. */
  fuzzyIgnoreLocation: boolean
  /**
   * Configured key weight for the current-name Fuse.js index.
   * Note: because current and previous names use separate single-key Fuse indexes,
   * Fuse.js normalizes each index's sole key weight to `1.0`; current-name priority
   * over previous-name matches is enforced by `MATCH_PRIORITY`.
   */
  currentNameWeight: number
  /**
   * Configured key weight for the previous-name Fuse.js index.
   * Normalized to `1.0` inside its single-key Fuse index (see `currentNameWeight`).
   */
  previousNameWeight: number
  /** Upper bound applied to the final field-norm-adjusted Fuse.js `result.score`. */
  maxFuzzyScore: number
}

export const DEFAULT_SEARCH_CONFIG: Readonly<CompanySearchConfig> = {
  minFuzzyQueryLength: 3,
  fuzzyThreshold: 0.35,
  fuzzyDistance: 100,
  fuzzyIgnoreLocation: true,
  currentNameWeight: 1.0,
  previousNameWeight: 0.75,
  maxFuzzyScore: 0.4,
}
