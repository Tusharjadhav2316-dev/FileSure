import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import {
  buildCompaniesCsv,
  escapeCsvCell,
  EXPORT_CSV_HEADERS,
  formatExportFilename,
  sanitizeCsvText,
  UTF8_BOM,
  type Company,
} from '../index'

const SAMPLE_COMPANY: Company = {
  company_number: 'U16488TG1997PTC100685',
  name: 'Manthan Logistics Private Limited',
  old_name: 'Harbourly Electricals Private Limited',
  state: 'Telangana',
  incorporated: '1997-10-23',
  status: 'Active',
  paid_up_capital_inr: 42900000,
}

describe('csvExport utilities', () => {
  it('1. outputs exact required CSV headers', () => {
    const csv = buildCompaniesCsv([SAMPLE_COMPANY])
    const withoutBom = csv.slice(UTF8_BOM.length)
    const headerLine = withoutBom.split('\r\n')[0]
    expect(headerLine).toBe(EXPORT_CSV_HEADERS.join(','))
    expect(EXPORT_CSV_HEADERS).toEqual([
      'Company Number',
      'Registered Company Name',
      'Previous Company Name',
      'State',
      'Incorporation Date',
      'Company Status',
      'Paid-up Capital (INR)',
    ])
  })

  it('2. maps every company field to the correct column', () => {
    const csv = buildCompaniesCsv([SAMPLE_COMPANY]).slice(UTF8_BOM.length)
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true })

    expect(parsed.errors).toHaveLength(0)
    expect(parsed.data).toEqual([
      {
        'Company Number': 'U16488TG1997PTC100685',
        'Registered Company Name': 'Manthan Logistics Private Limited',
        'Previous Company Name': 'Harbourly Electricals Private Limited',
        State: 'Telangana',
        'Incorporation Date': '1997-10-23',
        'Company Status': 'Active',
        'Paid-up Capital (INR)': '42900000',
      },
    ])
  })

  it('3. preserves empty previous company names as empty string', () => {
    const csv = buildCompaniesCsv([{ ...SAMPLE_COMPANY, old_name: '' }]).slice(
      UTF8_BOM.length,
    )
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true })
    expect(parsed.data[0]['Previous Company Name']).toBe('')
  })

  it('4–6. escapes commas, double quotes, and newlines per RFC 4180', () => {
    const tricky: Company = {
      ...SAMPLE_COMPANY,
      name: 'Alpha, "Beta" & Gamma Pvt. Ltd.',
      old_name: 'Line One\nLine Two',
    }
    const csv = buildCompaniesCsv([tricky]).slice(UTF8_BOM.length)
    expect(csv).toContain('"Alpha, ""Beta"" & Gamma Pvt. Ltd."')
    expect(csv).toContain('"Line One\nLine Two"')

    const parsed = Papa.parse<Record<string, string>>(csv, { header: true })
    expect(parsed.data[0]['Registered Company Name']).toBe(
      'Alpha, "Beta" & Gamma Pvt. Ltd.',
    )
    expect(parsed.data[0]['Previous Company Name']).toBe('Line One\nLine Two')
  })

  it('7. preserves Unicode characters accurately', () => {
    const unicodeCompany: Company = {
      ...SAMPLE_COMPANY,
      name: 'Sūrya Innovations भारत Private Limited',
    }
    const csv = buildCompaniesCsv([unicodeCompany]).slice(UTF8_BOM.length)
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true })
    expect(parsed.data[0]['Registered Company Name']).toBe(
      'Sūrya Innovations भारत Private Limited',
    )
  })

  it('8–9. preserves exact numeric paid-up capital and 21-char company numbers', () => {
    const csv = buildCompaniesCsv([
      { ...SAMPLE_COMPANY, paid_up_capital_inr: 200000.75 },
    ]).slice(UTF8_BOM.length)
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true })
    expect(parsed.data[0]['Paid-up Capital (INR)']).toBe('200000.75')
    expect(parsed.data[0]['Company Number']).toBe('U16488TG1997PTC100685')
  })

  it('10. protects text cells against spreadsheet formula injection without corrupting numbers', () => {
    expect(sanitizeCsvText('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)")
    expect(sanitizeCsvText('+cmd|calc')).toBe("'+cmd|calc")
    expect(sanitizeCsvText('-123')).toBe("'-123")
    expect(sanitizeCsvText('@import')).toBe("'@import")
    expect(sanitizeCsvText('\tleading-tab')).toBe("'\tleading-tab")
    expect(sanitizeCsvText('Normal Company')).toBe('Normal Company')
    // Numbers are never prefixed with a single quote
    expect(escapeCsvCell(42900000)).toBe('42900000')
    expect(escapeCsvCell(-5)).toBe('-5')
  })

  it('11. prepends a UTF-8 BOM for Microsoft Excel compatibility', () => {
    const csv = buildCompaniesCsv([SAMPLE_COMPANY])
    expect(csv.startsWith('\uFEFF')).toBe(true)
  })

  it('12. returns a valid header-only CSV for empty input', () => {
    const csv = buildCompaniesCsv([])
    expect(csv).toBe(`${UTF8_BOM}${EXPORT_CSV_HEADERS.join(',')}`)
  })

  it('formats descriptive export filenames with the provided date', () => {
    const date = new Date(2026, 11, 24)
    expect(formatExportFilename('all', date)).toBe(
      'filesure-all-companies-2026-12-24.csv',
    )
    expect(formatExportFilename('results', date)).toBe(
      'filesure-search-results-2026-12-24.csv',
    )
  })
})
