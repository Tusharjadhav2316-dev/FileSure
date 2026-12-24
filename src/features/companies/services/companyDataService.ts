import Papa from 'papaparse'
import {
  DatasetLoadError,
  type CsvParseIssue,
  type DatasetLoadResult,
  type RawCompanyRow,
} from '../types/company'
import { validateDataset } from '../utils/validateDataset'

const DEFAULT_USER_ERROR_MESSAGE =
  'Unable to load the company dataset. Please try again.'

let cachedLoadPromise: Promise<DatasetLoadResult> | null = null

/**
 * Builds a deployment-safe URL for `companies.csv` using Vite's `BASE_URL`.
 */
export function getCompaniesCsvUrl(
  baseUrl: string = import.meta.env.BASE_URL ?? '/',
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${normalizedBase}companies.csv`
}

/**
 * Parses a raw CSV string with PapaParse, rejects empty files or missing
 * required headers, and returns the validated dataset and diagnostic report.
 */
export function parseCompaniesCsvText(csvText: string): DatasetLoadResult {
  const stripped = csvText.replace(/^\uFEFF/, '')
  if (stripped.trim().length === 0) {
    throw new DatasetLoadError(
      'EMPTY_CSV',
      'Unable to load the company dataset because the file is empty.',
    )
  }

  const parsed = Papa.parse<RawCompanyRow>(stripped, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  })

  const parseIssues: CsvParseIssue[] = parsed.errors.map((error) => ({
    row: typeof error.row === 'number' ? error.row : undefined,
    message: error.message,
    code: error.code,
  }))

  const result = validateDataset(parsed.data, parsed.meta.fields, parseIssues)

  if (result.validationReport.missingHeaders.length > 0) {
    throw new DatasetLoadError(
      'MISSING_HEADERS',
      'Unable to load the company dataset because required columns are missing.',
      {
        details: result.validationReport.missingHeaders.map(
          (header) => `Missing required CSV header: "${header}"`,
        ),
      },
    )
  }

  return result
}

export interface LoadCompaniesOptions {
  url?: string
  signal?: AbortSignal
  fetchFn?: typeof fetch
}

/**
 * Fetches, parses, validates, and normalizes the company CSV dataset.
 * Independent of React UI components and safe against silent empty fallbacks.
 */
export async function loadCompanies(
  options: LoadCompaniesOptions = {},
): Promise<DatasetLoadResult> {
  const url = options.url ?? getCompaniesCsvUrl()
  const fetchImpl = options.fetchFn ?? fetch

  let response: Response
  try {
    response = await fetchImpl(url, { signal: options.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new DatasetLoadError('NETWORK_ERROR', DEFAULT_USER_ERROR_MESSAGE, {
      cause: error,
    })
  }

  if (!response.ok) {
    throw new DatasetLoadError('HTTP_ERROR', DEFAULT_USER_ERROR_MESSAGE, {
      status: response.status,
      details: [`HTTP ${response.status} while loading ${url}`],
    })
  }

  const csvText = await response.text()
  return parseCompaniesCsvText(csvText)
}

/**
 * Returns a deduplicated in-flight or resolved dataset load promise so
 * multiple mounts (including React StrictMode in development) do not trigger
 * redundant network requests. Failed requests clear the cache so retries work.
 */
export function loadCompaniesOnce(
  options: LoadCompaniesOptions = {},
): Promise<DatasetLoadResult> {
  if (!cachedLoadPromise) {
    cachedLoadPromise = loadCompanies(options).catch((error) => {
      cachedLoadPromise = null
      throw error
    })
  }
  return cachedLoadPromise
}

/** Clears the cached dataset promise (useful for explicit retries and tests). */
export function resetCompaniesCache(): void {
  cachedLoadPromise = null
}
