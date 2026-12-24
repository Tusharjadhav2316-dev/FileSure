import { RotateCcw } from 'lucide-react'
import {
  ALL_STATES_VALUE,
  ALL_STATUSES_VALUE,
} from '../../features/companies'

interface SearchFiltersProps {
  availableStates: string[]
  availableStatuses: string[]
  stateFilter: string
  statusFilter: string
  hasActiveFilters: boolean
  onStateChange: (state: string) => void
  onStatusChange: (status: string) => void
  onResetFilters: () => void
  disabled?: boolean
}

export function SearchFilters({
  availableStates,
  availableStatuses,
  stateFilter,
  statusFilter,
  hasActiveFilters,
  onStateChange,
  onStatusChange,
  onResetFilters,
  disabled = false,
}: SearchFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-col gap-1.5 sm:min-w-[200px]">
        <label
          htmlFor="company-state-filter"
          className="text-xs font-semibold text-navy/70"
        >
          State
        </label>
        <select
          id="company-state-filter"
          value={stateFilter}
          disabled={disabled}
          onChange={(event) => onStateChange(event.target.value)}
          className="rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy shadow-xs transition focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value={ALL_STATES_VALUE}>All States</option>
          {availableStates.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5 sm:min-w-[200px]">
        <label
          htmlFor="company-status-filter"
          className="text-xs font-semibold text-navy/70"
        >
          Company Status
        </label>
        <select
          id="company-status-filter"
          value={statusFilter}
          disabled={disabled}
          onChange={(event) => onStatusChange(event.target.value)}
          className="rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy shadow-xs transition focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value={ALL_STATUSES_VALUE}>All Statuses</option>
          {availableStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        disabled={disabled || !hasActiveFilters}
        onClick={onResetFilters}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm font-medium text-navy transition hover:border-electric/40 hover:text-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Reset Filters
      </button>
    </div>
  )
}
