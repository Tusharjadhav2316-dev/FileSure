import { useCallback, useRef, useState } from 'react'
import { CompanySearchSection } from './components/companies/CompanySearchSection'
import { CTASection } from './components/landing/CTASection'
import { FeaturesSection } from './components/landing/FeaturesSection'
import { HeroSection } from './components/landing/HeroSection'
import { HowItWorksSection } from './components/landing/HowItWorksSection'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { useCompanies, useCompanyResults } from './features/companies'

function App() {
  const { companies, loading, error, reload } = useCompanies()
  const [query, setQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const resultsState = useCompanyResults(companies, query)

  const scrollToSearchSection = useCallback(() => {
    const section = document.getElementById('search')
    if (section && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    searchInputRef.current?.focus({ preventScroll: true })
  }, [])

  const handleHeroSubmit = useCallback(
    (submittedQuery: string) => {
      setQuery(submittedQuery)
      scrollToSearchSection()
    },
    [scrollToSearchSection],
  )

  const handleSelectExample = useCallback(
    (exampleQuery: string) => {
      setQuery(exampleQuery)
      scrollToSearchSection()
    },
    [scrollToSearchSection],
  )

  return (
    <div className="min-h-screen bg-ice text-navy">
      <Navbar />

      <main id="home" className="bg-arch-grid pt-28 sm:pt-32">
        <HeroSection
          query={query}
          onQueryChange={setQuery}
          onSubmitSearch={handleHeroSubmit}
          onSelectExample={handleSelectExample}
        />

        <FeaturesSection />

        <CompanySearchSection
          companies={companies}
          query={query}
          onQueryChange={setQuery}
          onSelectExample={handleSelectExample}
          loading={loading}
          error={error}
          onRetry={reload}
          resultsState={resultsState}
          inputRef={searchInputRef}
        />

        <HowItWorksSection />

        <CTASection />
      </main>

      <Footer />
    </div>
  )
}

export default App
