import { useCallback, useMemo, useState } from 'react'
import type { Company } from '../types/company'
import {
  ALL_STATES_VALUE,
  ALL_STATUSES_VALUE,
  type CompanyDirectoryItem,
  type CompanySortOption,
  type PageSizeOption,
  type PaginationResult,
} from '../types/results.types'
import {
  filterCompanies,
  getAvailableStates,
  getAvailableStatuses,
} from '../utils/filterCompanies'
import { paginateCompanies } from '../utils/paginateCompanies'
import { sortCompanies } from '../utils/sortCompanies'
import { useCompanySearch } from './useCompanySearch'

export interface UseCompanyResultsResult {
  query: string
  isQueryActive: boolean
  stateFilter: string
  statusFilter: string
  hasActiveFilters: boolean
  sortBy: CompanySortOption
  pageSize: PageSizeOption
  availableStates: string[]
  availableStatuses: string[]
  totalDatasetCount: number
  searchMatchCount: number
  filteredCount: number
  allFilteredSortedCompanies: Company[]
  pagination: PaginationResult<CompanyDirectoryItem>
  setStateFilter: (state: string) => void
  setStatusFilter: (status: string) => void
  setSortBy: (sort: CompanySortOption) => void
  setPageSize: (size: PageSizeOption) => void
  setCurrentPage: (page: number) => void
  resetFilters: () => void
  resetAll: (onClearQuery: () => void) => void
}

/**
 * Composes Phase 2 validated companies with the untouched Phase 3 search hook,
 * then applies state/status filtering, sorting, and pagination in order.
 */
export function useCompanyResults(
  companies: readonly Company[],
  query: string,
): UseCompanyResultsResult {
  const [stateFilter, setStateFilterState] = useState<string>(ALL_STATES_VALUE)
  const [statusFilter, setStatusFilterState] =
    useState<string>(ALL_STATUSES_VALUE)
  const [sortBy, setSortByState] = useState<CompanySortOption>('relevance')
  const [pageSize, setPageSizeState] = useState<PageSizeOption>(10)
  const [pageState, setPageState] = useState<{
    resetKey: string
    page: number
  }>({ resetKey: '', page: 1 })

  // Existing Phase 3 search hook (Fuse index is memoized by dataset reference only).
  const { results: searchResults, isQueryEmpty } = useCompanySearch(
    companies,
    query,
  )
  const isQueryActive = !isQueryEmpty

  const availableStates = useMemo(
    () => getAvailableStates(companies),
    [companies],
  )
  const availableStatuses = useMemo(
    () => getAvailableStatuses(companies),
    [companies],
  )

  const candidates = useMemo<CompanyDirectoryItem[]>(() => {
    if (isQueryActive) {
      return searchResults.map((searchMatch) => ({
        company: searchMatch.company,
        searchMatch,
      }))
    }
    return companies.map((company) => ({
      company,
      searchMatch: null,
    }))
  }, [companies, isQueryActive, searchResults])

  const filteredItems = useMemo(
    () =>
      filterCompanies(candidates, {
        state: stateFilter,
        status: statusFilter,
      }),
    [candidates, stateFilter, statusFilter],
  )

  const sortedItems = useMemo(
    () => sortCompanies(filteredItems, sortBy),
    [filteredItems, sortBy],
  )

  // Complete filtered + sorted list (before pagination) for accurate CSV export.
  const allFilteredSortedCompanies = useMemo(
    () => sortedItems.map((item) => item.company),
    [sortedItems],
  )

  // Key encodes every input that must reset pagination back to page 1.
  const resetKey = `${query}\0${stateFilter}\0${statusFilter}\0${sortBy}\0${pageSize}`
  const requestedPage = pageState.resetKey === resetKey ? pageState.page : 1

  const pagination = useMemo(
    () => paginateCompanies(sortedItems, requestedPage, pageSize),
    [sortedItems, requestedPage, pageSize],
  )

  const setStateFilter = useCallback((nextState: string) => {
    setStateFilterState(nextState)
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const setStatusFilter = useCallback((nextStatus: string) => {
    setStatusFilterState(nextStatus)
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const setSortBy = useCallback((nextSort: CompanySortOption) => {
    setSortByState(nextSort)
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const setPageSize = useCallback((nextSize: PageSizeOption) => {
    setPageSizeState(nextSize)
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const setCurrentPage = useCallback(
    (nextPage: number) => {
      setPageState({ resetKey, page: nextPage })
    },
    [resetKey],
  )

  const resetFilters = useCallback(() => {
    setStateFilterState(ALL_STATES_VALUE)
    setStatusFilterState(ALL_STATUSES_VALUE)
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const resetAll = useCallback((onClearQuery: () => void) => {
    onClearQuery()
    setStateFilterState(ALL_STATES_VALUE)
    setStatusFilterState(ALL_STATUSES_VALUE)
    setSortByState('relevance')
    setPageState({ resetKey: '', page: 1 })
  }, [])

  const hasActiveFilters =
    stateFilter !== ALL_STATES_VALUE || statusFilter !== ALL_STATUSES_VALUE

  return {
    query,
    isQueryActive,
    stateFilter,
    statusFilter,
    hasActiveFilters,
    sortBy,
    pageSize,
    availableStates,
    availableStatuses,
    totalDatasetCount: companies.length,
    searchMatchCount: candidates.length,
    filteredCount: filteredItems.length,
    allFilteredSortedCompanies,
    pagination,
    setStateFilter,
    setStatusFilter,
    setSortBy,
    setPageSize,
    setCurrentPage,
    resetFilters,
    resetAll,
  }
}
