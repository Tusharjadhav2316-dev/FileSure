import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import { parseCompaniesCsvText } from './companyDataService'
import { createCompanySearchEngine } from './companySearchService'
import { generateCompaniesCsv, exportCurrentResults } from './companyExportService'
import { UTF8_BOM } from '../utils/csvExport'
import { filterCompanies } from '../utils/filterCompanies'
import { paginateCompanies } from '../utils/paginateCompanies'
import { sortCompanies } from '../utils/sortCompanies'

const csvPath = resolve(process.cwd(), 'public', 'companies.csv')
const csvText = readFileSync(csvPath, 'utf-8')
const { companies } = parseCompaniesCsvText(csvText)
const engine = createCompanySearchEngine(companies)

function parseExported(csvContent: string) {
  expect(csvContent.startsWith(UTF8_BOM)).toBe(true)
  return Papa.parse<Record<string, string>>(csvContent.slice(UTF8_BOM.length), {
    header: true,
    skipEmptyLines: 'greedy',
  })
}

describe('CSV export integration against public/companies.csv', () => {
  it('1–3. exports all 600 unique companies with exact original field values', () => {
    const { csvContent, recordCount, filename } = generateCompaniesCsv(
      companies,
      'all',
      new Date(2026, 11, 24),
    )
    expect(filename).toBe('filesure-all-companies-2026-12-24.csv')
    expect(recordCount).toBe(600)

    const parsed = parseExported(csvContent)
    expect(parsed.errors).toHaveLength(0)
    expect(parsed.data).toHaveLength(600)

    const exportedNumbers = new Set(parsed.data.map((r) => r['Company Number']))
    expect(exportedNumbers.size).toBe(600)

    const first = companies[0]
    expect(parsed.data[0]).toEqual({
      'Company Number': first.company_number,
      'Registered Company Name': first.name,
      'Previous Company Name': first.old_name,
      State: first.state,
      'Incorporation Date': first.incorporated,
      'Company Status': first.status,
      'Paid-up Capital (INR)': String(first.paid_up_capital_inr),
    })
  })

  it('4–5 & 8–9. exports active search + filters retaining duplicate names and previous names', () => {
    const matches = engine
      .search('Manthan Logistics Private Limited')
      .map((searchMatch) => ({ company: searchMatch.company, searchMatch }))

    const exactFive = matches.filter(
      (item) => item.searchMatch.matchType === 'exact-current-name',
    )
    const { csvContent } = generateCompaniesCsv(
      exactFive.map((i) => i.company),
      'results',
    )
    const parsedAllFive = parseExported(csvContent)
    expect(parsedAllFive.data).toHaveLength(5)
    expect(
      parsedAllFive.data.every(
        (row) =>
          row['Registered Company Name'] === 'Manthan Logistics Private Limited',
      ),
    ).toBe(true)

    const withPrevName = parsedAllFive.data.find(
      (row) => row['Company Number'] === 'U16488TG1997PTC100685',
    )
    expect(withPrevName?.['Previous Company Name']).toBe(
      'Harbourly Electricals Private Limited',
    )

    const filtered = filterCompanies(exactFive, {
      state: 'Telangana',
      status: 'Active',
    })
    const parsedFiltered = parseExported(
      generateCompaniesCsv(
        filtered.map((i) => i.company),
        'results',
      ).csvContent,
    )
    expect(parsedFiltered.data).toHaveLength(filtered.length)
    expect(
      parsedFiltered.data.every(
        (row) => row.State === 'Telangana' && row['Company Status'] === 'Active',
      ),
    ).toBe(true)
  })

  it('6–7. exports all matching rows across multiple pages while preserving sort order', () => {
    const directory = companies.map((company) => ({
      company,
      searchMatch: null,
    }))
    const maharashtra = filterCompanies(directory, {
      state: 'Maharashtra',
      status: '',
    })
    const sorted = sortCompanies(maharashtra, 'capital-desc')

    // User is viewing page 2 (only 10 items on screen), yet export contains all Maharashtra rows.
    const page2 = paginateCompanies(sorted, 2, 10)
    expect(page2.items).toHaveLength(10)
    expect(sorted.length).toBeGreaterThan(10)

    const { csvContent } = generateCompaniesCsv(
      sorted.map((i) => i.company),
      'results',
    )
    const parsed = parseExported(csvContent)
    expect(parsed.data).toHaveLength(sorted.length)

    const capitals = parsed.data.map((r) => Number(r['Paid-up Capital (INR)']))
    for (let i = 1; i < capitals.length; i += 1) {
      expect(capitals[i - 1]).toBeGreaterThanOrEqual(capitals[i])
    }
  })

  it('10. refuses to trigger current-results export when result list is empty', () => {
    expect(() => exportCurrentResults([])).toThrow()
  })
})
