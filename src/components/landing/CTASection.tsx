import { ArrowRight } from 'lucide-react'
import { useScrollReveal } from '../../hooks/useScrollReveal'

export function CTASection() {
  const [revealRef, isVisible] = useScrollReveal<HTMLDivElement>()

  return (
    <section
      id="about"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div
        ref={revealRef}
        className={`reveal relative overflow-hidden rounded-[2rem] border border-navy/10 bg-white px-6 py-16 text-center shadow-xl shadow-navy/5 sm:px-12 lg:py-20 ${isVisible ? 'is-visible' : ''}`}
      >
        <div
          aria-hidden="true"
          className="cta-ring pointer-events-none absolute -top-28 left-1/2 h-[420px] w-[420px] -translate-x-1/2"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full border border-navy/10"
        />

        <div className="relative z-10 mx-auto max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl lg:text-[2.75rem]">
            Your Next Company Discovery Starts Here.
          </h2>
          <p className="mt-4 text-base text-navy/75 sm:text-lg">
            Explore company records with a smarter way to search.
          </p>
          <div className="mt-8 flex justify-center">
            <a
              href="#search"
              className="inline-flex items-center gap-2 rounded-2xl bg-electric px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-electric/25 transition hover:bg-[#1d4ed8] active:scale-[0.98] sm:text-base"
            >
              Explore Companies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
