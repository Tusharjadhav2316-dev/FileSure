import { AlertCircle, FilterX, RefreshCw, SearchX } from 'lucide-react'
import type { CompanyDirectoryItem } from '../../features/companies'
import { CompanyCard } from './CompanyCard'

interface CompanyResultsProps {
  items: CompanyDirectoryItem[]
  loading: boolean
  error: string | null
  isQueryActive: boolean
  searchMatchCount: number
  hasActiveFilters: boolean
  onRetry: () => void
  onResetFilters: () => void
  onClearSearchAndFilters: () => void
}

function LoadingSkeleton() {
  return (
    <div
      aria-live="polite"
      aria-label="Loading company records"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-2xl border border-navy/8 bg-white/80 p-6"
        >
          <div className="h-5 w-2/3 rounded-md bg-navy/10" />
          <div className="mt-3 h-3.5 w-1/2 rounded-md bg-navy/8" />
          <div className="mt-10 grid grid-cols-3 gap-3 border-t border-navy/8 pt-4">
            <div className="h-7 rounded-md bg-navy/8" />
            <div className="h-7 rounded-md bg-navy/8" />
            <div className="h-7 rounded-md bg-navy/8" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function CompanyResults({
  items,
  loading,
  error,
  isQueryActive,
  searchMatchCount,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onClearSearchAndFilters,
}: CompanyResultsProps) {
  if (loading) {
    return <LoadingSkeleton />
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-rose-200 bg-white p-10 text-center shadow-xs"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-bold text-navy">
          Unable to Load Company Records
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-navy/70">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-electric/25 transition hover:bg-[#1d4ed8]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </button>
      </div>
    )
  }

  // Case 1: Search returned matches, but active filters removed all of them.
  if (items.length === 0 && hasActiveFilters && searchMatchCount > 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-navy/10 bg-white p-10 text-center shadow-xs">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <FilterX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-bold text-navy">
          No matching companies for selected filters
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-navy/70">
          {isQueryActive
            ? `Your search found ${searchMatchCount.toLocaleString('en-IN')} matching ${searchMatchCount === 1 ? 'company' : 'companies'}, but the current state or status filter excluded them all.`
            : 'The selected state and status filters are too restrictive. Try resetting filters to view more companies.'}
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-electric/25 transition hover:bg-[#1d4ed8]"
        >
          Reset Filters
        </button>
      </div>
    )
  }

  // Case 2: No results at all for the search query.
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-navy/10 bg-white p-10 text-center shadow-xs">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-electric/10 text-electric">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-bold text-navy">
          No companies found
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-navy/70">
          Try checking the spelling, searching with a previous company name or
          using a company identification number.
        </p>
        <button
          type="button"
          onClick={onClearSearchAndFilters}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-navy/15 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:border-electric hover:text-electric"
        >
          {isQueryActive || hasActiveFilters
            ? 'Clear Search & Filters'
            : 'Reload Directory'}
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {items.map((item) => (
        <CompanyCard key={item.company.company_number} item={item} />
      ))}
    </div>
  )
}
