import { type FormEvent, type RefObject } from 'react'
import { AlertCircle, CheckCircle2, Search, X } from 'lucide-react'
import {
  EXAMPLE_SEARCH_QUERIES,
  useCompanyExport,
  type Company,
  type UseCompanyResultsResult,
} from '../../features/companies'
import { CompanyResults } from './CompanyResults'
import { Pagination } from './Pagination'
import { ResultsToolbar } from './ResultsToolbar'
import { SearchFilters } from './SearchFilters'

interface CompanySearchSectionProps {
  companies: readonly Company[]
  query: string
  onQueryChange: (query: string) => void
  onSelectExample: (example: string) => void
  loading: boolean
  error: string | null
  onRetry: () => void
  resultsState: UseCompanyResultsResult
  inputRef?: RefObject<HTMLInputElement | null>
}

export function CompanySearchSection({
  companies,
  query,
  onQueryChange,
  onSelectExample,
  loading,
  error,
  onRetry,
  resultsState,
  inputRef,
}: CompanySearchSectionProps) {
  const exportState = useCompanyExport(
    companies,
    resultsState.allFilteredSortedCompanies,
  )
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    inputRef?.current?.focus()
  }

  const handleClearSearchAndFilters = () => {
    if (!resultsState.isQueryActive && !resultsState.hasActiveFilters) {
      onRetry()
      return
    }
    resultsState.resetAll(() => onQueryChange(''))
  }

  const directoryCountLabel =
    resultsState.totalDatasetCount > 0
      ? resultsState.totalDatasetCount.toLocaleString('en-IN')
      : '600'

  return (
    <section
      id="search"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric">
          Company Directory
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          Explore Company Records
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-navy/75 sm:text-base">
          Search and discover company information from our collection of{' '}
          <span className="tabular-nums">{directoryCountLabel}</span> records.
        </p>
      </div>

      {/* Main Search + Filters Surface */}
      <div className="space-y-6 rounded-3xl border border-navy/10 bg-white/85 p-5 shadow-lg shadow-navy/5 backdrop-blur-md sm:p-7">
        {/* Search Input */}
        <div className="space-y-3">
          <form
            onSubmit={handleSubmit}
            className="search-shell flex flex-col gap-2 rounded-2xl border border-navy/15 bg-white p-2 shadow-xs transition sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2">
              <span className="pl-2.5 text-navy/45" aria-hidden="true">
                <Search className="h-5 w-5" />
              </span>
              <input
                id="directory-company-search"
                name="directory-company-search"
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                autoComplete="off"
                placeholder="Search by company name, previous name or CIN..."
                aria-label="Search by company name, previous name or CIN"
                className="w-full bg-transparent px-1 py-2 text-sm text-navy placeholder:text-navy/45 focus:outline-none sm:text-base"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search query"
                  className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy/50 transition hover:bg-navy/5 hover:text-navy"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="w-full shrink-0 rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-electric/25 transition hover:bg-[#1d4ed8] active:scale-[0.98] sm:w-auto"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-navy/55">
              Try searching:
            </span>
            {EXAMPLE_SEARCH_QUERIES.map((example) => {
              const isCin = /^U\d/.test(example)
              return (
                <button
                  key={example}
                  type="button"
                  onClick={() => onSelectExample(example)}
                  className={`rounded-full border border-navy/12 bg-ice/80 px-3 py-1 text-xs font-medium text-navy transition hover:border-electric hover:text-electric ${
                    isCin ? 'font-mono' : ''
                  }`}
                >
                  {example}
                </button>
              )
            })}
          </div>
        </div>

        {/* Filters */}
        <SearchFilters
          availableStates={resultsState.availableStates}
          availableStatuses={resultsState.availableStatuses}
          stateFilter={resultsState.stateFilter}
          statusFilter={resultsState.statusFilter}
          hasActiveFilters={resultsState.hasActiveFilters}
          onStateChange={resultsState.setStateFilter}
          onStatusChange={resultsState.setStatusFilter}
          onResetFilters={resultsState.resetFilters}
          disabled={loading || Boolean(error)}
        />

        {/* Results Count + Sort + Export Toolbar */}
        {!loading && !error && (
          <div className="space-y-3">
            <ResultsToolbar
              totalDatasetCount={resultsState.totalDatasetCount}
              searchMatchCount={resultsState.searchMatchCount}
              filteredCount={resultsState.filteredCount}
              startIndex={resultsState.pagination.startIndex}
              endIndex={resultsState.pagination.endIndex}
              isQueryActive={resultsState.isQueryActive}
              hasActiveFilters={resultsState.hasActiveFilters}
              sortBy={resultsState.sortBy}
              onSortChange={resultsState.setSortBy}
              onExportAll={exportState.exportAll}
              onExportResults={exportState.exportResults}
              disabled={loading || Boolean(error)}
            />

            {exportState.status !== 'idle' && exportState.message && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-xs font-medium ${
                  exportState.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  {exportState.status === 'success' ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="h-4 w-4 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                  )}
                  <span>{exportState.message}</span>
                </span>
                <button
                  type="button"
                  onClick={exportState.clearStatus}
                  aria-label="Dismiss export notification"
                  className="rounded p-0.5 hover:bg-black/5"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Results / Loading / Error / Empty States */}
        <CompanyResults
          items={resultsState.pagination.items}
          loading={loading}
          error={error}
          isQueryActive={resultsState.isQueryActive}
          searchMatchCount={resultsState.searchMatchCount}
          hasActiveFilters={resultsState.hasActiveFilters}
          onRetry={onRetry}
          onResetFilters={resultsState.resetFilters}
          onClearSearchAndFilters={handleClearSearchAndFilters}
        />

        {/* Pagination */}
        {!loading && !error && (
          <Pagination
            currentPage={resultsState.pagination.currentPage}
            totalPages={resultsState.pagination.totalPages}
            pageSize={resultsState.pageSize}
            totalItems={resultsState.pagination.totalItems}
            hasPreviousPage={resultsState.pagination.hasPreviousPage}
            hasNextPage={resultsState.pagination.hasNextPage}
            onPageChange={resultsState.setCurrentPage}
            onPageSizeChange={resultsState.setPageSize}
          />
        )}
      </div>
    </section>
  )
}
