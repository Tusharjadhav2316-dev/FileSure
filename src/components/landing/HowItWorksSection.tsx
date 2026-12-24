import { useScrollReveal } from '../../hooks/useScrollReveal'

const STEPS = [
  {
    number: '01',
    title: 'Search',
    description:
      'Enter a company name, previous name or identification number.',
    badgeClass: 'bg-navy shadow-md',
    delayMs: 0,
  },
  {
    number: '02',
    title: 'Discover',
    description: 'Explore relevant records through intelligent matching.',
    badgeClass: 'bg-electric shadow-md shadow-electric/25',
    delayMs: 90,
  },
  {
    number: '03',
    title: 'Explore',
    description: 'Review company information in an organised format.',
    badgeClass: 'bg-navy shadow-md',
    delayMs: 180,
  },
] as const

export function HowItWorksSection() {
  const [headerRef, headerVisible] = useScrollReveal<HTMLDivElement>()
  const [stepsRef, stepsVisible] = useScrollReveal<HTMLDivElement>()

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div
        ref={headerRef}
        className={`reveal mb-14 max-w-2xl ${headerVisible ? 'is-visible' : ''}`}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric">
          Workflow
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          How It Works
        </h2>
      </div>

      <div
        ref={stepsRef}
        className="relative grid grid-cols-1 gap-8 md:grid-cols-3"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-gradient-to-r from-electric/15 via-electric/50 to-electric/15"
        />

        {STEPS.map((step) => (
          <div
            key={step.number}
            style={{ transitionDelay: `${step.delayMs}ms` }}
            className={`reveal relative rounded-3xl border border-navy/10 bg-white/80 p-7 shadow-sm ${stepsVisible ? 'is-visible' : ''}`}
          >
            <div
              className={`relative z-10 mb-5 flex h-12 w-12 items-center justify-center rounded-2xl font-display text-sm font-bold text-white ${step.badgeClass}`}
            >
              {step.number}
            </div>
            <h3 className="font-display text-xl font-bold text-navy">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-navy/75">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
