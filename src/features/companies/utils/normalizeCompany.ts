import type {
  Company,
  NormalizedRawCompanyRow,
  RawCompanyRow,
} from '../types/company'

/**
 * Trims leading and trailing whitespace from a raw CSV field value while
 * preserving internal casing, punctuation, and legal spelling.
 * Missing values (`undefined` or `null`) become an empty string.
 */
function normalizeTextField(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim()
}

/**
 * Performs non-destructive whitespace normalization across all expected CSV
 * fields before row validation runs. Invalid values are left intact (trimmed)
 * so the validation layer can report them instead of silently repairing them.
 */
export function normalizeRawCompanyRow(
  row: RawCompanyRow,
): NormalizedRawCompanyRow {
  return {
    company_number: normalizeTextField(row.company_number),
    name: normalizeTextField(row.name),
    old_name: normalizeTextField(row.old_name),
    state: normalizeTextField(row.state),
    incorporated: normalizeTextField(row.incorporated),
    status: normalizeTextField(row.status),
    paid_up_capital_inr: normalizeTextField(row.paid_up_capital_inr),
  }
}

const STRICT_NUMERIC_PATTERN = /^[+-]?\d+(\.\d+)?$/

/**
 * Strictly parses a normalized paid-up capital string into a finite number.
 * Returns `null` if the value is empty, contains non-numeric characters, or is
 * non-finite. Negative values are returned as negative numbers so validation
 * can emit a specific negative-capital error message.
 */
export function parsePaidUpCapitalNumber(rawValue: string): number | null {
  if (rawValue.length === 0 || !STRICT_NUMERIC_PATTERN.test(rawValue)) {
    return null
  }

  const parsed = Number(rawValue)
  if (!Number.isFinite(parsed)) {
    return null
  }

  return parsed
}

/**
 * Builds the final typed `Company` record from an already-validated normalized
 * row and parsed numeric capital value.
 */
export function normalizeCompany(
  normalized: NormalizedRawCompanyRow,
  paidUpCapitalInr: number,
): Company {
  return {
    company_number: normalized.company_number,
    name: normalized.name,
    old_name: normalized.old_name,
    state: normalized.state,
    incorporated: normalized.incorporated,
    status: normalized.status,
    paid_up_capital_inr: paidUpCapitalInr,
  }
}
