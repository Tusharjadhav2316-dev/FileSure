import type { MatchType } from '../types/search.types'

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const MONTH_ABBREVIATIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export function formatInrCapital(amount: number): string {
  return INR_FORMATTER.format(amount)
}

/**
 * Formats an ISO `YYYY-MM-DD` date string without timezone shifts.
 */
export function formatIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) {
    return isoDate
  }
  const year = match[1]
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])
  const month = MONTH_ABBREVIATIONS[monthIndex]
  if (!month) {
    return isoDate
  }
  return `${day} ${month} ${year}`
}

export type MatchBadgeLabel =
  | 'Exact Match'
  | 'Previous Name Match'
  | 'Partial Match'
  | 'Fuzzy Match'

export interface MatchBadgeMeta {
  label: MatchBadgeLabel
  className: string
}

/**
 * Maps a Phase 3 `MatchType` directly to its user-facing match indicator badge.
 */
export function getMatchBadgeMeta(matchType: MatchType): MatchBadgeMeta {
  switch (matchType) {
    case 'exact-company-number':
    case 'exact-current-name':
      return {
        label: 'Exact Match',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      }
    case 'exact-previous-name':
    case 'previous-name-prefix':
    case 'previous-name-contains':
    case 'fuzzy-previous-name':
      return {
        label: 'Previous Name Match',
        className: 'border-electric/25 bg-electric/10 text-electric',
      }
    case 'partial-company-number':
    case 'current-name-prefix':
    case 'current-name-contains':
      return {
        label: 'Partial Match',
        className: 'border-sky-200 bg-sky-50 text-sky-700',
      }
    case 'fuzzy-current-name':
      return {
        label: 'Fuzzy Match',
        className: 'border-amber-200 bg-amber-50 text-amber-700',
      }
  }
}

export function getStatusBadgeClassName(status: string): string {
  switch (status) {
    case 'Active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700'
    case 'Amalgamated':
      return 'border-blue-200 bg-blue-50 text-blue-700'
    case 'Strike Off':
      return 'border-rose-200 bg-rose-50 text-rose-700'
    case 'Under Liquidation':
      return 'border-amber-200 bg-amber-50 text-amber-700'
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700'
  }
}
