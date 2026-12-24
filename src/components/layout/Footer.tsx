import { FileSureLogoMark } from './Navbar'

const FOOTER_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#search', label: 'Company Search' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#about', label: 'About' },
] as const

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-navy/10 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-sm space-y-2.5">
          <a href="#home" className="inline-flex items-center gap-2">
            <FileSureLogoMark size="sm" />
            <span className="font-display text-base font-bold text-navy">
              File<span className="text-electric">Sure</span>
            </span>
          </a>
          <p className="text-xs leading-relaxed text-navy/65 sm:text-sm">
            A world of companies, connected through intelligent search across
            registered names, previous names, and identification numbers.
          </p>
        </div>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-6 text-sm font-medium text-navy/75"
        >
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-electric"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <p className="text-xs text-navy/55">
          &copy; {currentYear} FileSure. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
