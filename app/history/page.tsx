'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Clock, Download, Trash2, Search, Filter, Settings } from 'lucide-react'
import Link from 'next/link'
import { Shell } from '@/components/site-shell'
import { JobHistoryTable } from '@/components/job-history-table'
import { EmptyState } from '@/components/empty-state'
import { StatCard } from '@/components/stat-card'
import { getJobs, exportJobsAsJson, clearAllJobs } from '@/lib/storage'
import { getHistoryDuplicateMap } from '@/lib/duplicate-detector'
import type { StoredJob, JobStatus } from '@/types'

export default function HistoryPage() {
  const [jobs, setJobs] = useState<StoredJob[]>([])
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all')
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const clearDialogRef = useRef<HTMLDialogElement>(null)

  const load = () => {
    setJobs(getJobs())
  }

  useEffect(() => {
    load()
    setMounted(true)
  }, [])

  useEffect(() => {
    const dialog = clearDialogRef.current
    if (!dialog) return
    if (confirmClearOpen && !dialog.open) dialog.showModal()
    if (!confirmClearOpen && dialog.open) dialog.close()
  }, [confirmClearOpen])

  const duplicateMap = useMemo(() => getHistoryDuplicateMap(jobs), [jobs])

  if (!mounted) return null

  const filteredJobs = jobs.filter((j) => {
    const matchesSearch =
      j.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.companyName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' ? true : j.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const avgGhost =
    jobs.length > 0
      ? Math.round(
          jobs.reduce((a, b) => a + (b.ghostRisk ?? b.totalScore ?? 0), 0) / jobs.length
        )
      : 0
  const avgScam =
    jobs.length > 0
      ? Math.round(jobs.reduce((a, b) => a + (b.scamRisk ?? 0), 0) / jobs.length)
      : 0
  const avgQuality =
    jobs.length > 0
      ? Math.round(jobs.reduce((a, b) => a + (b.jobQuality ?? 50), 0) / jobs.length)
      : 0

  const handleExport = () => {
    const json = exportJobsAsJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ghostfilter_history_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClearAll = () => {
    clearAllJobs()
    setConfirmClearOpen(false)
    load()
  }

  const filterTabs: { id: JobStatus | 'all'; label: string }[] = [
    { id: 'all', label: 'ALL' },
    { id: 'saved', label: 'SAVED' },
    { id: 'applied', label: 'APPLIED' },
    { id: 'recruiter-contacted', label: 'CONTACTED' },
    { id: 'interview', label: 'INTERVIEW' },
    { id: 'hired', label: 'HIRED' },
    { id: 'rejected', label: 'REJECTED' },
    { id: 'no-response', label: 'NO RESPONSE' },
    { id: 'suspected-scam', label: 'SUSPECTED SCAM' },
  ]

  return (
    <Shell>
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <Link
          href="/"
          className="mb-8 flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={12} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        <div
          data-tutorial="outcome"
          className="mb-10 border-b border-border pb-6 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
              Personal Hiring Dataset
            </p>
            <h1 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
              Application Outcome History
            </h1>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-xl">
              Track analyzed job requisitions, compare repeated postings, launch company verification checklists, and update statuses locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/settings"
              className="flex items-center gap-1.5 font-mono text-xs px-3 py-2 rounded border border-border bg-card hover:border-accent text-foreground transition-colors"
            >
              <Settings size={13} className="text-accent" aria-hidden="true" /> BACKUP &amp; IMPORT
            </Link>
            {jobs.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex items-center gap-1.5 font-mono text-xs px-3 py-2 rounded border border-border bg-card hover:border-accent text-foreground transition-colors"
                >
                  <Download size={13} className="text-accent" aria-hidden="true" /> EXPORT JSON
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="flex items-center gap-1.5 font-mono text-xs px-3 py-2 rounded border border-red-500/30 bg-red-950/10 hover:border-red-500/60 text-red-400 transition-colors"
                >
                  <Trash2 size={13} aria-hidden="true" /> CLEAR ALL
                </button>
              </>
            )}
          </div>
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            icon={<Clock size={20} aria-hidden="true" />}
            title="NO ANALYSIS RECORDS FOUND"
            description="Run a job verification scan or import a previous JSON backup in Settings to build your personal history dataset."
            action={
              <Link
                href="/check"
                className="btn-hover-lift inline-block rounded-md px-6 py-3 font-mono text-xs font-bold tracking-[0.15em]"
              >
                RUN FIRST ANALYSIS
              </Link>
            }
          />
        ) : (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-4">
              <StatCard title="Total Tracked" value={jobs.length} subtitle="Saved Requisitions" />
              <StatCard title="Avg Ghost Risk" value={`${avgGhost} / 100`} subtitle="Warning Indicator Avg" />
              <StatCard title="Avg Scam Risk" value={`${avgScam} / 100`} subtitle="Fraud Marker Avg" />
              <StatCard title="Avg Job Quality" value={`${avgQuality} / 100`} subtitle="Completeness Score" />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <label htmlFor="history-search-input" className="visually-hidden">
                    Search saved jobs by title or company
                  </label>
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={14}
                    aria-hidden="true"
                  />
                  <input
                    id="history-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title or company..."
                    className="field pl-9 text-xs min-h-[38px]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                  <Filter size={12} className="text-muted-foreground mr-1 hidden sm:block" aria-hidden="true" />
                  {filterTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`font-mono text-[10px] tracking-wider px-2.5 py-1.5 rounded transition-colors whitespace-nowrap ${
                        statusFilter === tab.id
                          ? 'bg-accent/15 text-accent border border-accent/40 font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/30 border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-border rounded-lg bg-card/20">
                  <p className="font-mono text-xs text-muted-foreground">
                    NO RECORDS MATCHING THIS SEARCH OR FILTER
                  </p>
                </div>
              ) : (
                <JobHistoryTable jobs={filteredJobs} duplicateMap={duplicateMap} onChange={load} />
              )}
            </div>
          </div>
        )}

        <dialog
          ref={clearDialogRef}
          aria-labelledby="clear-history-title"
          onClose={() => setConfirmClearOpen(false)}
          className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
        >
          <div className="space-y-4">
            <h1 id="clear-history-title" className="font-mono text-xs uppercase tracking-widest text-red-400 font-semibold">
              Clear All Saved Job Records?
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This will permanently delete all {jobs.length} saved job record(s) from this browser. Consider exporting a JSON backup first.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmClearOpen(false)}
                className="px-3 py-2 font-mono text-xs rounded border border-border hover:bg-muted/30"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-4 py-2 rounded border border-red-500/40 bg-red-500/15 text-red-300 font-mono text-xs font-bold hover:bg-red-500/25"
              >
                CLEAR ALL
              </button>
            </div>
          </div>
        </dialog>
      </main>
    </Shell>
  )
}
