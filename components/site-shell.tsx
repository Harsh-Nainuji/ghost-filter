'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Menu, Sparkles, X } from 'lucide-react'
import { TutorialProvider, useTutorial } from '@/components/tutorial/tutorial-provider'

const NAV_ITEMS = [
  { href: '/', label: 'HOME' },
  { href: '/check', label: 'SCAN JOB' },
  { href: '/history', label: 'HISTORY', tutorialId: 'history' },
  { href: '/company-check', label: 'COMPANY CHECK' },
  { href: '/insights', label: 'INSIGHTS' },
  { href: '/settings', label: 'SETTINGS' },
]

export function SiteHeader() {
  const { startTutorial } = useTutorial()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="border-b border-border/80 bg-background/85 backdrop-blur-md sticky top-0 z-40">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:font-bold focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-mono text-xs sm:text-sm font-bold tracking-[0.18em] text-foreground transition-colors hover:text-accent group shrink-0"
        >
          <div className="relative h-7 w-7 sm:h-8 sm:w-8 transition-transform group-hover:scale-105">
            <Image
              src="/hero.png"
              alt="GhostFilter Logo"
              fill
              className="object-contain drop-shadow-[0_0_8px_rgba(20,184,166,0.45)]"
            />
          </div>
          <span>GHOSTFILTER</span>
        </Link>

        {/* Desktop / Tablet Primary Nav */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 font-mono text-[11px] tracking-[0.12em]">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                data-tutorial={item.tutorialId}
                className={`px-2.5 py-1.5 rounded-md border transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-accent/50 bg-accent/10 text-accent font-semibold underline decoration-accent/70 underline-offset-4'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30'
                }`}
              >
                {item.label}
              </Link>
            )
          })}

          <button
            type="button"
            onClick={startTutorial}
            className="ml-2 flex items-center gap-1.5 border border-border bg-card/70 px-3 py-1.5 rounded-md text-accent hover:border-accent/50 transition-colors font-medium text-[10px] whitespace-nowrap"
          >
            <Sparkles size={11} aria-hidden="true" />
            <span>WALKTHROUGH</span>
          </button>
        </nav>

        {/* Mobile / Compact Nav Controls */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={startTutorial}
            className="flex items-center gap-1 border border-border bg-card/70 px-2.5 py-1.5 rounded-md font-mono text-[10px] text-accent hover:border-accent/50 transition-colors min-h-[36px]"
          >
            <Sparkles size={11} aria-hidden="true" />
            <span>GUIDE</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex items-center justify-center rounded-md border border-border bg-card/70 p-2 text-foreground hover:border-accent/40 min-h-[36px] min-w-[36px]"
          >
            {mobileOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile"
          className="lg:hidden border-t border-border/80 bg-background/95 px-4 py-3 animate-fade-in-scale"
        >
          <ul className="grid gap-1 sm:grid-cols-2 font-mono text-xs tracking-[0.12em]">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-md border transition-colors ${
                      isActive
                        ? 'border-accent/50 bg-accent/10 text-accent font-semibold'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="text-[9px] uppercase tracking-widest border border-accent/40 px-1.5 py-0.5 rounded">
                        CURRENT
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </header>
  )
}

export function SiteFooter() {
  const { startTutorial } = useTutorial()

  return (
    <footer className="border-t border-border/80 bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-4 text-xs text-muted-foreground">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-[10px] tracking-[0.15em] text-muted-foreground/80">
            GHOSTFILTER // CLIENT-SIDE HEURISTIC DIAGNOSTIC v2.0
          </span>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] tracking-wider">
            <button
              type="button"
              onClick={startTutorial}
              className="hover:text-accent transition-colors flex items-center gap-1 text-accent"
            >
              <Sparkles size={11} aria-hidden="true" /> RESTART TUTORIAL
            </button>
            <Link href="/privacy" className="hover:text-accent transition-colors">
              PRIVACY POLICY
            </Link>
            <Link href="/terms" className="hover:text-accent transition-colors">
              TERMS &amp; CONDITIONS
            </Link>
            <Link href="/settings" className="hover:text-accent transition-colors">
              DATA &amp; BACKUP
            </Link>
            <a
              href="https://github.com/Harsh-Nainuji/ghost-filter"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-accent transition-colors"
            >
              SOURCE <ArrowUpRight size={11} aria-hidden="true" />
            </a>
          </div>
        </div>

        <p className="border-t border-border/50 pt-4 text-[11px] leading-relaxed text-muted-foreground/80">
          Accuracy notice: GhostFilter generates automated heuristic indicators from the text and metadata you provide. Scores are not verified facts and cannot confirm whether an employer is actively hiring or whether a job is legitimate.
        </p>
      </div>
    </footer>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <TutorialProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
        <SiteFooter />
      </div>
    </TutorialProvider>
  )
}
