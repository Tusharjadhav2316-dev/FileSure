import type { NormalizedSearchQuery } from '../types/search.types'

const PUNCTUATION_PATTERN = /[.,;:'"`!?()[\]{}\-_/\\&]+/g
const MULTI_SPACE_PATTERN = /\s+/g

/**
 * Normalizes a company name or name query for comparison without mutating
 * display values or stripping meaningful words (such as `Private`, `Limited`,
 * `India`, `Industries`, or `Technologies`).
 */
export function normalizeNameForComparison(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(PUNCTUATION_PATTERN, ' ')
    .replace(MULTI_SPACE_PATTERN, ' ')
    .trim()
}

/**
 * Normalizes a company registration number for comparison by trimming
 * surrounding whitespace and uppercasing letters while preserving every
 * internal character verbatim.
 */
export function normalizeCompanyNumberForComparison(value: string): string {
  return value.trim().toUpperCase()
}

/**
 * Produces both name-comparison and identifier-comparison representations
 * of a raw user search query while preserving the original query string.
 */
export function normalizeSearchQuery(rawQuery: string): NormalizedSearchQuery {
  const trimmed = rawQuery.trim()
  const normalizedName = normalizeNameForComparison(trimmed)
  const normalizedCompanyNumber = normalizeCompanyNumberForComparison(trimmed)
  const meaningfulLength = normalizedName.replace(MULTI_SPACE_PATTERN, '').length

  return {
    original: rawQuery,
    trimmed,
    normalizedName,
    normalizedCompanyNumber,
    meaningfulLength,
    isEmpty: trimmed.length === 0,
  }
}
