export const REQUIRED_CSV_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const

export type CsvHeader = (typeof REQUIRED_CSV_HEADERS)[number]

export const COMPANY_STATUSES = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
] as const

export type CompanyStatus = (typeof COMPANY_STATUSES)[number]

export const EXPECTED_COMPANY_NUMBER_LENGTH = 21

/**
 * Application data model for a company record from `companies.csv`.
 *
 * Key data integrity notes:
 * - `company_number` is the unique 21-character identifier and must be used as the React key.
 * - `name` is not unique across records and must never be used as an identifier.
 * - `old_name` is preserved as an empty string (`""`) when no previous name is recorded.
 */
export interface Company {
  company_number: string
  name: string
  old_name: string
  state: string
  incorporated: string
  status: string
  paid_up_capital_inr: number
}

/** Raw row structure produced by PapaParse before normalization and validation. */
export type RawCompanyRow = Partial<Record<string, string | undefined>>

/** Whitespace-normalized string representation prior to numeric conversion. */
export interface NormalizedRawCompanyRow {
  company_number: string
  name: string
  old_name: string
  state: string
  incorporated: string
  status: string
  paid_up_capital_inr: string
}

export type ValidationIssueCode =
  | 'MISSING_HEADER'
  | 'CSV_PARSE_ERROR'
  | 'EMPTY_DATASET'
  | 'MISSING_REQUIRED_FIELD'
  | 'INVALID_COMPANY_NUMBER_LENGTH'
  | 'DUPLICATE_COMPANY_NUMBER'
  | 'INVALID_DATE'
  | 'UNEXPECTED_STATUS'
  | 'INVALID_CAPITAL'

export interface DatasetValidationIssue {
  /** 1-based data row number (excluding the header row), or `null` for file/header issues. */
  rowNumber: number | null
  field: string | null
  code: ValidationIssueCode
  message: string
  value?: string
}

export interface DatasetValidationReport {
  totalRows: number
  validRows: number
  invalidRows: number
  duplicateCompanyNumbers: string[]
  missingRequiredFields: number
  invalidDates: number
  invalidCapitalValues: number
  unexpectedStatuses: string[]
  missingHeaders: string[]
  parseErrorCount: number
  warnings: string[]
  issues: DatasetValidationIssue[]
}

export interface DatasetLoadResult {
  companies: Company[]
  validationReport: DatasetValidationReport
  isFullyValid: boolean
}

export interface CsvParseIssue {
  /** 0-based data row index as reported by PapaParse, if available. */
  row?: number
  message: string
  code?: string
}

export type DatasetLoadErrorCode =
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'EMPTY_CSV'
  | 'MISSING_HEADERS'
  | 'PARSE_ERROR'

export class DatasetLoadError extends Error {
  readonly code: DatasetLoadErrorCode
  readonly userMessage: string
  readonly status?: number
  readonly details?: string[]

  constructor(
    code: DatasetLoadErrorCode,
    userMessage: string,
    options?: {
      status?: number
      details?: string[]
      cause?: unknown
    },
  ) {
    super(userMessage, options?.cause !== undefined ? { cause: options.cause } : undefined)
    this.name = 'DatasetLoadError'
    this.code = code
    this.userMessage = userMessage
    this.status = options?.status
    this.details = options?.details
  }
}
