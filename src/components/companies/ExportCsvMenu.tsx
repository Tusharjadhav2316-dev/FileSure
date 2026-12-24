import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown, Download, FileSpreadsheet } from 'lucide-react'

interface ExportCsvMenuProps {
  totalCount: number
  filteredCount: number
  disabled?: boolean
  onExportAll: () => void
  onExportResults: () => void
}

export function ExportCsvMenu({
  totalCount,
  filteredCount,
  disabled = false,
  onExportAll,
  onExportResults,
}: ExportCsvMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const allOptionRef = useRef<HTMLButtonElement | null>(null)
  const resultsOptionRef = useRef<HTMLButtonElement | null>(null)

  const canExportAll = !disabled && totalCount > 0
  const canExportResults = !disabled && filteredCount > 0

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' && !open && !disabled) {
      event.preventDefault()
      setOpen(true)
      window.setTimeout(() => {
        allOptionRef.current?.focus()
      }, 0)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (
        document.activeElement === allOptionRef.current &&
        canExportResults
      ) {
        resultsOptionRef.current?.focus()
      } else {
        allOptionRef.current?.focus()
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (document.activeElement === resultsOptionRef.current && canExportAll) {
        allOptionRef.current?.focus()
      } else if (canExportResults) {
        resultsOptionRef.current?.focus()
      }
    }
  }

  const handleSelectAll = () => {
    setOpen(false)
    triggerRef.current?.focus()
    onExportAll()
  }

  const handleSelectResults = () => {
    if (!canExportResults) {
      return
    }
    setOpen(false)
    triggerRef.current?.focus()
    onExportResults()
  }

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || totalCount === 0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="export-csv-menu"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-navy/15 bg-white px-4 py-2 text-sm font-semibold text-navy shadow-xs transition hover:border-electric/40 hover:text-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Export CSV</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-navy/50 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="export-csv-menu"
          role="menu"
          aria-label="CSV export options"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 left-0 z-30 mt-2 rounded-2xl border border-navy/12 bg-white p-1.5 shadow-xl shadow-navy/10 sm:left-auto sm:w-72"
        >
          <button
            ref={allOptionRef}
            type="button"
            role="menuitem"
            disabled={!canExportAll}
            onClick={handleSelectAll}
            className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-ice focus-visible:bg-ice focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-electric disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileSpreadsheet
              className="mt-0.5 h-4 w-4 shrink-0 text-electric"
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-navy">
                Export all companies ({totalCount.toLocaleString('en-IN')})
              </span>
              <span className="block text-xs text-navy/60">
                Complete directory regardless of filters or page
              </span>
            </span>
          </button>

          <button
            ref={resultsOptionRef}
            type="button"
            role="menuitem"
            disabled={!canExportResults}
            onClick={handleSelectResults}
            className="mt-0.5 flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-ice focus-visible:bg-ice focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-electric disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download
              className="mt-0.5 h-4 w-4 shrink-0 text-navy/70"
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-navy">
                Export current results ({filteredCount.toLocaleString('en-IN')})
              </span>
              <span className="block text-xs text-navy/60">
                {canExportResults
                  ? 'All matching records in current sort order'
                  : 'No matching records to export'}
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
