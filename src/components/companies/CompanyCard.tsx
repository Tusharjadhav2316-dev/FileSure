import { useState } from 'react'
import {
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  MapPin,
} from 'lucide-react'
import {
  formatInrCapital,
  formatIsoDate,
  getMatchBadgeMeta,
  getStatusBadgeClassName,
  type CompanyDirectoryItem,
} from '../../features/companies'

interface CompanyCardProps {
  item: CompanyDirectoryItem
}

export function CompanyCard({ item }: CompanyCardProps) {
  const { company, searchMatch } = item
  const [copied, setCopied] = useState(false)

  const handleCopyCin = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(company.company_number)
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const matchBadge = searchMatch
    ? getMatchBadgeMeta(searchMatch.matchType)
    : null

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-navy/10 bg-white/90 p-5 shadow-sm transition hover:border-electric/35 hover:shadow-md sm:p-6">
      {/* Top Row: Name + Badges */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="font-display text-lg font-bold leading-snug text-navy break-words">
            {company.name}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium tracking-wide text-navy/70">
              {company.company_number}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.company_number}`}
              className="inline-flex items-center gap-1 rounded-md border border-navy/10 bg-ice px-2 py-0.5 text-[11px] font-medium text-navy/75 transition hover:border-electric/40 hover:text-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <span className="sr-only" aria-live="polite">
              {copied ? `Copied CIN ${company.company_number} to clipboard` : ''}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {matchBadge && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${matchBadge.className}`}
            >
              {matchBadge.label}
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClassName(company.status)}`}
          >
            {company.status}
          </span>
        </div>
      </div>

      {/* Previous Name (only displayed when available) */}
      {company.old_name.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-electric/15 bg-ice/80 px-3 py-2 text-xs text-navy/80">
          <History
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric"
            aria-hidden="true"
          />
          <p className="min-w-0 break-words">
            <span className="font-semibold text-navy">Previously known as:</span>{' '}
            {company.old_name}
          </p>
        </div>
      )}

      {/* Metadata Row */}
      <dl className="mt-auto grid grid-cols-1 gap-3 border-t border-navy/8 pt-4 text-xs sm:grid-cols-3 sm:pt-5">
        <div className="flex items-start gap-2">
          <MapPin
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy/45"
            aria-hidden="true"
          />
          <div>
            <dt className="font-medium text-navy/50">State</dt>
            <dd className="mt-0.5 text-sm font-semibold text-navy">
              {company.state}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Calendar
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy/45"
            aria-hidden="true"
          />
          <div>
            <dt className="font-medium text-navy/50">Incorporated</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-navy">
              {formatIsoDate(company.incorporated)}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <IndianRupee
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy/45"
            aria-hidden="true"
          />
          <div>
            <dt className="font-medium text-navy/50">Paid-up Capital</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-navy">
              {formatInrCapital(company.paid_up_capital_inr)}
            </dd>
          </div>
        </div>
      </dl>
    </article>
  )
}
