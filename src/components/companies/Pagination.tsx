import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  getVisiblePageNumbers,
  PAGE_SIZE_OPTIONS,
  type PageSizeOption,
} from '../../features/companies'

interface PaginationProps {
  currentPage: number
  totalPages: number
  pageSize: PageSizeOption
  totalItems: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: PageSizeOption) => void
}

export function Pagination({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  if (totalItems === 0) {
    return null
  }

  const pageNumbers = getVisiblePageNumbers(currentPage, totalPages)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-4 border-t border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
        <div className="flex items-center gap-2">
          <label
            htmlFor="company-page-size"
            className="text-xs font-medium text-navy/65"
          >
            Rows per page
          </label>
          <select
            id="company-page-size"
            value={pageSize}
            onChange={(event) =>
              onPageSizeChange(Number(event.target.value) as PageSizeOption)
            }
            className="rounded-lg border border-navy/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/20"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-navy/60">
          Page <strong className="text-navy tabular-nums">{currentPage}</strong>{' '}
          of <strong className="text-navy tabular-nums">{totalPages}</strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!hasPreviousPage}
          className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-semibold text-navy transition hover:border-electric/40 hover:text-electric disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((pageEntry, index) =>
            pageEntry === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-2 text-xs text-navy/45"
              >
                &hellip;
              </span>
            ) : (
              <button
                key={pageEntry}
                type="button"
                aria-current={pageEntry === currentPage ? 'page' : undefined}
                onClick={() => onPageChange(pageEntry)}
                className={`h-9 min-w-9 rounded-xl px-2.5 text-xs font-semibold tabular-nums transition ${
                  pageEntry === currentPage
                    ? 'bg-electric text-white shadow-sm shadow-electric/25'
                    : 'border border-navy/12 bg-white text-navy hover:border-electric/40 hover:text-electric'
                }`}
              >
                {pageEntry}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasNextPage}
          className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-semibold text-navy transition hover:border-electric/40 hover:text-electric disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
