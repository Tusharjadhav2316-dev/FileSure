import type { PaginationResult } from '../types/results.types'

/**
 * Clamps a 1-based page number to the valid range `[1, max(1, totalPages)]`.
 */
export function clampPage(page: number, totalPages: number): number {
  const safeTotalPages = Math.max(1, totalPages)
  if (!Number.isFinite(page) || page < 1) {
    return 1
  }
  return Math.min(Math.floor(page), safeTotalPages)
}

/**
 * Paginates an already-searched, filtered, and sorted array without mutating
 * the input collection.
 */
export function paginateCompanies<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number,
): PaginationResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize))
  const totalItems = items.length
  const totalPages = totalItems === 0 ? 1 : Math.ceil(totalItems / safePageSize)
  const currentPage = clampPage(requestedPage, totalPages)

  if (totalItems === 0) {
    return {
      items: [],
      currentPage: 1,
      pageSize: safePageSize,
      totalItems: 0,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    }
  }

  const zeroBasedStart = (currentPage - 1) * safePageSize
  const zeroBasedEnd = Math.min(zeroBasedStart + safePageSize, totalItems)

  return {
    items: items.slice(zeroBasedStart, zeroBasedEnd),
    currentPage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex: zeroBasedStart + 1,
    endIndex: zeroBasedEnd,
    hasPreviousPage: currentPage > 1,
    hasNextPage: currentPage < totalPages,
  }
}

/**
 * Generates compact page number items (with `'ellipsis'` gaps) for pagination
 * controls so large page counts remain readable on desktop and mobile.
 */
export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]
  const windowStart = Math.max(2, currentPage - 1)
  const windowEnd = Math.min(totalPages - 1, currentPage + 1)

  if (windowStart > 2) {
    pages.push('ellipsis')
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    pages.push(page)
  }

  if (windowEnd < totalPages - 1) {
    pages.push('ellipsis')
  }

  pages.push(totalPages)
  return pages
}
