import { useMemo } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { useCompanies } from '../hooks/useCompanies'

const MAX_DISPLAYED_ISSUES = 10

interface StatItemProps {
  label: string
  value: number
}

function StatItem({ label, value }: StatItemProps) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-brand-navy">
        {value.toLocaleString('en-IN')}
      </dd>
    </div>
  )
}

/**
 * Minimal Phase 2 diagnostic view showing the real dataset ingestion and
 * validation state derived exclusively from the loaded CSV.
 */
export function DatasetStatus() {
  const {
    companies,
    loading,
    error,
    errorDetails,
    validationReport,
    isFullyValid,
    reload,
  } = useCompanies()

  const derivedMetrics = useMemo(() => {
    const states = new Set<string>()
    let emptyPreviousNames = 0

    for (const company of companies) {
      states.add(company.state)
      if (company.old_name.length === 0) {
        emptyPreviousNames += 1
      }
    }

    return {
      uniqueStates: states.size,
      emptyPreviousNames,
    }
  }, [companies])

  if (loading) {
    return (
      <section
        aria-live="polite"
        className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <Loader2
            className="h-4 w-4 animate-spin text-brand-accent"
            aria-hidden="true"
          />
          <span>Loading company dataset&hellip;</span>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Fetching, parsing, normalizing, and validating records from{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">
            companies.csv
          </code>
          .
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-lg border border-red-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <XCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Dataset Failed to Load
              </h2>
              <p className="mt-1 text-sm text-slate-600">{error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>

        {errorDetails.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 border-t border-slate-200 pt-4 pl-5 text-xs text-slate-600">
            {errorDetails.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  if (!validationReport) {
    return null
  }

  const displayedIssues = validationReport.issues.slice(0, MAX_DISPLAYED_ISSUES)
  const remainingIssueCount =
    validationReport.issues.length - displayedIssues.length

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {isFullyValid ? (
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="h-5 w-5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
          )}
          <div>
            <h2 className="text-base font-semibold text-brand-navy">
              {isFullyValid
                ? 'Dataset Loaded Successfully'
                : 'Dataset Loaded with Validation Issues'}
            </h2>
            <p className="text-xs text-slate-500">
              Diagnostic summary from live ingestion of{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
                companies.csv
              </code>
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            isFullyValid
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {isFullyValid ? 'Valid' : 'Issues Detected'}
        </span>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatItem label="Total Parsed Rows" value={validationReport.totalRows} />
        <StatItem label="Valid Records" value={validationReport.validRows} />
        <StatItem label="Invalid Records" value={validationReport.invalidRows} />
        <StatItem label="Unique States" value={derivedMetrics.uniqueStates} />
        <StatItem
          label="Duplicate Company Numbers"
          value={validationReport.duplicateCompanyNumbers.length}
        />
        <StatItem
          label="Empty Previous Names"
          value={derivedMetrics.emptyPreviousNames}
        />
      </dl>

      {!isFullyValid && (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Validation Issues ({validationReport.issues.length})
          </h3>
          {displayedIssues.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
              {displayedIssues.map((issue, idx) => (
                <li
                  key={`${issue.code}-${issue.rowNumber ?? 'file'}-${issue.field ?? 'none'}-${idx}`}
                  className="rounded border border-amber-100 bg-amber-50/60 px-3 py-1.5"
                >
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
          {remainingIssueCount > 0 && (
            <p className="mt-2 text-xs text-slate-500">
              And {remainingIssueCount} more issue(s) omitted from this summary.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
