'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  Clock,
  CopyCheck,
  Database,
  Eye,
  FileSearch,
  Lock,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
} from 'lucide-react'
import { Shell } from '@/components/site-shell'
import { InteractiveHero } from '@/components/interactive-hero'
import { useTutorial } from '@/components/tutorial/tutorial-provider'
import { getCheckCount, getCompanyChecks, getJobs } from '@/lib/storage'
import { computeJobIntelligence } from '@/lib/analytics'
import { getHistoryDuplicateMap } from '@/lib/duplicate-detector'
import { summarizeChecklist } from '@/lib/company-checklist'
import type { CompanyVerificationRecord, StoredJob } from '@/types'
import { formatDate } from '@/types'

function DashboardContent() {
  const [jobs, setJobs] = useState<StoredJob[]>([])
  const [companyChecks, setCompanyChecks] = useState<CompanyVerificationRecord[]>([])
  const [totalChecks, setTotalChecks] = useState(0)
  const [mounted, setMounted] = useState(false)
  const { startTutorial } = useTutorial()

  useEffect(() => {
    const loadedJobs = getJobs()
    const loadedChecks = getCompanyChecks()
    const count = getCheckCount()
    setJobs(loadedJobs)
    setCompanyChecks(loadedChecks)
    setTotalChecks(Math.max(count, loadedJobs.length))
    setMounted(true)
  }, [])

  const intelligence = useMemo(() => computeJobIntelligence(jobs, 'all'), [jobs])
  const duplicateMap = useMemo(() => getHistoryDuplicateMap(jobs), [jobs])
  const duplicateCount = Object.keys(duplicateMap).length

  const recentJobs = useMemo(
    () =>
      [...jobs]
        .sort((a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime())
        .slice(0, 5),
    [jobs]
  )

  const incompleteChecklists = useMemo(
    () =>
      companyChecks.filter((record) => {
        const s = summarizeChecklist(record)
        return s.completedCount < s.total
      }),
    [companyChecks]
  )

  const highGhostCount = useMemo(
    () => jobs.filter((j) => (j.ghostRisk ?? j.totalScore ?? 0) >= 60).length,
    [jobs]
  )
  const highScamCount = useMemo(
    () => jobs.filter((j) => (j.scamRisk ?? 0) >= 35).length,
    [jobs]
  )

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Welcome Section */}
      <section
        data-tutorial="welcome"
        className="interactive-card rounded-2xl border border-border bg-card/80 p-6 sm:p-8 lg:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              <Lock size={11} aria-hidden="true" />
              CLIENT-SIDE WORKSPACE // NO API KEYS REQUIRED
            </div>

            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground leading-tight">
              Evaluate job postings for{' '}
              <span className="text-accent font-normal">
                ghost patterns, scam risks &amp; posting quality.
              </span>
            </h1>

            <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
              GhostFilter runs transparent heuristic checks in your browser, detects repeated postings across your saved history, supports manual company verification, and tracks application outcomes locally.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/check"
                className="btn-hover-lift inline-flex h-11 items-center gap-2.5 rounded-lg px-6 font-mono text-xs font-bold tracking-[0.14em]"
              >
                <FileSearch size={15} aria-hidden="true" />
                <span>ANALYZE A JOB</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>

              <Link
                href="/history"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-background/70 px-5 font-mono text-xs font-medium tracking-wider text-foreground hover:border-accent/50 transition-colors"
              >
                <Clock size={14} className="text-accent" aria-hidden="true" />
                <span>VIEW MY APPLICATIONS</span>
              </Link>

              <button
                type="button"
                onClick={startTutorial}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card/70 px-4 font-mono text-xs text-muted-foreground hover:text-accent hover:border-accent/40 transition-colors"
              >
                <Sparkles size={14} className="text-accent" aria-hidden="true" />
                <span>WALKTHROUGH</span>
              </button>
            </div>
          </div>

          <div className="hidden sm:block">
            <InteractiveHero
              totalChecks={mounted ? totalChecks : 0}
              savedJobsCount={mounted ? jobs.length : 0}
              avgQuality={mounted && jobs.length > 0 ? intelligence.avgJobQuality : null}
            />
          </div>
        </div>
      </section>

      {/* Quick Statistics */}
      <section aria-labelledby="quick-stats-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="quick-stats-heading"
            className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground"
          >
            Workspace Summary
          </h2>
          <Link
            href="/insights"
            className="font-mono text-[11px] text-accent hover:underline inline-flex items-center gap-1"
          >
            OPEN INSIGHTS <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Total Scans
            </p>
            <p className="mt-2 font-mono text-3xl font-light text-foreground">
              {mounted ? totalChecks : '—'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Checks completed in this browser
            </p>
          </div>

          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Saved Applications
            </p>
            <p className="mt-2 font-mono text-3xl font-light text-foreground">
              {mounted ? jobs.length : '—'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {mounted
                ? `${intelligence.totalApplications} applied • ${intelligence.savedOnlyCount} saved/other`
                : 'Loading local records...'}
            </p>
          </div>

          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Follow-Ups Required
            </p>
            <p
              className={`mt-2 font-mono text-3xl font-light ${
                mounted && intelligence.followUpsNeeded.length > 0 ? 'text-amber-400' : 'text-foreground'
              }`}
            >
              {mounted ? intelligence.followUpsNeeded.length : '—'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Active applications older than 7 days
            </p>
          </div>
        </div>
      </section>

      {/* Main Dashboard Grid: Recent Activity + Risk Overview & Reminders */}
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Recent Activity */}
        <section
          aria-labelledby="recent-activity-heading"
          className="interactive-card rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <h2
              id="recent-activity-heading"
              className="font-mono text-xs uppercase tracking-[0.18em] text-foreground flex items-center gap-2"
            >
              <Activity size={14} className="text-accent" aria-hidden="true" />
              Recent Activity
            </h2>
            <Link
              href="/history"
              className="font-mono text-[10px] uppercase tracking-wider text-accent hover:underline"
            >
              VIEW ALL
            </Link>
          </div>

          {!mounted ? (
            <p className="py-8 text-center font-mono text-xs text-muted-foreground">
              Loading local history...
            </p>
          ) : recentJobs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/80 bg-background/40 p-8 text-center space-y-3">
              <p className="font-mono text-xs text-foreground">NO SAVED SCANS YET</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Analyze a job posting and save it to track Ghost Risk, Scam Risk, Job Quality, and application outcomes here.
              </p>
              <Link
                href="/check"
                className="btn-hover-lift inline-flex items-center gap-2 rounded-md px-4 py-2 font-mono text-[11px] font-bold tracking-wider"
              >
                SCAN FIRST JOB
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {recentJobs.map((job) => {
                const ghost = job.ghostRisk ?? job.totalScore ?? 0
                const scam = job.scamRisk ?? 0
                const quality = job.jobQuality ?? 50
                const hasDupes = Boolean(duplicateMap[job.id])

                return (
                  <li key={job.id} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-sm text-foreground truncate">
                            {job.jobTitle}
                          </p>
                          {hasDupes && (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-400">
                              REPEATED
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {job.companyName} • {formatDate(job.checkedAt)} •{' '}
                          <span className="uppercase font-mono text-[10px]">
                            {job.status.replaceAll('-', ' ')}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            ghost >= 60
                              ? 'border-red-500/30 text-red-400 bg-red-500/10'
                              : ghost >= 35
                              ? 'border-amber-500/30 text-amber-400 bg-amber-500/10'
                              : 'border-teal-500/30 text-teal-400 bg-teal-500/10'
                          }`}
                        >
                          G:{ghost}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            scam >= 35
                              ? 'border-red-500/30 text-red-400 bg-red-500/10'
                              : 'border-border text-muted-foreground bg-muted/20'
                          }`}
                        >
                          S:{scam}
                        </span>
                        <span className="px-2 py-0.5 rounded border border-border text-muted-foreground bg-muted/20">
                          Q:{quality}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Right Column: Risk Overview + Helpful Reminders */}
        <div className="space-y-6">
          {/* Risk Overview */}
          <section
            aria-labelledby="risk-overview-heading"
            className="interactive-card rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h2
                id="risk-overview-heading"
                className="font-mono text-xs uppercase tracking-[0.18em] text-foreground flex items-center gap-2"
              >
                <BarChart3 size={14} className="text-accent" aria-hidden="true" />
                Risk Overview (Saved Data)
              </h2>
            </div>

            {!mounted || jobs.length === 0 ? (
              <p className="text-xs text-muted-foreground leading-relaxed py-2">
                No saved scans to summarize yet. Real score averages and flagged totals appear here once you save your first scan.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-lg border border-border/80 bg-background/50 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] uppercase text-amber-400">
                      <Eye size={11} aria-hidden="true" /> Ghost Avg
                    </div>
                    <p className="mt-1 font-mono text-xl text-foreground">
                      {intelligence.avgGhostRisk}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/80 bg-background/50 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] uppercase text-red-400">
                      <ShieldAlert size={11} aria-hidden="true" /> Scam Avg
                    </div>
                    <p className="mt-1 font-mono text-xl text-foreground">
                      {intelligence.avgScamRisk}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/80 bg-background/50 p-3">
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] uppercase text-teal-400">
                      <CheckCircle2 size={11} aria-hidden="true" /> Quality Avg
                    </div>
                    <p className="mt-1 font-mono text-xl text-foreground">
                      {intelligence.avgJobQuality}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground pt-1">
                  <span className="rounded border border-border px-2.5 py-1 bg-muted/20">
                    High ghost risk (&ge;60): <strong className="text-foreground">{highGhostCount}</strong>
                  </span>
                  <span className="rounded border border-border px-2.5 py-1 bg-muted/20">
                    Elevated scam markers (&ge;35): <strong className="text-foreground">{highScamCount}</strong>
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Helpful Reminders */}
          <section
            aria-labelledby="reminders-heading"
            className="interactive-card rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h2
                id="reminders-heading"
                className="font-mono text-xs uppercase tracking-[0.18em] text-foreground flex items-center gap-2"
              >
                <Bell size={14} className="text-accent" aria-hidden="true" />
                Helpful Reminders
              </h2>
            </div>

            <ul className="space-y-3 text-xs">
              {mounted && intelligence.followUpsNeeded.length > 0 && (
                <li className="rounded-lg border border-amber-500/30 bg-amber-950/15 p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-amber-300">
                      {intelligence.followUpsNeeded.length} application(s) pending 7+ days
                    </p>
                    <p className="text-muted-foreground mt-0.5">
                      Review whether to follow up or update status to &ldquo;No Response&rdquo;.
                    </p>
                  </div>
                  <Link
                    href="/history"
                    className="font-mono text-[10px] text-accent hover:underline shrink-0 pt-0.5"
                  >
                    REVIEW
                  </Link>
                </li>
              )}

              {mounted && duplicateCount > 0 && (
                <li className="rounded-lg border border-border bg-background/50 p-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <CopyCheck size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-foreground">
                        {duplicateCount} record(s) match repeated postings
                      </p>
                      <p className="text-muted-foreground mt-0.5">
                        Compare differences across reposts in your history table.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/history"
                    className="font-mono text-[10px] text-accent hover:underline shrink-0 pt-0.5"
                  >
                    INSPECT
                  </Link>
                </li>
              )}

              {mounted && incompleteChecklists.length > 0 && (
                <li className="rounded-lg border border-border bg-background/50 p-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Building2 size={14} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-foreground">
                        {incompleteChecklists.length} company checklist(s) in progress
                      </p>
                      <p className="text-muted-foreground mt-0.5">
                        Continue verifying official domain, careers portal, and recruiter details.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/company-check"
                    className="font-mono text-[10px] text-accent hover:underline shrink-0 pt-0.5"
                  >
                    OPEN
                  </Link>
                </li>
              )}

              {(!mounted ||
                (intelligence.followUpsNeeded.length === 0 &&
                  duplicateCount === 0 &&
                  incompleteChecklists.length === 0)) && (
                <li className="rounded-lg border border-border bg-background/50 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-foreground font-medium">
                    <Database size={14} className="text-accent" aria-hidden="true" />
                    <span>All data stays in your browser</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    Start with a job scan, run a manual Company Check before sharing personal details, and export a JSON backup anytime in{' '}
                    <Link href="/settings" className="text-accent hover:underline">
                      Settings
                    </Link>
                    .
                  </p>
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>

      {/* Clear Score Distinctions & Limitations Strip */}
      <section
        aria-label="Score definitions and limitations"
        className="rounded-xl border border-border/80 bg-card/40 p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-amber-400">
          <AlertTriangle size={13} aria-hidden="true" />
          IMPORTANT SCORE DISTINCTIONS
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">Ghost Risk:</strong> Estimates signs of stale, reposted, or pipeline listings. A high Ghost Risk does not necessarily mean a scam.
          </p>
          <p>
            <strong className="text-foreground">Scam Risk:</strong> Flags fee requests, check/wire lures, and unverified chat channels. A low Scam Risk does not guarantee legitimacy.
          </p>
          <p>
            <strong className="text-foreground">Job Quality:</strong> Measures structural clarity and disclosed scope. High Job Quality does not guarantee active hiring.
          </p>
        </div>
      </section>
    </main>
  )
}

export default function Page() {
  return (
    <Shell>
      <DashboardContent />
    </Shell>
  )
}
