import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  REQUIRED_CSV_HEADERS,
  resetCompaniesCache,
} from './features/companies'

function buildSampleCsv(): string {
  const rows = [
    REQUIRED_CSV_HEADERS.join(','),
    'U16488TG1997PTC100685,Manthan Logistics Private Limited,Harbourly Electricals Private Limited,Telangana,1997-10-23,Active,42900000',
    'U41667KA1994PTC104110,Manthan Logistics Private Limited,,Karnataka,1994-05-12,Active,15000000',
    'U36240MH2012PTC125756,Manthan Logistics Private Limited,,Maharashtra,2012-06-15,Amalgamated,8000000',
    'U63241UP2023PTC100000,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000',
    'U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000',
    'U63583TN2003PTC100274,Kaveriya Trading India Private Limited,,Tamil Nadu,2003-11-25,Under Liquidation,10200000',
    'U75355DL2019PLC103562,Girnar Infra (India) Limited,,Delhi,2019-01-20,Active,25000000',
    'U94768MH1999PTC106713,Orchidale Trading (India) Private Limited,,Maharashtra,1999-09-09,Active,6500000',
    'U53599GJ2003PTC105617,Devgiri Chemicals Private Limited,,Gujarat,2003-04-04,Active,9000000',
    'U73577KL2009PTC120961,Tarangini Chemicals (India) Private Limited,,Kerala,2009-12-01,Active,11000000',
    'U91543WB1991PTC100411,Quillon Agro India Private Limited,Everline Foods Pvt Ltd,West Bengal,1991-07-14,Active,7200000',
    'U50001MH2020PTC999999,Harbourly Electricals Private Limited,,Maharashtra,2020-02-14,Active,5000000',
  ]
  return rows.join('\n')
}

function hasDirectoryCount(count: number) {
  const pattern = new RegExp(`${count} companies in the directory`, 'i')
  return (_content: string, element: Element | null) =>
    element?.tagName === 'P' && pattern.test(element.textContent ?? '')
}

function hasPageIndicator(current: number, total: number) {
  const pattern = new RegExp(`Page\\s+${current}\\s+of\\s+${total}`, 'i')
  return (_content: string, element: Element | null) =>
    element?.tagName === 'SPAN' && pattern.test(element.textContent ?? '')
}

