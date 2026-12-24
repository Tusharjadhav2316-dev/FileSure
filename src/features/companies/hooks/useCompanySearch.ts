import { useMemo } from 'react'
import type { Company } from '../types/company'
import type {
  CompanySearchConfig,
  CompanySearchResult,
} from '../types/search.types'
import { createCompanySearchEngine } from '../services/companySearchService'

export interface UseCompanySearchResult {
  results: CompanySearchResult[]
  query: string
  isQueryEmpty: boolean
  resultCount: number
}

/**
 * React hook wrapping `createCompanySearchEngine` so the Fuse.js indexes are
 * built once per dataset/config reference rather than on every keystroke.
 */
export function useCompanySearch(
  companies: readonly Company[],
  query: string,
  configOverrides?: Partial<CompanySearchConfig>,
): UseCompanySearchResult {
  const minFuzzyQueryLength = configOverrides?.minFuzzyQueryLength
  const fuzzyThreshold = configOverrides?.fuzzyThreshold
  const fuzzyDistance = configOverrides?.fuzzyDistance
  const fuzzyIgnoreLocation = configOverrides?.fuzzyIgnoreLocation
  const currentNameWeight = configOverrides?.currentNameWeight
  const previousNameWeight = configOverrides?.previousNameWeight
  const maxFuzzyScore = configOverrides?.maxFuzzyScore

  const engine = useMemo(() => {
    const resolvedOverrides: Partial<CompanySearchConfig> = {}
    if (minFuzzyQueryLength !== undefined) {
      resolvedOverrides.minFuzzyQueryLength = minFuzzyQueryLength
    }
    if (fuzzyThreshold !== undefined) {
      resolvedOverrides.fuzzyThreshold = fuzzyThreshold
    }
    if (fuzzyDistance !== undefined) {
      resolvedOverrides.fuzzyDistance = fuzzyDistance
    }
    if (fuzzyIgnoreLocation !== undefined) {
      resolvedOverrides.fuzzyIgnoreLocation = fuzzyIgnoreLocation
    }
    if (currentNameWeight !== undefined) {
      resolvedOverrides.currentNameWeight = currentNameWeight
    }
    if (previousNameWeight !== undefined) {
      resolvedOverrides.previousNameWeight = previousNameWeight
    }
    if (maxFuzzyScore !== undefined) {
      resolvedOverrides.maxFuzzyScore = maxFuzzyScore
    }
    return createCompanySearchEngine(companies, resolvedOverrides)
  }, [
    companies,
    minFuzzyQueryLength,
    fuzzyThreshold,
    fuzzyDistance,
    fuzzyIgnoreLocation,
    currentNameWeight,
    previousNameWeight,
    maxFuzzyScore,
  ])

  const results = useMemo(() => engine.search(query), [engine, query])
  const isQueryEmpty = query.trim().length === 0

  return {
    results,
    query,
    isQueryEmpty,
    resultCount: results.length,
  }
}
