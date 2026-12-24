import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCompaniesCsvText } from './companyDataService'

describe('public/companies.csv integration', () => {
  it('parses and validates the supplied 600-record dataset against audited benchmarks', () => {
    const csvPath = resolve(process.cwd(), 'public', 'companies.csv')
    const csvText = readFileSync(csvPath, 'utf-8')

    const result = parseCompaniesCsvText(csvText)
    const { companies, validationReport, isFullyValid } = result

    expect(isFullyValid).toBe(true)
    expect(validationReport.totalRows).toBe(600)
    expect(validationReport.validRows).toBe(600)
    expect(validationReport.invalidRows).toBe(0)
    expect(validationReport.duplicateCompanyNumbers).toHaveLength(0)
    expect(validationReport.invalidDates).toBe(0)
    expect(validationReport.invalidCapitalValues).toBe(0)
    expect(validationReport.missingRequiredFields).toBe(0)
    expect(validationReport.unexpectedStatuses).toHaveLength(0)
    expect(validationReport.missingHeaders).toHaveLength(0)
    expect(validationReport.parseErrorCount).toBe(0)

    const uniqueCompanyNumbers = new Set(companies.map((c) => c.company_number))
    expect(uniqueCompanyNumbers.size).toBe(600)

    for (const company of companies) {
      expect(company.company_number).toHaveLength(21)
    }

    const populatedOldNames = companies.filter(
      (c) => c.old_name.length > 0,
    ).length
    const emptyOldNames = companies.filter(
      (c) => c.old_name.length === 0,
    ).length
    expect(populatedOldNames).toBe(90)
    expect(emptyOldNames).toBe(510)

    const statusCounts = companies.reduce<Record<string, number>>(
      (acc, company) => {
        acc[company.status] = (acc[company.status] ?? 0) + 1
        return acc
      },
      {},
    )
    expect(statusCounts).toEqual({
      Active: 339,
      Amalgamated: 91,
      'Strike Off': 85,
      'Under Liquidation': 85,
    })

    const stateCounts = companies.reduce<Record<string, number>>(
      (acc, company) => {
        acc[company.state] = (acc[company.state] ?? 0) + 1
        return acc
      },
      {},
    )
    expect(Object.keys(stateCounts)).toHaveLength(10)
    expect(stateCounts).toEqual({
      'Uttar Pradesh': 70,
      Delhi: 70,
      Gujarat: 67,
      Rajasthan: 65,
      Karnataka: 62,
      Maharashtra: 60,
      'West Bengal': 57,
      'Tamil Nadu': 52,
      Kerala: 52,
      Telangana: 45,
    })

    const dates = companies.map((c) => c.incorporated).sort()
    expect(dates[0]).toBe('1985-01-05')
    expect(dates[dates.length - 1]).toBe('2024-12-17')

    const capitals = companies.map((c) => c.paid_up_capital_inr)
    expect(Math.min(...capitals)).toBe(200000)
    expect(Math.max(...capitals)).toBe(49900000)
  })
})
