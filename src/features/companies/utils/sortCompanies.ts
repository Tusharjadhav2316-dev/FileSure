import type {
  CompanyDirectoryItem,
  CompanySortOption,
} from '../types/results.types'

function compareCompanyNumber(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * Returns a new sorted array of company directory items without mutating the
 * input array or any `Company` object.
 *
 * When `sortOption` is `'relevance'`, the existing Phase 3 ordering is
 * preserved verbatim (or deterministic name/CIN order when browsing with an
 * empty query).
 */
export function sortCompanies(
  items: readonly CompanyDirectoryItem[],
  sortOption: CompanySortOption,
): CompanyDirectoryItem[] {
  if (sortOption === 'relevance') {
    return items.slice()
  }

  return items.slice().sort((a, b) => {
    let comparison = 0

    switch (sortOption) {
      case 'name-asc':
        comparison = a.company.name.localeCompare(b.company.name)
        break
      case 'name-desc':
        comparison = b.company.name.localeCompare(a.company.name)
        break
      case 'incorporated-desc':
        comparison = b.company.incorporated.localeCompare(a.company.incorporated)
        break
      case 'incorporated-asc':
        comparison = a.company.incorporated.localeCompare(b.company.incorporated)
        break
      case 'capital-desc':
        comparison =
          b.company.paid_up_capital_inr - a.company.paid_up_capital_inr
        break
      case 'capital-asc':
        comparison =
          a.company.paid_up_capital_inr - b.company.paid_up_capital_inr
        break
    }

    if (comparison !== 0) {
      return comparison
    }

    return compareCompanyNumber(
      a.company.company_number,
      b.company.company_number,
    )
  })
}
