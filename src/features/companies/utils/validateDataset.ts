import {
  REQUIRED_CSV_HEADERS,
  type Company,
  type CsvParseIssue,
  type DatasetLoadResult,
  type DatasetValidationIssue,
  type DatasetValidationReport,
  type RawCompanyRow,
} from '../types/company'
import { validateCompanyRow } from './validateCompany'

export interface HeaderValidationResult {
  valid: boolean
  missingHeaders: string[]
  issues: DatasetValidationIssue[]
}

/**
 * Verifies that all seven required CSV headers are present using exact names.
 * Unexpected or misspelled column names are never silently remapped.
 */
export function validateHeaders(
  headers: readonly string[] | undefined,
): HeaderValidationResult {
  const headerSet = new Set(headers ?? [])
  const missingHeaders: string[] = []
  const issues: DatasetValidationIssue[] = []

  for (const required of REQUIRED_CSV_HEADERS) {
    if (!headerSet.has(required)) {
      missingHeaders.push(required)
      issues.push({
        rowNumber: null,
        field: required,
        code: 'MISSING_HEADER',
        message: `Missing required CSV header: "${required}".`,
      })
    }
  }

  return {
    valid: missingHeaders.length === 0,
    missingHeaders,
    issues,
  }
}

/**
 * Validates headers, CSV parse errors, row-level constraints, and dataset-level
 * uniqueness on `company_number`. Duplicate company names and old names are
 * intentionally permitted.
 */
export function validateDataset(
  rows: readonly RawCompanyRow[],
  headers: readonly string[] | undefined,
  parseErrors: readonly CsvParseIssue[] = [],
): DatasetLoadResult {
  const issues: DatasetValidationIssue[] = []
  const warnings: string[] = []
  const companies: Company[] = []

  for (const parseError of parseErrors) {
    const rowNumber =
      typeof parseError.row === 'number' ? parseError.row + 1 : null
    const prefix = rowNumber !== null ? `Row ${rowNumber}: ` : ''
    issues.push({
      rowNumber,
      field: null,
      code: 'CSV_PARSE_ERROR',
      message: `${prefix}CSV parse error: ${parseError.message}`,
      value: parseError.code,
    })
  }

  const headerResult = validateHeaders(headers)
  if (!headerResult.valid) {
    issues.push(...headerResult.issues)
    const report: DatasetValidationReport = {
      totalRows: rows.length,
      validRows: 0,
      invalidRows: rows.length,
      duplicateCompanyNumbers: [],
      missingRequiredFields: 0,
      invalidDates: 0,
      invalidCapitalValues: 0,
      unexpectedStatuses: [],
      missingHeaders: headerResult.missingHeaders,
      parseErrorCount: parseErrors.length,
      warnings: [
        `Dataset rejected because required headers are missing: ${headerResult.missingHeaders.join(', ')}.`,
      ],
      issues,
    }
    return {
      companies: [],
      validationReport: report,
      isFullyValid: false,
    }
  }

  const seenCompanyNumbers = new Map<string, number>()
  const duplicateCompanyNumberSet = new Set<string>()
  const unexpectedStatusSet = new Set<string>()

  let missingRequiredFields = 0
  let invalidDates = 0
  let invalidCapitalValues = 0
  let invalidRows = 0

  rows.forEach((row, index) => {
    const rowNumber = index + 1
    const result = validateCompanyRow(row, rowNumber)
    let rowHasError = !result.isValid

    for (const issue of result.issues) {
      issues.push(issue)
      if (issue.code === 'MISSING_REQUIRED_FIELD') {
        missingRequiredFields += 1
      } else if (issue.code === 'INVALID_DATE') {
        invalidDates += 1
      } else if (issue.code === 'INVALID_CAPITAL') {
        invalidCapitalValues += 1
      } else if (issue.code === 'UNEXPECTED_STATUS' && issue.value) {
        unexpectedStatusSet.add(issue.value)
      }
    }

    const companyNumber = result.normalized.company_number
    if (companyNumber.length > 0) {
      const firstRowNumber = seenCompanyNumbers.get(companyNumber)
      if (firstRowNumber !== undefined) {
        rowHasError = true
        duplicateCompanyNumberSet.add(companyNumber)
        issues.push({
          rowNumber,
          field: 'company_number',
          code: 'DUPLICATE_COMPANY_NUMBER',
          message: `Row ${rowNumber}: duplicate "company_number" "${companyNumber}" (first seen at row ${firstRowNumber}).`,
          value: companyNumber,
        })
      } else {
        seenCompanyNumbers.set(companyNumber, rowNumber)
      }
    }

    if (rowHasError) {
      invalidRows += 1
      return
    }

    if (result.company) {
      companies.push(result.company)
    }
  })

  if (rows.length === 0) {
    issues.push({
      rowNumber: null,
      field: null,
      code: 'EMPTY_DATASET',
      message: 'Dataset contains headers but no company records.',
    })
    warnings.push('Dataset contains headers but no company records.')
  }

  const duplicateCompanyNumbers = Array.from(duplicateCompanyNumberSet)
  const unexpectedStatuses = Array.from(unexpectedStatusSet)

  if (duplicateCompanyNumbers.length > 0) {
    warnings.push(
      `Found ${duplicateCompanyNumbers.length} duplicate company number(s).`,
    )
  }
  if (unexpectedStatuses.length > 0) {
    warnings.push(
      `Found unexpected company status value(s): ${unexpectedStatuses.join(', ')}.`,
    )
  }
  if (parseErrors.length > 0) {
    warnings.push(`Encountered ${parseErrors.length} CSV parsing error(s).`)
  }
  if (invalidRows > 0) {
    warnings.push(`${invalidRows} row(s) failed validation and were excluded.`)
  }

  const validationReport: DatasetValidationReport = {
    totalRows: rows.length,
    validRows: companies.length,
    invalidRows,
    duplicateCompanyNumbers,
    missingRequiredFields,
    invalidDates,
    invalidCapitalValues,
    unexpectedStatuses,
    missingHeaders: [],
    parseErrorCount: parseErrors.length,
    warnings,
    issues,
  }

  const isFullyValid =
    rows.length > 0 && parseErrors.length === 0 && invalidRows === 0

  return {
    companies,
    validationReport,
    isFullyValid,
  }
}
