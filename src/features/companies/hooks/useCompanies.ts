import { useCallback, useEffect, useState } from 'react'
import {
  loadCompaniesOnce,
  resetCompaniesCache,
} from '../services/companyDataService'
import {
  DatasetLoadError,
  type Company,
  type DatasetValidationReport,
} from '../types/company'

export interface UseCompaniesResult {
  companies: Company[]
  loading: boolean
  error: string | null
  errorDetails: string[]
  validationReport: DatasetValidationReport | null
  isFullyValid: boolean
  reload: () => void
}

const GENERIC_ERROR_MESSAGE =
  'Unable to load the company dataset. Please try again.'

/**
 * Loads, validates, and caches the company dataset once per session, exposing
 * loading state, user-safe error messages, and the validation report.
 */
export function useCompanies(): UseCompaniesResult {
  const [companies, setCompanies] = useState<Company[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [errorDetails, setErrorDetails] = useState<string[]>([])
  const [validationReport, setValidationReport] =
    useState<DatasetValidationReport | null>(null)
  const [isFullyValid, setIsFullyValid] = useState<boolean>(false)
  const [reloadToken, setReloadToken] = useState<number>(0)

  const reload = useCallback(() => {
    resetCompaniesCache()
    setReloadToken((current) => current + 1)
  }, [])

  useEffect(() => {
    let active = true

    loadCompaniesOnce()
      .then((result) => {
        if (!active) {
          return
        }
        setCompanies(result.companies)
        setValidationReport(result.validationReport)
        setIsFullyValid(result.isFullyValid)
        setError(null)
        setErrorDetails([])
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (!active) {
          return
        }
        if (caught instanceof DOMException && caught.name === 'AbortError') {
          return
        }
        const userMessage =
          caught instanceof DatasetLoadError
            ? caught.userMessage
            : GENERIC_ERROR_MESSAGE
        const details =
          caught instanceof DatasetLoadError && caught.details
            ? caught.details
            : []

        setCompanies([])
        setValidationReport(null)
        setIsFullyValid(false)
        setError(userMessage)
        setErrorDetails(details)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadToken])

  return {
    companies,
    loading,
    error,
    errorDetails,
    validationReport,
    isFullyValid,
    reload,
  }
}
