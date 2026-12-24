import type { Company } from '../types/company'
import {
  buildCompaniesCsv,
  formatExportFilename,
  type ExportScope,
} from '../utils/csvExport'

export interface ExportResult {
  filename: string
  recordCount: number
  scope: ExportScope
}

/**
 * Pure CSV content generator kept separate from DOM download mechanics so it
 * can be unit-tested cleanly in any environment.
 */
export function generateCompaniesCsv(
  companies: readonly Company[],
  scope: ExportScope = 'all',
  date: Date = new Date(),
): { csvContent: string; filename: string; recordCount: number } {
  return {
    csvContent: buildCompaniesCsv(companies),
    filename: formatExportFilename(scope, date),
    recordCount: companies.length,
  }
}

/**
 * Triggers a browser CSV file download using Blob + temporary Object URL and
 * revokes the object URL afterward to avoid memory leaks.
 */
export function downloadCsvFile(csvContent: string, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('CSV download is only available in a browser environment.')
  }

  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new Error('Browser does not support Blob URL downloads.')
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const objectUrl = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  link.style.display = 'none'

  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    document.body.removeChild(link)
    // Defer revocation briefly so browsers finish initiating the download stream.
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 100)
  }
}

/**
 * Exports all validated company records regardless of active search, filters,
 * sorting, or pagination page.
 */
export function exportAllCompanies(
  companies: readonly Company[],
  date: Date = new Date(),
): ExportResult {
  if (companies.length === 0) {
    throw new Error('No company records are available to export.')
  }
  const { csvContent, filename, recordCount } = generateCompaniesCsv(
    companies,
    'all',
    date,
  )
  downloadCsvFile(csvContent, filename)
  return { filename, recordCount, scope: 'all' }
}

/**
 * Exports the complete matching filtered/sorted result set (never limited to
 * the currently rendered pagination page).
 */
export function exportCurrentResults(
  companies: readonly Company[],
  date: Date = new Date(),
): ExportResult {
  if (companies.length === 0) {
    throw new Error('No matching company records are available to export.')
  }
  const { csvContent, filename, recordCount } = generateCompaniesCsv(
    companies,
    'results',
    date,
  )
  downloadCsvFile(csvContent, filename)
  return { filename, recordCount, scope: 'results' }
}
