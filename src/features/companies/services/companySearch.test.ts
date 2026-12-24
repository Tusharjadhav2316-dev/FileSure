import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createCompanySearchEngine,
  normalizeCompanyNumberForComparison,
  normalizeNameForComparison,
  normalizeSearchQuery,
  searchCompanies,
  useCompanySearch,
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
  {
    company_number: 'U41667KA1994PTC104110',
    name: 'Manthan Logistics Private Limited',
    old_name: '',
    state: 'Karnataka',
    incorporated: '1994-05-12',
    status: 'Active',
    paid_up_capital_inr: 15000000,
  },
  {
    company_number: 'U95186RJ1992PTC115207',
    name: 'Apex Diagnostics Private Limited',
    old_name: 'Lotusfield Healthcare Pvt Ltd',
    state: 'Rajasthan',
    incorporated: '1992-03-10',
    status: 'Active',
    paid_up_capital_inr: 8000000,
  },
  {
    company_number: 'U60065GJ2012PTC149868',
    name: 'Zenith Wellness Private Limited',
    old_name: 'Lotusfield Healthcare Pvt Ltd',
    state: 'Gujarat',
    incorporated: '2012-08-19',
    status: 'Amalgamated',
    paid_up_capital_inr: 12000000,
  },
  {
    company_number: 'U75355DL2019PLC103562',
    name: 'Girnar Infra (India) Limited',
    old_name: '',
    state: 'Delhi',
    incorporated: '2019-01-20',
    status: 'Active',
    paid_up_capital_inr: 25000000,
  },
  {
    company_number: 'U63241UP2023PTC100000',
    name: 'Chandika Textiles Private Limited',
    old_name: '',
    state: 'Uttar Pradesh',
    incorporated: '2023-07-22',
    status: 'Strike Off',
    paid_up_capital_inr: 14200000,
  },
  {
    company_number: 'U34950MH2019PTC101370',
    name: 'Kaveriya Trading Private Limited',
    old_name: '',
    state: 'Maharashtra',
    incorporated: '2019-04-02',
    status: 'Active',
    paid_up_capital_inr: 9500000,
  },
  {
    company_number: 'U50001MH2020PTC999999',
    name: 'Harbourly Electricals Private Limited',
    old_name: '',
    state: 'Maharashtra',
    incorporated: '2020-02-14',
    status: 'Active',
    paid_up_capital_inr: 5000000,
  },
  {
    company_number: 'U88888KA2018PTC888888',
    name: 'Manthan Cloud Solutions Private Limited',
    old_name: 'Manthan Softwares Private Limited',
    state: 'Karnataka',
    incorporated: '2018-09-01',
    status: 'Active',
    paid_up_capital_inr: 6000000,
  },
]

describe('normalizeSearchQuery', () => {
  it('1. trims leading and trailing spaces while preserving original query', () => {
    const result = normalizeSearchQuery('  Manthan Logistics  ')
    expect(result.original).toBe('  Manthan Logistics  ')
    expect(result.trimmed).toBe('Manthan Logistics')
    expect(result.normalizedName).toBe('manthan logistics')
    expect(result.isEmpty).toBe(false)
  })

  it('2. collapses repeated spaces', () => {
    expect(normalizeNameForComparison(' Manthan   Logistics   Private   Limited ')).toBe(
      'manthan logistics private limited',
    )
  })

  it('3. normalizes uppercase and lowercase for names and identifiers', () => {
    expect(normalizeNameForComparison('MANTHAN LOGISTICS')).toBe(
      'manthan logistics',
    )
    expect(normalizeCompanyNumberForComparison('  u16488tg1997ptc100685  ')).toBe(
      'U16488TG1997PTC100685',
    )
  })

  it('4. handles common punctuation differences without stripping meaningful words', () => {
    expect(normalizeNameForComparison('Girnar Infra (India) Limited')).toBe(
      'girnar infra india limited',
    )
    expect(normalizeNameForComparison('Girnar Infra India Limited')).toBe(
      'girnar infra india limited',
    )
    expect(normalizeNameForComparison('Surya & Sons, Pvt. Ltd.')).toBe(
      'surya sons pvt ltd',
    )
  })

  it('5. marks empty query as empty', () => {
    const result = normalizeSearchQuery('')
    expect(result.isEmpty).toBe(true)
    expect(result.meaningfulLength).toBe(0)
  })

  it('6. marks whitespace-only query as empty', () => {
    const result = normalizeSearchQuery('   \t\n  ')
    expect(result.isEmpty).toBe(true)
    expect(result.meaningfulLength).toBe(0)
  })
})

