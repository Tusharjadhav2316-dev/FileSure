import { lazy, Suspense, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import { EXAMPLE_SEARCH_QUERIES } from '../../features/companies'

const CorporateDistrictScene = lazy(() =>
  import('../three/CorporateDistrictScene').then((mod) => ({
    default: mod.CorporateDistrictScene,
  })),
)

function SceneLoadingPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex aspect-square w-full max-w-[580px] items-center justify-center overflow-hidden rounded-3xl border border-navy/8 bg-white/60 backdrop-blur-sm"
    >
      <div className="h-44 w-44 rounded-full border border-electric/20 bg-ice/80" />
    </div>
  )
}

interface HeroSectionProps {
  query: string
  onQueryChange: (query: string) => void
  onSubmitSearch: (query: string) => void
  onSelectExample: (exampleQuery: string) => void
}

export function HeroSection({
  query,
  onQueryChange,
  onSubmitSearch,
  onSelectExample,
}: HeroSectionProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmitSearch(query)
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Copy & Real Search Bar */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-electric/20 bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-electric shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-electric" />
            Company Intelligence Platform
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.07] tracking-tight text-navy sm:text-5xl lg:text-[3.4rem]">
            Find the Right Company. Even If You Don&apos;t Know Its{' '}
            <span className="text-electric">Exact Name</span>.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-navy/75 sm:text-lg">
            Discover Indian company records through registered names, previous
            names and company identification numbers. Find the information you
            need with intelligent search.
          </p>

          <form
            onSubmit={handleSubmit}
            className="search-shell flex flex-col gap-2 rounded-2xl border border-navy/15 bg-white p-2 shadow-lg shadow-navy/5 transition sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2">
              <span className="pl-2.5 text-navy/45" aria-hidden="true">
                <Search className="h-5 w-5" />
              </span>
              <input
                id="hero-company-search"
                name="hero-company-search"
                type="text"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                autoComplete="off"
                placeholder="Company name, CIN or previous name..."
                aria-label="Hero search by company name, CIN or previous name"
                className="w-full bg-transparent px-1 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:outline-none sm:text-base"
              />
            </div>
            <button
              type="submit"
              className="w-full shrink-0 rounded-xl bg-electric px-5 py-3 text-sm font-semibold text-white shadow-md shadow-electric/25 transition hover:bg-[#1d4ed8] active:scale-[0.98] sm:w-auto"
            >
              Search Companies
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 text-xs font-medium text-navy/55">
              Example queries:
            </span>
            {EXAMPLE_SEARCH_QUERIES.map((example) => {
              const isCin = /^U\d/.test(example)
              return (
                <button
                  key={example}
                  type="button"
                  onClick={() => onSelectExample(example)}
                  className={`rounded-full border border-navy/12 bg-white/85 px-3 py-1.5 text-xs font-medium text-navy transition hover:border-electric hover:text-electric ${
                    isCin ? 'font-mono' : ''
                  }`}
                >
                  {example}
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Column: Lazy-loaded Three.js 3D Corporate District */}
        <div className="lg:col-span-6">
          <Suspense fallback={<SceneLoadingPlaceholder />}>
            <CorporateDistrictScene />
          </Suspense>
        </div>
      </div>
    </section>
  )
}
