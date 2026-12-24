import { describe, expect, it, vi } from 'vitest'
import {
  DatasetLoadError,
  getCompaniesCsvUrl,
  isValidIsoDate,
  loadCompanies,
  parseCompaniesCsvText,
  REQUIRED_CSV_HEADERS,
  validateCompanyRow,
  validateDataset,
  type RawCompanyRow,
} from '../index'

const VALID_HEADERS = [...REQUIRED_CSV_HEADERS]

function makeRow(overrides: RawCompanyRow = {}): RawCompanyRow {
  return {
    company_number: 'U12345MH2020PTC123456',
    name: 'Acme Technologies Private Limited',
    old_name: '',
    state: 'Maharashtra',
    incorporated: '2020-05-15',
    status: 'Active',
    paid_up_capital_inr: '2500000',
    ...overrides,
  }
}

describe('validateCompanyRow & normalizeCompany', () => {
  it('1. accepts a valid company record and converts capital to a number', () => {
    const result = validateCompanyRow(makeRow(), 1)

    expect(result.isValid).toBe(true)
    expect(result.issues).toHaveLength(0)
    expect(result.company).toEqual({
      company_number: 'U12345MH2020PTC123456',
      name: 'Acme Technologies Private Limited',
      old_name: '',
      state: 'Maharashtra',
      incorporated: '2020-05-15',
      status: 'Active',
      paid_up_capital_inr: 2500000,
    })
  })

  it('2. rejects an empty required company name', () => {
    const result = validateCompanyRow(makeRow({ name: '' }), 1)

    expect(result.isValid).toBe(false)
    expect(result.company).toBeNull()
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 1,
          field: 'name',
          code: 'MISSING_REQUIRED_FIELD',
        }),
      ]),
    )
  })

  it('3. rejects an empty company number', () => {
    const result = validateCompanyRow(makeRow({ company_number: '   ' }), 2)

    expect(result.isValid).toBe(false)
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 2,
          field: 'company_number',
          code: 'MISSING_REQUIRED_FIELD',
        }),
      ]),
    )
  })

  it('4. rejects an invalid company number length', () => {
    const result = validateCompanyRow(
      makeRow({ company_number: 'U12345SHORT' }),
      3,
    )

    expect(result.isValid).toBe(false)
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 3,
          field: 'company_number',
          code: 'INVALID_COMPANY_NUMBER_LENGTH',
        }),
      ]),
    )
  })

  it('7. accepts an empty previous company name and preserves it as empty string', () => {
    const result = validateCompanyRow(makeRow({ old_name: '' }), 1)

    expect(result.isValid).toBe(true)
    expect(result.company?.old_name).toBe('')
  })

  it('10. accepts valid ISO incorporation dates including leap day', () => {
    expect(isValidIsoDate('1985-01-05')).toBe(true)
    expect(isValidIsoDate('2024-02-29')).toBe(true)
    expect(isValidIsoDate('2024-12-17')).toBe(true)

    const result = validateCompanyRow(
      makeRow({ incorporated: '2024-02-29' }),
      1,
    )
    expect(result.isValid).toBe(true)
    expect(result.company?.incorporated).toBe('2024-02-29')
  })

  it('11. rejects malformed and impossible calendar dates', () => {
    expect(isValidIsoDate('15-05-2020')).toBe(false)
    expect(isValidIsoDate('2020/05/15')).toBe(false)
    expect(isValidIsoDate('2023-02-29')).toBe(false)
    expect(isValidIsoDate('2024-13-01')).toBe(false)
    expect(isValidIsoDate('2024-04-31')).toBe(false)

    const result = validateCompanyRow(
      makeRow({ incorporated: '2023-02-29' }),
      4,
    )
    expect(result.isValid).toBe(false)
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 4,
          field: 'incorporated',
          code: 'INVALID_DATE',
        }),
      ]),
    )
  })

  it('12. accepts valid numeric paid-up capital values', () => {
    const integerResult = validateCompanyRow(
      makeRow({ paid_up_capital_inr: '49900000' }),
      1,
    )
    const decimalResult = validateCompanyRow(
      makeRow({ paid_up_capital_inr: '200000.50' }),
      2,
    )

    expect(integerResult.isValid).toBe(true)
    expect(integerResult.company?.paid_up_capital_inr).toBe(49900000)
    expect(decimalResult.isValid).toBe(true)
    expect(decimalResult.company?.paid_up_capital_inr).toBe(200000.5)
  })

  it('13. rejects invalid non-numeric paid-up capital without fabricating zero', () => {
    for (const badValue of ['abc', '₹500000', '1,000', 'NaN', 'Infinity', '5e5']) {
      const result = validateCompanyRow(
        makeRow({ paid_up_capital_inr: badValue }),
        5,
      )
      expect(result.isValid).toBe(false)
      expect(result.company).toBeNull()
      expect(result.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            rowNumber: 5,
            field: 'paid_up_capital_inr',
            code: 'INVALID_CAPITAL',
          }),
        ]),
      )
    }
  })

  it('14. rejects negative paid-up capital', () => {
    const result = validateCompanyRow(
      makeRow({ paid_up_capital_inr: '-500000' }),
      6,
    )

    expect(result.isValid).toBe(false)
    expect(result.company).toBeNull()
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 6,
          field: 'paid_up_capital_inr',
          code: 'INVALID_CAPITAL',
          message: expect.stringContaining('negative'),
        }),
      ]),
    )
  })

  it('15. reports unexpected status values without silently converting them', () => {
    const result = validateCompanyRow(makeRow({ status: 'Dormant' }), 7)

    expect(result.isValid).toBe(false)
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 7,
          field: 'status',
          code: 'UNEXPECTED_STATUS',
          value: 'Dormant',
        }),
      ]),
    )
  })

  it('16. trims leading and trailing whitespace while preserving internal casing and punctuation', () => {
    const result = validateCompanyRow(
      makeRow({
        company_number: '  U12345MH2020PTC123456  ',
        name: '  Surya & Sons (India) Pvt. Ltd.  ',
        old_name: '  Surya Traders & Co.  ',
        state: '  Maharashtra  ',
        incorporated: '  2020-05-15  ',
        status: '  Active  ',
        paid_up_capital_inr: '  1250000  ',
      }),
      1,
    )

    expect(result.isValid).toBe(true)
    expect(result.company).toEqual({
      company_number: 'U12345MH2020PTC123456',
      name: 'Surya & Sons (India) Pvt. Ltd.',
      old_name: 'Surya Traders & Co.',
      state: 'Maharashtra',
      incorporated: '2020-05-15',
      status: 'Active',
      paid_up_capital_inr: 1250000,
    })
  })
})

