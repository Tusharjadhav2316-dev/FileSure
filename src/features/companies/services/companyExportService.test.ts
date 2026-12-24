import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  downloadCsvFile,
  exportAllCompanies,
  exportCurrentResults,
  type Company,
} from '../index'

const SAMPLE_COMPANIES: readonly Company[] = [
  {
    company_number: 'U16488TG1997PTC100685',
    name: 'Manthan Logistics Private Limited',
    old_name: 'Harbourly Electricals Private Limited',
    state: 'Telangana',
    incorporated: '1997-10-23',
    status: 'Active',
    paid_up_capital_inr: 42900000,
  },
]

describe('companyExportService', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('creates a UTF-8 CSV Blob, triggers download, and revokes the object URL', () => {
    vi.useFakeTimers()

    const createObjectUrlSpy = vi
      .fn<(blob: Blob) => string>()
      .mockReturnValue('blob:filesure-test-url')
    const revokeObjectUrlSpy = vi.fn<(url: string) => void>()

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlSpy,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectUrlSpy,
    })

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    downloadCsvFile('\uFEFFCompany Number\r\nU1', 'test.csv')

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1)
    const blobArg = createObjectUrlSpy.mock.calls[0][0]
    expect(blobArg).toBeInstanceOf(Blob)
    expect(blobArg.type).toBe('text/csv;charset=utf-8;')
    expect(clickSpy).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(150)
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:filesure-test-url')
  })

  it('returns filename and record count metadata for exportAllCompanies and exportCurrentResults', () => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn().mockReturnValue('blob:url'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const date = new Date(2026, 11, 24)
    expect(exportAllCompanies(SAMPLE_COMPANIES, date)).toEqual({
      filename: 'filesure-all-companies-2026-12-24.csv',
      recordCount: 1,
      scope: 'all',
    })
    expect(exportCurrentResults(SAMPLE_COMPANIES, date)).toEqual({
      filename: 'filesure-search-results-2026-12-24.csv',
      recordCount: 1,
      scope: 'results',
    })
  })

  it('throws when attempting to export zero records', () => {
    expect(() => exportAllCompanies([])).toThrow()
    expect(() => exportCurrentResults([])).toThrow()
  })
})