describe('company number matching', () => {
  it('7. matches an exact company number with highest priority', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'U16488TG1997PTC100685')

    expect(results).toHaveLength(1)
    expect(results[0].company.company_number).toBe('U16488TG1997PTC100685')
    expect(results[0].matchType).toBe('exact-company-number')
    expect(results[0].matchedField).toBe('company_number')
    expect(results[0].score).toBe(0)
  })

  it('8. matches a lowercase company number with surrounding spaces', () => {
    const results = searchCompanies(
      SAMPLE_COMPANIES,
      '  u16488tg1997ptc100685  ',
    )

    expect(results).toHaveLength(1)
    expect(results[0].company.company_number).toBe('U16488TG1997PTC100685')
    expect(results[0].matchType).toBe('exact-company-number')
  })

  it('9. matches partial company numbers without mutating the identifier', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'u16488tg')

    expect(results).toHaveLength(1)
    expect(results[0].matchType).toBe('partial-company-number')
    expect(results[0].matchedValue).toBe('U16488TG1997PTC100685')
  })

  it('10. does not fuzzy-match an incorrect company number', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'U16488TG1997PTC100686')
    expect(results).toHaveLength(0)
  })
})

describe('registered name matching', () => {
  it('11. matches an exact registered name', () => {
    const results = searchCompanies(
      SAMPLE_COMPANIES,
      'Girnar Infra (India) Limited',
    )

    expect(results[0].company.company_number).toBe('U75355DL2019PLC103562')
    expect(results[0].matchType).toBe('exact-current-name')
    expect(results[0].matchedField).toBe('name')
  })

  it('12. matches exact registered name case-insensitively and across punctuation', () => {
    const results = searchCompanies(
      SAMPLE_COMPANIES,
      '  girnar   infra india limited ',
    )

    expect(results[0].company.company_number).toBe('U75355DL2019PLC103562')
    expect(results[0].matchType).toBe('exact-current-name')
  })

  it('13. classifies prefix matches on registered names', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'Chandika')

    expect(results[0].company.company_number).toBe('U63241UP2023PTC100000')
    expect(results[0].matchType).toBe('current-name-prefix')
  })

  it('14. classifies substring matches on registered names', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'Textiles')

    expect(results[0].company.company_number).toBe('U63241UP2023PTC100000')
    expect(results[0].matchType).toBe('current-name-contains')
  })

  it('15. returns all distinct companies sharing the same registered name', () => {
    const results = searchCompanies(
      SAMPLE_COMPANIES,
      'Manthan Logistics Private Limited',
    )
    const exactMatches = results.filter(
      (r) => r.matchType === 'exact-current-name',
    )

    expect(exactMatches.map((r) => r.company.company_number)).toEqual([
      'U16488TG1997PTC100685',
      'U41667KA1994PTC104110',
    ])
  })
})

describe('previous name matching', () => {
  it('16–20. matches exact, partial, and duplicate previous names and preserves current records', () => {
    const exactOldResults = searchCompanies(
      SAMPLE_COMPANIES,
      'Lotusfield Healthcare Pvt Ltd',
    )
    const exactOldMatches = exactOldResults.filter(
      (r) => r.matchType === 'exact-previous-name',
    )

    expect(exactOldMatches).toHaveLength(2)
    expect(exactOldMatches.map((r) => r.company.company_number)).toEqual([
      'U60065GJ2012PTC149868',
      'U95186RJ1992PTC115207',
    ])
    expect(exactOldMatches[0].matchedField).toBe('old_name')
    expect(exactOldMatches[0].matchedValue).toBe(
      'Lotusfield Healthcare Pvt Ltd',
    )
    expect(exactOldMatches[0].company.name).toBe(
      'Zenith Wellness Private Limited',
    )

    const partialOldResults = searchCompanies(SAMPLE_COMPANIES, 'Lotusfield')
    expect(
      partialOldResults.filter((r) => r.matchType === 'previous-name-prefix'),
    ).toHaveLength(2)
  })
})

describe('fuzzy matching', () => {
  it('21–24. finds companies with minor spelling, missing, extra, and transposed characters', () => {
    // Missing character
    const missing = searchCompanies(SAMPLE_COMPANIES, 'Manthan Logistcs')
    expect(
      missing.some(
        (r) =>
          r.company.name === 'Manthan Logistics Private Limited' &&
          r.matchType === 'fuzzy-current-name',
      ),
    ).toBe(true)

    // Extra character
    const extra = searchCompanies(SAMPLE_COMPANIES, 'Manthann Logistiics')
    expect(
      extra.some((r) => r.company.name === 'Manthan Logistics Private Limited'),
    ).toBe(true)

    // Transposed characters (single adjacent transposition: di -> id)
    const transposed = searchCompanies(SAMPLE_COMPANIES, 'Kaveriya Traidng')
    expect(
      transposed.some(
        (r) => r.company.company_number === 'U34950MH2019PTC101370',
      ),
    ).toBe(true)

    const transposedLogistics = searchCompanies(
      SAMPLE_COMPANIES,
      'Manthan Logistcis',
    )
    expect(
      transposedLogistics.some(
        (r) => r.company.name === 'Manthan Logistics Private Limited',
      ),
    ).toBe(true)
  })

  it('25–26. supports fuzzy matching on both registered and previous names', () => {
    const currentFuzzy = searchCompanies(SAMPLE_COMPANIES, 'Chandika Textils')
    expect(currentFuzzy[0].company.company_number).toBe('U63241UP2023PTC100000')
    expect(currentFuzzy[0].matchType).toBe('fuzzy-current-name')
    expect(currentFuzzy[0].matchedField).toBe('name')

    const oldFuzzy = searchCompanies(SAMPLE_COMPANIES, 'Lotusfeild Healthcre')
    expect(
      oldFuzzy.filter((r) => r.matchType === 'fuzzy-previous-name'),
    ).toHaveLength(2)
  })

  it('27. skips fuzzy matching for queries shorter than minFuzzyQueryLength', () => {
    // "xz" has length 2 (< 3), so no fuzzy matches
    expect(searchCompanies(SAMPLE_COMPANIES, 'xz')).toHaveLength(0)
    // "ka" matches only exact/substring (e.g. Kaveriya, Chandika, Karnataka? No, state not searched!)
    const kaResults = searchCompanies(SAMPLE_COMPANIES, 'ka')
    expect(kaResults.every((r) => !r.matchType.startsWith('fuzzy-'))).toBe(true)
  })

  it('28. excludes weak unrelated fuzzy matches', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'Qxzjklmnpqrst')
    expect(results).toHaveLength(0)
  })
})