describe('FileSure Phase 4 App', () => {
  beforeEach(() => {
    resetCompaniesCache()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    resetCompaniesCache()
  })

  it('renders landing sections, navigation, mobile menu, and real company directory', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(buildSampleCsv(), { status: 200 }),
    )

    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: /Find the Right Company\. Even If You Don't Know Its Exact Name\./i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Explore Company Records' }),
    ).toBeInTheDocument()

    // Mobile menu toggles cleanly via React state
    const mobileToggle = screen.getByRole('button', {
      name: /toggle navigation menu/i,
    })
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(mobileToggle)
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'true')
    await user.click(mobileToggle)
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false')

    // Directory loads with default page size 10 (10 of 12 shown)
    await waitFor(() => {
      expect(screen.getByText(hasDirectoryCount(12))).toBeInTheDocument()
    })
    expect(screen.getByText(hasPageIndicator(1, 2))).toBeInTheDocument()

    // Advance to page 2
    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(screen.getByText(hasPageIndicator(2, 2))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled()

    // Empty query should NOT show match badges
    expect(screen.queryByText('Exact Match')).not.toBeInTheDocument()
    expect(screen.queryByText('Previous Name Match')).not.toBeInTheDocument()
  })

  it('supports hero example chips, duplicate company names, previous names, and filters', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(buildSampleCsv(), { status: 200 }),
    )

    render(<App />)
    await waitFor(() => {
      expect(screen.getByText(hasDirectoryCount(12))).toBeInTheDocument()
    })

    // Click example chip "Manthan Logistics" inside hero section
    const heroButtons = screen.getAllByRole('button', {
      name: 'Manthan Logistics',
    })
    await user.click(heroButtons[0])

    const searchSection = screen
      .getByRole('heading', { name: 'Explore Company Records' })
      .closest('section')!
    const scoped = within(searchSection)

    // All 3 distinct Manthan Logistics records remain separate
    expect(scoped.getAllByText('Manthan Logistics Private Limited')).toHaveLength(3)
    expect(scoped.getAllByText('Partial Match').length).toBeGreaterThanOrEqual(3)

    // Combine with state filter -> only Karnataka record remains
    await user.selectOptions(scoped.getByLabelText('State'), 'Karnataka')
    expect(scoped.getAllByText('Manthan Logistics Private Limited')).toHaveLength(1)
    expect(scoped.getByText('U41667KA1994PTC104110')).toBeInTheDocument()

    // Apply conflicting status filter -> filter-empty state with Reset Filters
    await user.selectOptions(scoped.getByLabelText('Company Status'), 'Strike Off')
    expect(
      scoped.getByText('No matching companies for selected filters'),
    ).toBeInTheDocument()

    // Reset filters restores all 3 Manthan matches
    const resetButtons = scoped.getAllByRole('button', {
      name: 'Reset Filters',
    })
    await user.click(resetButtons[0])
    expect(scoped.getAllByText('Manthan Logistics Private Limited')).toHaveLength(3)

    // Search via previous-name example chip -> returns both current-name owner and previous-name match
    await user.click(
      scoped.getByRole('button', { name: 'Harbourly Electricals' }),
    )
    expect(scoped.getByText('Previous Name Match')).toBeInTheDocument()
    expect(
      scoped.getAllByText(/Harbourly Electricals Private Limited/i),
    ).toHaveLength(2)
  })

  it('supports sorting, page size reset, and no-results state', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(buildSampleCsv(), { status: 200 }),
    )

    render(<App />)
    await waitFor(() => {
      expect(screen.getByText(hasDirectoryCount(12))).toBeInTheDocument()
    })

    // Go to page 2, then change sort -> resets to page 1
    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(screen.getByText(hasPageIndicator(2, 2))).toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText('Sort by'),
      'capital-desc',
    )
    expect(screen.getByText(hasPageIndicator(1, 2))).toBeInTheDocument()

    // Change page size to 20 -> all 12 on 1 page
    await user.selectOptions(screen.getByLabelText('Rows per page'), '20')
    expect(screen.getByText(hasPageIndicator(1, 1))).toBeInTheDocument()

    // Unmatched query -> displays "No companies found"
    const directoryInput = screen.getByLabelText(
      'Search by company name, previous name or CIN',
    )
    await user.type(directoryInput, 'zzzzqqqqxxxx')
    expect(screen.getByText('No companies found')).toBeInTheDocument()

    // Clear resets back to directory
    await user.click(
      screen.getByRole('button', { name: /clear search & filters/i }),
    )
    expect(screen.getByText(hasDirectoryCount(12))).toBeInTheDocument()
  })

  it('supports accessible Export CSV menu, dynamic counts, disabled empty results, and download feedback', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(buildSampleCsv(), { status: 200 }),
    )

    const createObjectUrlSpy = vi
      .fn<(blob: Blob) => string>()
      .mockReturnValue('blob:app-export-test')
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlSpy,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    render(<App />)
    await waitFor(() => {
      expect(screen.getByText(hasDirectoryCount(12))).toBeInTheDocument()
    })

    // Open Export CSV dropdown -> verify dynamic counts (12 all, 12 results)
    const exportTrigger = screen.getByRole('button', { name: /export csv/i })
    await user.click(exportTrigger)
    expect(exportTrigger).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('menuitem', { name: /export all companies \(12\)/i }),
    ).toBeEnabled()
    expect(
      screen.getByRole('menuitem', { name: /export current results \(12\)/i }),
    ).toBeEnabled()

    // Escape closes menu cleanly
    await user.keyboard('{Escape}')
    expect(exportTrigger).toHaveAttribute('aria-expanded', 'false')

    // Filter to Maharashtra -> current results drops to 3, all stays 12
    await user.selectOptions(screen.getByLabelText('State'), 'Maharashtra')
    await user.click(exportTrigger)
    await user.click(
      screen.getByRole('menuitem', { name: /export current results \(3\)/i }),
    )

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status')).toHaveTextContent(
      /Downloaded 3 matching companies/i,
    )

    // Unmatched search -> current results option is disabled, all companies remains enabled
    await user.type(
      screen.getByLabelText('Search by company name, previous name or CIN'),
      'zzzzqqqqxxxx',
    )
    await user.click(exportTrigger)
    expect(
      screen.getByRole('menuitem', { name: /export current results \(0\)/i }),
    ).toBeDisabled()
    expect(
      screen.getByRole('menuitem', { name: /export all companies \(12\)/i }),
    ).toBeEnabled()
  })

  it('displays a friendly error state with retry when dataset loading fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Not Found', { status: 404 }),
    )

    render(<App />)

    await waitFor(() => {
      expect(
        screen.getByText('Unable to Load Company Records'),
      ).toBeInTheDocument()
    })
    expect(
      screen.getByText(
        'Unable to load the company dataset. Please try again.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })
})
