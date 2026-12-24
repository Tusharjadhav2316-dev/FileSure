import type { Company } from '../types/company'
import {
  ALL_STATES_VALUE,
  ALL_STATUSES_VALUE,
  type CompanyDirectoryItem,
  type CompanyFilters,
} from '../types/results.types'

/**
 * Derives sorted unique state options directly from the validated dataset.
 */
export function getAvailableStates(companies: readonly Company[]): string[] {
  const uniqueStates = new Set<string>()
  for (const company of companies) {
    if (company.state.length > 0) {
      uniqueStates.add(company.state)
    }
  }
  return Array.from(uniqueStates).sort((a, b) => a.localeCompare(b))
}

/**
 * Derives sorted unique status options directly from the validated dataset.
 */
export function getAvailableStatuses(companies: readonly Company[]): string[] {
  const uniqueStatuses = new Set<string>()
  for (const company of companies) {
    if (company.status.length > 0) {
      uniqueStatuses.add(company.status)
    }
  }
  return Array.from(uniqueStatuses).sort((a, b) => a.localeCompare(b))
}

/**
 * Applies state and status filters to composed directory items without
 * altering Phase 3 search results or mutating the input array.
 */
export function filterCompanies(
  items: readonly CompanyDirectoryItem[],
  filters: CompanyFilters,
): CompanyDirectoryItem[] {
  const hasStateFilter = filters.state !== ALL_STATES_VALUE
  const hasStatusFilter = filters.status !== ALL_STATUSES_VALUE

  if (!hasStateFilter && !hasStatusFilter) {
    return items.slice()
  }

  return items.filter(({ company }) => {
    if (hasStateFilter && company.state !== filters.state) {
      return false
    }
    if (hasStatusFilter && company.status !== filters.status) {
      return false
    }
    return true
  })
}
