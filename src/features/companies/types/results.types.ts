import type { Company } from './company'
import type { CompanySearchResult } from './search.types'

/**
 * Composed directory item that pairs a validated Phase 2 `Company` with an
 * optional Phase 3 `CompanySearchResult` (null when browsing without a query).
 */
export interface CompanyDirectoryItem {
  company: Company
  searchMatch: CompanySearchResult | null
}

export interface CompanyFilters {
  state: string
  status: string
}

export const ALL_STATES_VALUE = ''
export const ALL_STATUSES_VALUE = ''

export type CompanySortOption =
  | 'relevance'
  | 'name-asc'
  | 'name-desc'
  | 'incorporated-desc'
  | 'incorporated-asc'
  | 'capital-desc'
  | 'capital-asc'

export const COMPANY_SORT_OPTIONS: ReadonlyArray<{
  value: CompanySortOption
  label: string
}> = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'name-asc', label: 'Company Name A–Z' },
  { value: 'name-desc', label: 'Company Name Z–A' },
  { value: 'incorporated-desc', label: 'Newest Incorporation Date' },
  { value: 'incorporated-asc', label: 'Oldest Incorporation Date' },
  { value: 'capital-desc', label: 'Highest Paid-up Capital' },
  { value: 'capital-asc', label: 'Lowest Paid-up Capital' },
]

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number]

export const EXAMPLE_SEARCH_QUERIES = [
  'Manthan Logistics',
  'U16488TG1997PTC100685',
  'Harbourly Electricals',
] as const

export interface PaginationResult<T> {
  items: T[]
  currentPage: number
  pageSize: number
  totalItems: number
  totalPages: number
  startIndex: number
  endIndex: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}
