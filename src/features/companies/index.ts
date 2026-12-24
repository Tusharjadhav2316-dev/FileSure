export {
  COMPANY_STATUSES,
  DatasetLoadError,
  EXPECTED_COMPANY_NUMBER_LENGTH,
  REQUIRED_CSV_HEADERS,
  type Company,
  type CompanyStatus,
  type CsvHeader,
  type CsvParseIssue,
  type DatasetLoadErrorCode,
  type DatasetLoadResult,
  type DatasetValidationIssue,
  type DatasetValidationReport,
  type NormalizedRawCompanyRow,
  type RawCompanyRow,
  type ValidationIssueCode,
} from './types/company'

export {
  DEFAULT_SEARCH_CONFIG,
  MATCH_PRIORITY,
  type CompanySearchConfig,
  type CompanySearchResult,
  type MatchType,
  type NormalizedSearchQuery,
} from './types/search.types'

export {
  ALL_STATES_VALUE,
  ALL_STATUSES_VALUE,
  COMPANY_SORT_OPTIONS,
  EXAMPLE_SEARCH_QUERIES,
  PAGE_SIZE_OPTIONS,
  type CompanyDirectoryItem,
  type CompanyFilters,
  type CompanySortOption,
  type PageSizeOption,
  type PaginationResult,
} from './types/results.types'

export {
  normalizeCompany,
  normalizeRawCompanyRow,
  parsePaidUpCapitalNumber,
} from './utils/normalizeCompany'

export {
  normalizeCompanyNumberForComparison,
  normalizeNameForComparison,
  normalizeSearchQuery,
} from './utils/normalizeSearchQuery'

export {
  isKnownCompanyStatus,
  isValidIsoDate,
  validateCompanyRow,
  type CompanyRowValidationResult,
} from './utils/validateCompany'

export {
  validateDataset,
  validateHeaders,
  type HeaderValidationResult,
} from './utils/validateDataset'

export {
  filterCompanies,
  getAvailableStates,
  getAvailableStatuses,
} from './utils/filterCompanies'

export { sortCompanies } from './utils/sortCompanies'

export {
  clampPage,
  getVisiblePageNumbers,
  paginateCompanies,
} from './utils/paginateCompanies'

export {
  formatInrCapital,
  formatIsoDate,
  getMatchBadgeMeta,
  getStatusBadgeClassName,
  type MatchBadgeLabel,
  type MatchBadgeMeta,
} from './utils/formatters'

export {
  buildCompaniesCsv,
  companyToCsvRow,
  escapeCsvCell,
  EXPORT_CSV_HEADERS,
  formatExportFilename,
  sanitizeCsvText,
  UTF8_BOM,
  type ExportScope,
} from './utils/csvExport'

export {
  downloadCsvFile,
  exportAllCompanies,
  exportCurrentResults,
  generateCompaniesCsv,
  type ExportResult,
} from './services/companyExportService'

export {
  useCompanyExport,
  type ExportFeedbackStatus,
  type UseCompanyExportResult,
} from './hooks/useCompanyExport'

export {
  getCompaniesCsvUrl,
  loadCompanies,
  loadCompaniesOnce,
  parseCompaniesCsvText,
  resetCompaniesCache,
  type LoadCompaniesOptions,
} from './services/companyDataService'

export {
  createCompanySearchEngine,
  searchCompanies,
  type CompanySearchEngine,
} from './services/companySearchService'

export { useCompanies, type UseCompaniesResult } from './hooks/useCompanies'
export {
  useCompanySearch,
  type UseCompanySearchResult,
} from './hooks/useCompanySearch'
export {
  useCompanyResults,
  type UseCompanyResultsResult,
} from './hooks/useCompanyResults'
export { DatasetStatus } from './components/DatasetStatus'
