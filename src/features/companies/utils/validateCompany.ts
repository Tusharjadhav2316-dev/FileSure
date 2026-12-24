import {
  COMPANY_STATUSES,
  EXPECTED_COMPANY_NUMBER_LENGTH,
  type Company,
  type CompanyStatus,
  type DatasetValidationIssue,
  type NormalizedRawCompanyRow,
  type RawCompanyRow,
} from '../types/company'
import {
  normalizeCompany,
  normalizeRawCompanyRow,
  parsePaidUpCapitalNumber,
} from './normalizeCompany'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const KNOWN_STATUS_SET: ReadonlySet<string> = new Set<string>(COMPANY_STATUSES)

const REQUIRED_FIELDS = [
  'company_number',
  'name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const

export interface CompanyRowValidationResult {
  isValid: boolean
  company: Company | null
  normalized: NormalizedRawCompanyRow
  issues: DatasetValidationIssue[]
}

/**
 * Validates that a string is a real calendar date strictly formatted as
 * `YYYY-MM-DD`, using UTC arithmetic to avoid locale-dependent parsing.
 */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }

  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function isKnownCompanyStatus(value: string): value is CompanyStatus {
  return KNOWN_STATUS_SET.has(value)
}

/**
 * Normalizes and validates a single company row (excluding cross-row checks
 * such as `company_number` uniqueness, which belong in `validateDataset`).
 */
export function validateCompanyRow(
  row: RawCompanyRow,
  rowNumber: number,
): CompanyRowValidationResult {
  const normalized = normalizeRawCompanyRow(row)
  const issues: DatasetValidationIssue[] = []

  for (const field of REQUIRED_FIELDS) {
    if (normalized[field].length === 0) {
      issues.push({
        rowNumber,
        field,
        code: 'MISSING_REQUIRED_FIELD',
        message: `Row ${rowNumber}: required field "${field}" is empty.`,
        value: normalized[field],
      })
    }
  }

  if (
    normalized.company_number.length > 0 &&
    normalized.company_number.length !== EXPECTED_COMPANY_NUMBER_LENGTH
  ) {
    issues.push({
      rowNumber,
      field: 'company_number',
      code: 'INVALID_COMPANY_NUMBER_LENGTH',
      message: `Row ${rowNumber}: "company_number" must be ${EXPECTED_COMPANY_NUMBER_LENGTH} characters long (received ${normalized.company_number.length}).`,
      value: normalized.company_number,
    })
  }

  if (
    normalized.incorporated.length > 0 &&
    !isValidIsoDate(normalized.incorporated)
  ) {
    issues.push({
      rowNumber,
      field: 'incorporated',
      code: 'INVALID_DATE',
      message: `Row ${rowNumber}: "incorporated" must be a valid YYYY-MM-DD date.`,
      value: normalized.incorporated,
    })
  }

  if (
    normalized.status.length > 0 &&
    !isKnownCompanyStatus(normalized.status)
  ) {
    issues.push({
      rowNumber,
      field: 'status',
      code: 'UNEXPECTED_STATUS',
      message: `Row ${rowNumber}: unexpected status "${normalized.status}".`,
      value: normalized.status,
    })
  }

  let parsedCapital: number | null = null
  if (normalized.paid_up_capital_inr.length > 0) {
    parsedCapital = parsePaidUpCapitalNumber(normalized.paid_up_capital_inr)
    if (parsedCapital === null) {
      issues.push({
        rowNumber,
        field: 'paid_up_capital_inr',
        code: 'INVALID_CAPITAL',
        message: `Row ${rowNumber}: "paid_up_capital_inr" must be a valid finite number.`,
        value: normalized.paid_up_capital_inr,
      })
    } else if (parsedCapital < 0) {
      issues.push({
        rowNumber,
        field: 'paid_up_capital_inr',
        code: 'INVALID_CAPITAL',
        message: `Row ${rowNumber}: "paid_up_capital_inr" cannot be negative.`,
        value: normalized.paid_up_capital_inr,
      })
      parsedCapital = null
    }
  }

  const company =
    issues.length === 0 && parsedCapital !== null
      ? normalizeCompany(normalized, parsedCapital)
      : null

  return {
    isValid: company !== null,
    company,
    normalized,
    issues,
  }
}