describe('validateDataset', () => {
  it('5. reports duplicate company numbers and excludes duplicate records', () => {
    const result = validateDataset(
      [
        makeRow({ company_number: 'U12345MH2020PTC000001' }),
        makeRow({
          company_number: 'U12345MH2020PTC000001',
          name: 'Different Name Pvt Ltd',
        }),
      ],
      VALID_HEADERS,
    )

    expect(result.isFullyValid).toBe(false)
    expect(result.companies).toHaveLength(1)
    expect(result.validationReport.totalRows).toBe(2)
    expect(result.validationReport.validRows).toBe(1)
    expect(result.validationReport.invalidRows).toBe(1)
    expect(result.validationReport.duplicateCompanyNumbers).toEqual([
      'U12345MH2020PTC000001',
    ])
    expect(result.validationReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowNumber: 2,
          code: 'DUPLICATE_COMPANY_NUMBER',
        }),
      ]),
    )
  })

  it('6. accepts duplicate registered company names with unique company numbers', () => {
    const result = validateDataset(
      [
        makeRow({
          company_number: 'U12345MH2020PTC000001',
          name: 'Bharat Ventures Pvt Ltd',
        }),
        makeRow({
          company_number: 'U12345DL2021PTC000002',
          name: 'Bharat Ventures Pvt Ltd',
          state: 'Delhi',
        }),
      ],
      VALID_HEADERS,
    )

    expect(result.isFullyValid).toBe(true)
    expect(result.companies).toHaveLength(2)
    expect(result.validationReport.duplicateCompanyNumbers).toHaveLength(0)
  })

  it('8. accepts duplicate previous company names across distinct companies', () => {
    const result = validateDataset(
      [
        makeRow({
          company_number: 'U12345MH2020PTC000001',
          name: 'Alpha Corp',
          old_name: 'Legacy Holdings',
        }),
        makeRow({
          company_number: 'U12345KA2021PTC000002',
          name: 'Beta Corp',
          old_name: 'Legacy Holdings',
          state: 'Karnataka',
        }),
      ],
      VALID_HEADERS,
    )

    expect(result.isFullyValid).toBe(true)
    expect(result.companies).toHaveLength(2)
  })

  it("9. accepts a registered name matching another company's previous name", () => {
    const result = validateDataset(
      [
        makeRow({
          company_number: 'U12345MH2020PTC000001',
          name: 'Nova Enterprises',
          old_name: 'Orion Systems',
        }),
        makeRow({
          company_number: 'U12345TN2021PTC000002',
          name: 'Orion Systems',
          old_name: '',
          state: 'Tamil Nadu',
        }),
      ],
      VALID_HEADERS,
    )

    expect(result.isFullyValid).toBe(true)
    expect(result.companies).toHaveLength(2)
  })

  it('17. rejects dataset when required CSV headers are missing', () => {
    const incompleteHeaders = REQUIRED_CSV_HEADERS.filter(
      (h) => h !== 'paid_up_capital_inr',
    )
    const result = validateDataset([makeRow()], incompleteHeaders)

    expect(result.isFullyValid).toBe(false)
    expect(result.companies).toHaveLength(0)
    expect(result.validationReport.missingHeaders).toEqual([
      'paid_up_capital_inr',
    ])

    const csvText = `${incompleteHeaders.join(',')}\nU12345MH2020PTC000001,Acme,,Maharashtra,2020-05-15,Active`
    expect(() => parseCompaniesCsvText(csvText)).toThrow(DatasetLoadError)
    try {
      parseCompaniesCsvText(csvText)
    } catch (error) {
      expect(error).toBeInstanceOf(DatasetLoadError)
      expect((error as DatasetLoadError).code).toBe('MISSING_HEADERS')
    }
  })

  it('18. records CSV parsing errors from malformed CSV input', () => {
    const malformedCsv = [
      REQUIRED_CSV_HEADERS.join(','),
      'U12345MH2020PTC000001,Acme,,Maharashtra,2020-05-15,Active,500000,EXTRA_FIELD',
    ].join('\n')

    const result = parseCompaniesCsvText(malformedCsv)

    expect(result.isFullyValid).toBe(false)
    expect(result.validationReport.parseErrorCount).toBeGreaterThan(0)
    expect(result.validationReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'CSV_PARSE_ERROR',
          rowNumber: 1,
        }),
      ]),
    )
  })
})

describe('companyDataService', () => {
  it('constructs deployment-safe CSV URLs from BASE_URL', () => {
    expect(getCompaniesCsvUrl('/')).toBe('/companies.csv')
    expect(getCompaniesCsvUrl('/filesure/')).toBe('/filesure/companies.csv')
    expect(getCompaniesCsvUrl('/filesure')).toBe('/filesure/companies.csv')
  })

  it('rejects empty CSV files with a clear DatasetLoadError', () => {
    expect(() => parseCompaniesCsvText('   \n  ')).toThrow(DatasetLoadError)
    try {
      parseCompaniesCsvText('')
    } catch (error) {
      expect((error as DatasetLoadError).code).toBe('EMPTY_CSV')
    }
  })

  it('throws a user-friendly HTTP_ERROR on 404 responses', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('Not Found', { status: 404 }),
    )

    await expect(loadCompanies({ fetchFn: fetchMock })).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 404,
      userMessage: 'Unable to load the company dataset. Please try again.',
    })
  })

  it('throws a user-friendly NETWORK_ERROR on network failures', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(loadCompanies({ fetchFn: fetchMock })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      userMessage: 'Unable to load the company dataset. Please try again.',
    })
  })
})
