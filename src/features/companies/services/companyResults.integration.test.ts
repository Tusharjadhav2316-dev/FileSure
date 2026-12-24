import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCompaniesCsvText } from './companyDataService'
import { createCompanySearchEngine } from './companySearchService'
import {
  filterCompanies,
  getAvailableStates,
  getAvailableStatuses,
} from '../utils/filterCompanies'
import { paginateCompanies } from '../utils/paginateCompanies'
import { sortCompanies } from '../utils/sortCompanies'

const csvPath = resolve(process.cwd(), 'public', 'companies.csv')
const csvText = readFileSync(csvPath, 'utf-8')
const { companies } = parseCompaniesCsvText(csvText)
const engine = createCompanySearchEngine(companies)

describe('Phase 4 composition pipeline on public/companies.csv', () => {
  it('derives all 10 states and all 4 statuses from the real dataset', () => {
    expect(getAvailableStates(companies)).toHaveLength(10)
    expect(getAvailableStatuses(companies)).toEqual([
      'Active',
      'Amalgamated',
      'Strike Off',
      'Under Liquidation',
    ])
  })

  it('composes search + state + status filters while preserving separate duplicate names', () => {
    const searchHits = engine.search('Manthan Logistics Private Limited')
    const composed = searchHits.map((searchMatch) => ({
      company: searchMatch.company,
      searchMatch,
    }))

    const exactAll = composed.filter(
      (i) => i.searchMatch.matchType === 'exact-current-name',
    )
    expect(exactAll).toHaveLength(5)

    const telanganaOnly = filterCompanies(exactAll, {
      state: 'Telangana',
      status: '',
    })
    expect(telanganaOnly).toHaveLength(2)

    const telanganaActive = filterCompanies(exactAll, {
      state: 'Telangana',
      status: 'Active',
    })
    expect(
      telanganaActive.every(
        (i) =>
          i.company.state === 'Telangana' && i.company.status === 'Active',
      ),
    ).toBe(true)
  })

  it('filters full directory with empty query, sorts, and paginates accurately', () => {
    const directory = companies.map((company) => ({
      company,
      searchMatch: null,
    }))
    const maharashtraActive = filterCompanies(directory, {
      state: 'Maharashtra',
      status: 'Active',
    })
    const expectedCount = companies.filter(
      (c) => c.state === 'Maharashtra' && c.status === 'Active',
    ).length
    expect(maharashtraActive).toHaveLength(expectedCount)

    const sortedByCapital = sortCompanies(maharashtraActive, 'capital-desc')
    for (let i = 1; i < sortedByCapital.length; i += 1) {
      expect(sortedByCapital[i - 1].company.paid_up_capital_inr).toBeGreaterThanOrEqual(
        sortedByCapital[i].company.paid_up_capital_inr,
      )
    }

    const page1 = paginateCompanies(sortedByCapital, 1, 10)
    expect(page1.items.length).toBeLessThanOrEqual(10)
    expect(page1.totalItems).toBe(expectedCount)
  })
})
