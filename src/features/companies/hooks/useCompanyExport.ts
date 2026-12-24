import { useCallback, useEffect, useRef, useState } from 'react'
import type { Company } from '../types/company'
import {
  exportAllCompanies,
  exportCurrentResults,
  type ExportResult,
} from '../services/companyExportService'

export type ExportFeedbackStatus = 'idle' | 'success' | 'error'

export interface UseCompanyExportResult {
  status: ExportFeedbackStatus
  message: string | null
  lastExport: ExportResult | null
  exportAll: () => void
  exportResults: () => void
  clearStatus: () => void
}

const FEEDBACK_RESET_DELAY_MS = 4500

export function useCompanyExport(
  allCompanies: readonly Company[],
  filteredSortedCompanies: readonly Company[],
): UseCompanyExportResult {
  const [status, setStatus] = useState<ExportFeedbackStatus>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [lastExport, setLastExport] = useState<ExportResult | null>(null)
  const resetTimerRef = useRef<number | null>(null)

  const clearTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }
  }, [])

  const scheduleReset = useCallback(() => {
    clearTimer()
    resetTimerRef.current = window.setTimeout(() => {
      setStatus('idle')
      setMessage(null)
      resetTimerRef.current = null
    }, FEEDBACK_RESET_DELAY_MS)
  }, [clearTimer])

  useEffect(() => {
    return () => {
      clearTimer()
    }
  }, [clearTimer])

  const clearStatus = useCallback(() => {
    clearTimer()
    setStatus('idle')
    setMessage(null)
  }, [clearTimer])

  const runExport = useCallback(
    (action: () => ExportResult, label: string) => {
      try {
        const result = action()
        setLastExport(result)
        setStatus('success')
        setMessage(
          `Downloaded ${result.recordCount.toLocaleString('en-IN')} ${label} (${result.filename}).`,
        )
        scheduleReset()
      } catch {
        setStatus('error')
        setMessage('Unable to export CSV right now. Please try again.')
        scheduleReset()
      }
    },
    [scheduleReset],
  )

  const exportAll = useCallback(() => {
    runExport(() => exportAllCompanies(allCompanies), 'company records')
  }, [allCompanies, runExport])

  const exportResults = useCallback(() => {
    runExport(
      () => exportCurrentResults(filteredSortedCompanies),
      filteredSortedCompanies.length === 1
        ? 'matching company'
        : 'matching companies',
    )
  }, [filteredSortedCompanies, runExport])

  return {
    status,
    message,
    lastExport,
    exportAll,
    exportResults,
    clearStatus,
  }
}
