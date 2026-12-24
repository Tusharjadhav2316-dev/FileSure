import { Building2, RefreshCw, Search } from 'lucide-react'
import { useScrollReveal } from '../../hooks/useScrollReveal'

const FEATURES = [
  {
    title: 'Intelligent Search',
    description:
      'Find companies through registered names, previous names and company identification numbers.',
    Icon: Search,
    delayMs: 0,
  },
  {
    title: 'Previous Name Discovery',
    description:
      'Discover companies even when their registered names have changed.',
    Icon: RefreshCw,
    delayMs: 80,
  },
  {
    title: 'Company Intelligence',
    description:
      'Explore company details through a clean and organised interface.',
    Icon: Building2,
    delayMs: 160,
  },
] as const

export function FeaturesSection() {
  const [headerRef, headerVisible] = useScrollReveal<HTMLDivElement>()
  const [cardsRef, cardsVisible] = useScrollReveal<HTMLDivElement>()

  return (
    <section
      id="features"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div
        ref={headerRef}
        className={`reveal mb-12 max-w-2xl ${headerVisible ? 'is-visible' : ''}`}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric">
          Core Capabilities
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          Built for Precision Entity Discovery
        </h2>
      </div>

      <div
        ref={cardsRef}
        className="grid grid-cols-1 gap-6 md:grid-cols-3"
      >
        {FEATURES.map(({ title, description, Icon, delayMs }) => (
          <article
            key={title}
            style={{ transitionDelay: `${delayMs}ms` }}
            className={`glass-card reveal rounded-3xl p-7 ${cardsVisible ? 'is-visible' : ''}`}
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-electric/10 text-electric">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-bold text-navy">{title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-navy/75">
              {description}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}
