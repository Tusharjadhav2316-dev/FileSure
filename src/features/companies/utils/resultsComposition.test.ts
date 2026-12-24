import { describe, expect, it } from 'vitest'
import {
  clampPage,
  filterCompanies,
  formatInrCapital,
  formatIsoDate,
  getAvailableStates,
  getAvailableStatuses,
  getMatchBadgeMeta,
  getVisiblePageNumbers,
  paginateCompanies,
  sortCompanies,
  type Company,
  type CompanyDirectoryItem,
} from '../index'

const COMPANIES: readonly Company[] = [
  {
    company_number: 'U16488TG1997PTC100685',
    name: 'Manthan Logistics Private Limited',
    old_name: 'Harbourly Electricals Private Limited',
    state: 'Telangana',
    incorporated: '1997-10-23',
    status: 'Active',
    paid_up_capital_inr: 42900000,
  },
  {
    company_number: 'U41667KA1994PTC104110',
    name: 'Manthan Logistics Private Limited',
    old_name: '',
    state: 'Karnataka',
    incorporated: '1994-05-12',
    status: 'Strike Off',
    paid_up_capital_inr: 15000000,
  },
  {
    company_number: 'U95186RJ1992PTC115207',
    name: 'Apex Diagnostics Private Limited',
    old_name: 'Lotusfield Healthcare Pvt Ltd',
    state: 'Rajasthan',
    incorporated: '2022-03-10',
    status: 'Amalgamated',
    paid_up_capital_inr: 8000000,
  },
  {
    company_number: 'U60065GJ2012PTC149868',
    name: 'Zenith Wellness Private Limited',
    old_name: '',
    state: 'Gujarat',
    incorporated: '2012-08-19',
    status: 'Under Liquidation',
    paid_up_capital_inr: 49900000,
  },
]

const ITEMS: readonly CompanyDirectoryItem[] = COMPANIES.map((company) => ({
  company,
  searchMatch: null,
}))

describe('filterCompanies', () => {
  it('derives sorted unique states and statuses from the dataset', () => {
    expect(getAvailableStates(COMPANIES)).toEqual([
      'Gujarat',
      'Karnataka',
      'Rajasthan',
      'Telangana',
    ])
    expect(getAvailableStatuses(COMPANIES)).toEqual([
      'Active',
      'Amalgamated',
      'Strike Off',
      'Under Liquidation',
    ])
  })

  it('filters by state, status, and combined state + status', () => {
    expect(
      filterCompanies(ITEMS, { state: 'Telangana', status: '' }).map(
        (i) => i.company.company_number,
      ),
    ).toEqual(['U16488TG1997PTC100685'])

    expect(
      filterCompanies(ITEMS, { state: '', status: 'Strike Off' }).map(
        (i) => i.company.company_number,
      ),
    ).toEqual(['U41667KA1994PTC104110'])

    expect(
      filterCompanies(ITEMS, { state: 'Telangana', status: 'Strike Off' }),
    ).toHaveLength(0)

    expect(filterCompanies(ITEMS, { state: '', status: '' })).toHaveLength(4)
  })
})

describe('sortCompanies', () => {
  it('preserves Phase 3 order for relevance and never mutates input', () => {
    const snapshot = JSON.stringify(ITEMS)
    const relevance = sortCompanies(ITEMS, 'relevance')
    expect(relevance.map((i) => i.company.company_number)).toEqual(
      ITEMS.map((i) => i.company.company_number),
    )

    const byNameAsc = sortCompanies(ITEMS, 'name-asc')
    expect(byNameAsc[0].company.name).toBe('Apex Diagnostics Private Limited')
    expect(byNameAsc[3].company.name).toBe('Zenith Wellness Private Limited')

    const byNameDesc = sortCompanies(ITEMS, 'name-desc')
    expect(byNameDesc[0].company.name).toBe('Zenith Wellness Private Limited')

    const newest = sortCompanies(ITEMS, 'incorporated-desc')
    expect(newest[0].company.incorporated).toBe('2022-03-10')

    const oldest = sortCompanies(ITEMS, 'incorporated-asc')
    expect(oldest[0].company.incorporated).toBe('1994-05-12')

    const highestCap = sortCompanies(ITEMS, 'capital-desc')
    expect(highestCap[0].company.paid_up_capital_inr).toBe(49900000)

    const lowestCap = sortCompanies(ITEMS, 'capital-asc')
    expect(lowestCap[0].company.paid_up_capital_inr).toBe(8000000)

    expect(JSON.stringify(ITEMS)).toBe(snapshot)
  })
})

describe('paginateCompanies', () => {
  const sample = Array.from({ length: 25 }, (_, i) => i + 1)

  it('paginates with page sizes 10, 20, and 50 and enforces boundaries', () => {
    const p1 = paginateCompanies(sample, 1, 10)
    expect(p1.items).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(p1.totalPages).toBe(3)
    expect(p1.startIndex).toBe(1)
    expect(p1.endIndex).toBe(10)
    expect(p1.hasPreviousPage).toBe(false)
    expect(p1.hasNextPage).toBe(true)

    const p3 = paginateCompanies(sample, 3, 10)
    expect(p3.items).toEqual([21, 22, 23, 24, 25])
    expect(p3.hasPreviousPage).toBe(true)
    expect(p3.hasNextPage).toBe(false)

    expect(paginateCompanies(sample, 1, 20).totalPages).toBe(2)
    expect(paginateCompanies(sample, 1, 50).totalPages).toBe(1)
  })

  it('clamps out-of-range pages and handles empty lists', () => {
    expect(clampPage(99, 3)).toBe(3)
    expect(clampPage(0, 3)).toBe(1)

    const clamped = paginateCompanies(sample, 10, 10)
    expect(clamped.currentPage).toBe(3)

    const empty = paginateCompanies([], 2, 10)
    expect(empty.items).toEqual([])
    expect(empty.currentPage).toBe(1)
    expect(empty.totalPages).toBe(1)
    expect(empty.startIndex).toBe(0)
    expect(empty.endIndex).toBe(0)
    expect(empty.hasPreviousPage).toBe(false)
    expect(empty.hasNextPage).toBe(false)
  })

  it('computes compact page number sequences with ellipsis', () => {
    expect(getVisiblePageNumbers(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(getVisiblePageNumbers(5, 10)).toEqual([
      1,
      'ellipsis',
      4,
      5,
      6,
      'ellipsis',
      10,
    ])
  })
})

describe('formatters', () => {
  it('formats INR paid-up capital and ISO dates without timezone shifts', () => {
    expect(formatInrCapital(42900000)).toBe('₹4,29,00,000')
    expect(formatIsoDate('1997-10-23')).toBe('23 Oct 1997')
    expect(formatIsoDate('1985-01-05')).toBe('5 Jan 1985')
  })

  it('maps Phase 3 match types to clear badge labels', () => {
    expect(getMatchBadgeMeta('exact-company-number').label).toBe('Exact Match')
    expect(getMatchBadgeMeta('exact-current-name').label).toBe('Exact Match')
    expect(getMatchBadgeMeta('exact-previous-name').label).toBe(
      'Previous Name Match',
    )
    expect(getMatchBadgeMeta('fuzzy-previous-name').label).toBe(
      'Previous Name Match',
    )
    expect(getMatchBadgeMeta('current-name-prefix').label).toBe('Partial Match')
    expect(getMatchBadgeMeta('fuzzy-current-name').label).toBe('Fuzzy Match')
  })
})
