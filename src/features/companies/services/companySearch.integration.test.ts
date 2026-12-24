import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCompaniesCsvText } from './companyDataService'
import { createCompanySearchEngine } from './companySearchService'

const csvPath = resolve(process.cwd(), 'public', 'companies.csv')
const csvText = readFileSync(csvPath, 'utf-8')
const { companies } = parseCompaniesCsvText(csvText)
const engine = createCompanySearchEngine(companies)

describe('companySearchService real dataset integration', () => {
  it('finds a known exact company number as the sole top match', () => {
    const results = engine.search('U16488TG1997PTC100685')

    expect(results).toHaveLength(1)
    expect(results[0].matchType).toBe('exact-company-number')
    expect(results[0].company.name).toBe('Manthan Logistics Private Limited')
    expect(results[0].company.old_name).toBe(
      'Harbourly Electricals Private Limited',
    )
  })

  it('returns all 5 distinct companies sharing "Manthan Logistics Private Limited"', () => {
    const results = engine.search('Manthan Logistics Private Limited')
    const exactCurrent = results.filter(
      (r) => r.matchType === 'exact-current-name',
    )

    expect(exactCurrent).toHaveLength(5)
    expect(exactCurrent.map((r) => r.company.company_number)).toEqual([
      'U10578RJ2006PTC147813',
      'U16488TG1997PTC100685',
      'U36240MH2012PTC125756',
      'U41667KA1994PTC104110',
      'U98736TG2000PTC157129',
    ])
  })

  it('finds companies by known previous company name including overlaps and duplicates', () => {
    const harbourlyResults = engine.search(
      'Harbourly Electricals Private Limited',
    )
    const oldMatch = harbourlyResults.find(
      (r) => r.company.company_number === 'U16488TG1997PTC100685',
    )
    expect(oldMatch).toBeDefined()
    expect(oldMatch?.matchType).toBe('exact-previous-name')
    expect(oldMatch?.matchedField).toBe('old_name')

    // Ensure current-name owners with the exact same name rank ahead
    const exactCurrentIndex = harbourlyResults.findIndex(
      (r) => r.matchType === 'exact-current-name',
    )
    const exactPreviousIndex = harbourlyResults.findIndex(
      (r) => r.matchType === 'exact-previous-name',
    )
    if (exactCurrentIndex !== -1) {
      expect(exactCurrentIndex).toBeLessThan(exactPreviousIndex)
    }

    // Known duplicate old_name shared by 2 distinct companies
    const lotusfieldResults = engine.search('Lotusfield Healthcare Pvt Ltd')
    const lotusfieldOldMatches = lotusfieldResults.filter(
      (r) => r.matchType === 'exact-previous-name',
    )
    expect(lotusfieldOldMatches.map((r) => r.company.company_number)).toEqual([
      'U60065GJ2012PTC149868',
      'U95186RJ1992PTC115207',
    ])
  })

  it('returns relevant partial registered-name matches without duplicates', () => {
    const results = engine.search('Manthan')
    const numbers = results.map((r) => r.company.company_number)
    const uniqueNumbers = new Set(numbers)

    expect(results.length).toBeGreaterThanOrEqual(5)
    expect(uniqueNumbers.size).toBe(numbers.length)
    expect(results[0].matchType).toBe('current-name-prefix')
  })

  it('recovers genuine registered names from controlled spelling mistakes', () => {
    const typoCases: Array<{ query: string; expectedName: string }> = [
      {
        query: 'Manthan Logistcs',
        expectedName: 'Manthan Logistics Private Limited',
      },
      {
        query: 'Kaveriya Tradng',
        expectedName: 'Kaveriya Trading Private Limited',
      },
      {
        query: 'Chandika Textils',
        expectedName: 'Chandika Textiles Private Limited',
      },
    ]

    for (const { query, expectedName } of typoCases) {
      const results = engine.search(query)
      expect(results.length).toBeGreaterThan(0)
      const topFiveNames = results.slice(0, 5).map((r) => r.company.name)
      expect(topFiveNames).toContain(expectedName)
    }
  })

  it('recovers genuine previous names from controlled spelling mistakes', () => {
    const results = engine.search('Lotusfeild Healthcre')
    const matchedNumbers = results.map((r) => r.company.company_number)

    expect(matchedNumbers).toContain('U95186RJ1992PTC115207')
    expect(matchedNumbers).toContain('U60065GJ2012PTC149868')

    const harbourlyResults = engine.search('Harbourly Electrcals')
    expect(
      harbourlyResults.some(
        (r) => r.company.company_number === 'U16488TG1997PTC100685',
      ),
    ).toBe(true)
  })

  it('handles surrounding whitespace, empty queries, and unmatched queries cleanly', () => {
    const spaced = engine.search('   Manthan   Logistics   Private   Limited   ')
    expect(
      spaced.filter((r) => r.matchType === 'exact-current-name'),
    ).toHaveLength(5)

    expect(engine.search('')).toEqual([])
    expect(engine.search('    ')).toEqual([])
    expect(engine.search('zzzzqqqqxxxx')).toEqual([])
    // Off-by-one incorrect company number must never fuzzy-match
    expect(engine.search('U16488TG1997PTC100686')).toEqual([])
  })

  it('never duplicates the same company_number in any result list', () => {
    const results = engine.search('Private Limited')
    const numbers = results.map((r) => r.company.company_number)
    expect(new Set(numbers).size).toBe(numbers.length)
  })

  it('distinguishes Fuse.js raw Bitap threshold (0.35) from post-norm maxFuzzyScore (0.4)', () => {
    const unfilteredEngine = createCompanySearchEngine(companies, {
      maxFuzzyScore: 1,
    })

    // "Kaveriya Traidng": raw Bitap 2/16 = 0.125 (<= 0.35),
    // field-norm-adjusted score 0.125 ** (1/sqrt(4)) = 0.353553... (<= 0.4)
    const traidngDefault = engine.search('Kaveriya Traidng')
    const traidngHit = traidngDefault.find(
      (r) => r.company.name === 'Kaveriya Trading Private Limited',
    )
    expect(traidngHit).toBeDefined()
    expect(traidngHit?.score).toBeGreaterThan(0.35)
    expect(traidngHit?.score).toBeLessThanOrEqual(0.4)
    expect(traidngHit?.score).toBeCloseTo(0.353553, 5)

    // "Kaveriya Tardng": Fuse.js returns it (raw Bitap 3/15 = 0.2 <= 0.35),
    // but adjusted score 0.2 ** 0.5 = 0.447214... is rejected by maxFuzzyScore (0.4)
    const tardngUnfiltered = unfilteredEngine.search('Kaveriya Tardng')
    const tardngRawHit = tardngUnfiltered.find(
      (r) => r.company.name === 'Kaveriya Trading Private Limited',
    )
    expect(tardngRawHit).toBeDefined()
    expect(tardngRawHit?.score).toBeCloseTo(0.447214, 5)
    expect(
      engine
        .search('Kaveriya Tardng')
        .some((r) => r.company.name === 'Kaveriya Trading Private Limited'),
    ).toBe(false)

    // "Mnahtan Logistcis": Fuse.js returns it (raw Bitap 5/17 = 0.294118 <= 0.35),
    // but adjusted score 0.493556... is rejected by maxFuzzyScore (0.4)
    const mnahtanUnfiltered = unfilteredEngine.search('Mnahtan Logistcis')
    const mnahtanRawHit = mnahtanUnfiltered.find(
      (r) => r.company.name === 'Manthan Logistics Limited',
    )
    expect(mnahtanRawHit).toBeDefined()
    expect(mnahtanRawHit?.score).toBeCloseTo(0.493556, 5)
    expect(
      engine
        .search('Mnahtan Logistcis')
        .some((r) => r.company.name === 'Manthan Logistics Limited'),
    ).toBe(false)
  })
})
