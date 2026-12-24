import {
  COMPANY_SORT_OPTIONS,
  type CompanySortOption,
} from '../../features/companies'
import { ExportCsvMenu } from './ExportCsvMenu'

interface ResultsToolbarProps {
  totalDatasetCount: number
  searchMatchCount: number
  filteredCount: number
  startIndex: number
  endIndex: number
  isQueryActive: boolean
  hasActiveFilters: boolean
  sortBy: CompanySortOption
  onSortChange: (sort: CompanySortOption) => void
  onExportAll: () => void
  onExportResults: () => void
  disabled?: boolean
}

export function ResultsToolbar({
  totalDatasetCount,
  searchMatchCount,
  filteredCount,
  startIndex,
  endIndex,
  isQueryActive,
  hasActiveFilters,
  sortBy,
  onSortChange,
  onExportAll,
  onExportResults,
  disabled = false,
}: ResultsToolbarProps) {
  return (
    <div className="flex flex-col gap-4 border-t border-navy/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-0.5 text-sm text-navy/80">
        {filteredCount > 0 ? (
          <p className="font-semibold text-navy">
            Showing{' '}
            <span className="tabular-nums">
              {startIndex.toLocaleString('en-IN')}&ndash;
              {endIndex.toLocaleString('en-IN')}
            </span>{' '}
            of{' '}
            <span className="tabular-nums">
              {filteredCount.toLocaleString('en-IN')}
            </span>{' '}
            {isQueryActive || hasActiveFilters
              ? filteredCount === 1
                ? 'result'
                : 'results'
              : filteredCount === 1
                ? 'company'
                : 'companies'}
          </p>
        ) : (
          <p className="font-semibold text-navy">Showing 0 results</p>
        )}

        <p className="text-xs text-navy/60">
          <span className="tabular-nums">
            {totalDatasetCount.toLocaleString('en-IN')}
          </span>{' '}
          companies in the directory
          {isQueryActive && (
            <>
              {' '}
              &middot;{' '}
              <span className="tabular-nums">
                {searchMatchCount.toLocaleString('en-IN')}
              </span>{' '}
              search {searchMatchCount === 1 ? 'match' : 'matches'}
            </>
          )}
          {hasActiveFilters && (
            <>
              {' '}
              &middot;{' '}
              <span className="tabular-nums">
                {filteredCount.toLocaleString('en-IN')}
              </span>{' '}
              after filters
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-2.5">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="company-sort-select"
            className="shrink-0 text-xs font-semibold text-navy/70"
          >
            Sort by
          </label>
          <select
            id="company-sort-select"
            value={sortBy}
            disabled={disabled}
            onChange={(event) =>
              onSortChange(event.target.value as CompanySortOption)
            }
            className="w-full rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-sm text-navy shadow-xs transition focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {COMPANY_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <ExportCsvMenu
          totalCount={totalDatasetCount}
          filteredCount={filteredCount}
          disabled={disabled}
          onExportAll={onExportAll}
          onExportResults={onExportResults}
        />
      </div>
    </div>
  )
}