describe('deduplication, ranking, determinism, and immutability', () => {
  it('29. deduplicates a company matching both current and previous names, keeping the strongest match', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'Manthan')
    const cloudMatches = results.filter(
      (r) => r.company.company_number === 'U88888KA2018PTC888888',
    )

    expect(cloudMatches).toHaveLength(1)
    expect(cloudMatches[0].matchType).toBe('current-name-prefix')
  })

  it('30. keeps distinct companies with identical names separate', () => {
    const results = searchCompanies(SAMPLE_COMPANIES, 'Manthan Logistics')
    const logisticsNumbers = results
      .filter((r) => r.company.name === 'Manthan Logistics Private Limited')
      .map((r) => r.company.company_number)

    expect(logisticsNumbers).toEqual([
      'U16488TG1997PTC100685',
      'U41667KA1994PTC104110',
    ])
  })

  it('31–33. ranks exact CIN > exact current name > exact previous name > fuzzy matches', () => {
    // Overlapping name: exact current name (MH) precedes exact previous name (TG)
    const overlapResults = searchCompanies(
      SAMPLE_COMPANIES,
      'Harbourly Electricals Private Limited',
    )
    expect(overlapResults[0].company.company_number).toBe(
      'U50001MH2020PTC999999',
    )
    expect(overlapResults[0].matchType).toBe('exact-current-name')
    expect(overlapResults[1].company.company_number).toBe(
      'U16488TG1997PTC100685',
    )
    expect(overlapResults[1].matchType).toBe('exact-previous-name')

    // Exact registered name ranks ahead of fuzzy matches
    const exactVsFuzzy = searchCompanies(
      SAMPLE_COMPANIES,
      'Manthan Logistics Private Limited',
    )
    expect(exactVsFuzzy[0].matchType).toBe('exact-current-name')
    expect(exactVsFuzzy[1].matchType).toBe('exact-current-name')

    // Exact company number is unique top match
    const cinResult = searchCompanies(SAMPLE_COMPANIES, 'U16488TG1997PTC100685')
    expect(cinResult[0].matchType).toBe('exact-company-number')
  })

  it('34. produces deterministic ordering across repeated identical queries', () => {
    const engine = createCompanySearchEngine(SAMPLE_COMPANIES)
    const first = engine.search('Manthan').map((r) => r.company.company_number)
    const second = engine.search('Manthan').map((r) => r.company.company_number)
    expect(first).toEqual(second)
  })

  it('35. does not mutate source array or company objects and handles empty queries', () => {
    const snapshot = JSON.stringify(SAMPLE_COMPANIES)

    expect(searchCompanies(SAMPLE_COMPANIES, '')).toEqual([])
    expect(searchCompanies(SAMPLE_COMPANIES, '   ')).toEqual([])
    searchCompanies(SAMPLE_COMPANIES, 'Manthan Logistcs')

    expect(JSON.stringify(SAMPLE_COMPANIES)).toBe(snapshot)
  })
})

describe('useCompanySearch', () => {
  it('exposes ranked results and handles empty queries cleanly', () => {
    const { result, rerender } = renderHook(
      ({ query }) => useCompanySearch(SAMPLE_COMPANIES, query),
      { initialProps: { query: '   ' } },
    )

    expect(result.current.isQueryEmpty).toBe(true)
    expect(result.current.results).toEqual([])
    expect(result.current.resultCount).toBe(0)

    rerender({ query: 'U16488TG1997PTC100685' })
    expect(result.current.isQueryEmpty).toBe(false)
    expect(result.current.resultCount).toBe(1)
    expect(result.current.results[0].company.company_number).toBe(
      'U16488TG1997PTC100685',
    )
  })
})
