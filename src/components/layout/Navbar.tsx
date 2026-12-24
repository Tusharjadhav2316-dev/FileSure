import { useState } from 'react'
import { Menu, X } from 'lucide-react'

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#search', label: 'Company Search' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#about', label: 'About' },
] as const

export function FileSureLogoMark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const wrapperClass =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'sm' ? 16 : 20

  return (
    <span
      className={`flex items-center justify-center bg-navy text-white shadow-sm ${wrapperClass}`}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 19V5L12 3L20 5V19"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M8 19V10H16V19"
          stroke="#60A5FA"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="7.5" r="2.2" fill="#2563EB" />
      </svg>
    </span>
  )
}

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
      <nav
        aria-label="Primary Navigation"
        className="glass-nav mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-6"
      >
        <a
          href="#home"
          onClick={closeMobileMenu}
          className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-xl"
        >
          <span className="transition-transform duration-200 group-hover:scale-105">
            <FileSureLogoMark />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-navy">
            File<span className="text-electric">Sure</span>
          </span>
        </a>

        <div className="hidden lg:flex items-center gap-7 whitespace-nowrap text-sm font-medium text-navy/80">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap transition-colors hover:text-electric"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#search"
            className="whitespace-nowrap rounded-xl bg-electric px-4 py-2 font-semibold text-white shadow-sm shadow-electric/25 transition hover:bg-[#1d4ed8] active:scale-[0.98]"
          >
            Explore Companies
          </a>
        </div>

        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-menu"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy/10 bg-white/80 text-navy transition hover:border-electric/40"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation-menu"
          className="glass-nav mx-auto mt-2 flex max-w-6xl flex-col gap-1.5 rounded-2xl p-4 text-sm font-medium text-navy lg:hidden"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={closeMobileMenu}
              className="rounded-xl px-3 py-2 transition hover:bg-navy/5 hover:text-electric"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#search"
            onClick={closeMobileMenu}
            className="mt-1 rounded-xl bg-electric px-4 py-2.5 text-center font-semibold text-white shadow-sm shadow-electric/25"
          >
            Explore Companies
          </a>
        </div>
      )}
    </header>
  )
}
