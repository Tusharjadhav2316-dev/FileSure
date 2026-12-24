import type { Company } from '../types/company'

export const UTF8_BOM = '\uFEFF'

export const EXPORT_CSV_HEADERS = [
  'Company Number',
  'Registered Company Name',
  'Previous Company Name',
  'State',
  'Incorporation Date',
  'Company Status',
  'Paid-up Capital (INR)',
] as const

export type ExportScope = 'all' | 'results'

const FORMULA_INJECTION_PREFIX_PATTERN = /^[=+\-@\t\r]/
const NEEDS_QUOTING_PATTERN = /[",\r\n]/

/**
 * Neutralizes spreadsheet formula injection for untrusted text fields by
 * prefixing dangerous leading characters with a single quote (`'`).
 * Never applied to numeric columns like `paid_up_capital_inr`.
 */
export function sanitizeCsvText(value: string): string {
  if (value.length === 0) {
    return ''
  }
  if (FORMULA_INJECTION_PREFIX_PATTERN.test(value)) {
    return `'${value}`
  }
  return value
}

/**
 * Escapes a single CSV field following RFC 4180 rules.
 */
export function escapeCsvCell(value: string | number): string {
  const raw = typeof value === 'number' ? String(value) : sanitizeCsvText(value)
  if (NEEDS_QUOTING_PATTERN.test(raw)) {
    return `"${raw.replaceAll('"', '""')}"`
  }
  return raw
}

/**
 * Formats a `Company` record into the ordered row cells matching
 * `EXPORT_CSV_HEADERS` while preserving original underlying values.
 */
export function companyToCsvRow(company: Company): string {
  const cells: ReadonlyArray<string | number> = [
    company.company_number,
    company.name,
    company.old_name,
    company.state,
    company.incorporated,
    company.status,
    company.paid_up_capital_inr,
  ]
  return cells.map(escapeCsvCell).join(',')
}

/**
 * Serializes a list of companies into a UTF-8 BOM-prefixed, RFC 4180 CSV
 * string ready for Excel and standard spreadsheet software.
 */
export function buildCompaniesCsv(companies: readonly Company[]): string {
  const headerLine = EXPORT_CSV_HEADERS.map(escapeCsvCell).join(',')
  if (companies.length === 0) {
    return `${UTF8_BOM}${headerLine}`
  }
  const lines = [headerLine, ...companies.map(companyToCsvRow)]
  return `${UTF8_BOM}${lines.join('\r\n')}`
}

/**
 * Formats a descriptive export filename using the local current date (`YYYY-MM-DD`).
 */
export function formatExportFilename(
  scope: ExportScope,
  date: Date = new Date(),
): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const prefix =
    scope === 'all' ? 'filesure-all-companies' : 'filesure-search-results'
  return `${prefix}-${year}-${month}-${day}.csv`
}
