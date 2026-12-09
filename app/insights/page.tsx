'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Info,
  TrendingUp,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Shell } from '@/components/site-shell'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { ScoreChart } from '@/components/score-chart'
import { getJobs } from '@/lib/storage'
import { computeJobIntelligence, type TimeFilter } from '@/lib/analytics'
import type { StoredJob } from '@/types'
import { formatDate } from '@/types'

const TIME_FILTERS: { id: TimeFilter; label: string }[] = [
  { id: '7d', label: 'LAST 7 DAYS' },
  { id: '30d', label: 'LAST 30 DAYS' },
  { id: '90d', label: 'LAST 90 DAYS' },
  { id: 'all', label: 'ALL TIME' },
]

export default function InsightsPage() {
  const [jobs, setJobs] = useState<StoredJob[]>([])
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setJobs(getJobs())
    setMounted(true)
  }, [])

  const metrics = useMemo(
    () => computeJobIntelligence(jobs, timeFilter),
    [jobs, timeFilter]
  )

  if (!mounted) return null

  return (
    <Shell>
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={12} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        <div className="border-b border-border pb-6 flex flex-wrap items-end justify-between gap-4">
          <div data-tutorial="insights">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent flex items-center gap-1.5">
              <BarChart3 size={13} aria-hidden="true" /> JOB SEARCH INTELLIGENCE
            </p>
            <h1 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Application &amp; Risk Analytics
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Computed solely from your locally saved application records. Duplicate un-applied scans are collapsed so they do not inflate application totals.
            </p>
          </div>

          {/* Time Filters */}
          <div
            role="group"
            aria-label="Time window filter"
            className="flex flex-wrap items-center gap-1.5"
          >
            {TIME_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={timeFilter === f.id}
                onClick={() => setTimeFilter(f.id)}
                className={`font-mono text-[10px] tracking-wider px-3 py-1.5 rounded border transition-colors ${
                  timeFilter === f.id
                    ? 'border-accent/50 bg-accent/15 text-accent font-semibold'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            icon={<TrendingUp size={20} aria-hidden="true" />}
            title="NO SAVED DATA FOR INSIGHTS YET"
            description="Analyze and save job postings, then update their application statuses in History to view real response rates, interview conversion, and source comparisons."
            action={
              <Link
                href="/check"
                className="btn-hover-lift inline-block rounded-md px-6 py-3 font-mono text-xs font-bold tracking-[0.15em]"
              >
                SCAN A JOB
              </Link>
            }
          />
        ) : metrics.totalScans === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card/30 p-10 text-center space-y-2">
            <p className="font-mono text-xs text-foreground">
              NO RECORDS IN THIS TIME RANGE
            </p>
            <p className="text-xs text-muted-foreground">
              Switch to a wider range such as Last 90 Days or All Time to see your saved records.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Deduplication Clarity Banner */}
            {metrics.duplicatesCollapsed > 0 && (
              <div className="rounded-lg border border-border bg-card/60 px-4 py-3 text-xs text-muted-foreground flex items-center gap-2">
                <Info size={14} className="text-accent shrink-0" aria-hidden="true" />
                <span>
                  {metrics.totalScans} total scan(s) in range collapsed to{' '}
                  <strong className="text-foreground">{metrics.uniqueListings}</strong> unique role(s) ({metrics.duplicatesCollapsed} repeated scan(s) excluded from application counts).
                </span>
              </div>
            )}

            {/* Primary Pipeline KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Applications"
                value={metrics.totalApplications}
                subtitle={`${metrics.savedOnlyCount} saved without applying`}
              />
              <StatCard
                title="Total Responses"
                value={metrics.totalResponses}
                subtitle={`Response rate: ${metrics.responseRate}%`}
              />
              <StatCard
                title="Interviews"
                value={metrics.interviews}
                subtitle={`Conversion rate: ${metrics.interviewConversionRate}%`}
              />
              <StatCard
                title="Rejections"
                value={metrics.rejections}
                subtitle={`${metrics.hiredCount} hired • ${metrics.suspectedScamCount} suspected scam`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                title="Pending Applications"
                value={metrics.pendingApplications}
                subtitle="Status: Applied"
              />
              <StatCard
                title="No-Response"
                value={metrics.noResponseApplications}
                subtitle="Marked as No Response"
              />
              <StatCard
                title="Unique Listings Analyzed"
                value={metrics.uniqueListings}
                subtitle={`Avg Ghost ${metrics.avgGhostRisk} • Avg Quality ${metrics.avgJobQuality}`}
              />
            </div>

            {/* Charts (only rendered when enough real data exists) */}
            <div className="grid gap-6 lg:grid-cols-2">
              {metrics.activityOverTime.length >= 2 ? (
                <div className="h-[300px] w-full rounded-lg border border-border bg-card p-6 sm:p-8 shadow-sm flex flex-col">
                  <h2 className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Activity Over Time (Scans vs. Applications)
                  </h2>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={metrics.activityOverTime}
                        margin={{ top: 10, right: 10, bottom: 10, left: -20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222e2b" />
                        <XAxis
                          dataKey="label"
                          stroke="#8aa09b"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#8aa09b"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip
                          cursor={{ fill: '#1c2422' }}
                          contentStyle={{
                            backgroundColor: '#121615',
                            border: '1px solid #222e2b',
                            borderRadius: '6px',
                          }}
                          itemStyle={{ color: '#e5e5e5' }}
                        />
                        <Bar dataKey="scans" name="Scans" fill="#0f766e" radius={[4, 4, 0, 0]} />
                        <Bar
                          dataKey="applications"
                          name="Applications"
                          fill="#14b8a6"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-card/30 p-8 flex flex-col justify-center text-center space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Activity Timeline
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Activity charts appear once your saved history spans at least 2 distinct dates ({metrics.activityOverTime.length} date recorded in this filter).
                  </p>
                </div>
              )}

              {metrics.uniqueListings >= 2 ? (
                <ScoreChart jobs={jobs} />
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-card/30 p-8 flex flex-col justify-center text-center space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Ghost Risk Distribution
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Distribution chart appears once at least 2 unique listings are saved.
                  </p>
                </div>
              )}
            </div>

            {/* Source Comparison Table */}
            {metrics.sourceComparison.length > 0 && (
              <section
                aria-labelledby="source-comparison-heading"
                className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
              >
                <h2
                  id="source-comparison-heading"
                  className="font-mono text-xs uppercase tracking-[0.18em] text-foreground"
                >
                  Job Source Comparison
                </h2>

                <div tabIndex={0} role="region" aria-label="Job source comparison table" className="overflow-x-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <caption className="visually-hidden">
                      Application outcomes and risk averages by job platform
                    </caption>
                    <thead className="border-b border-border text-muted-foreground font-mono text-[10px] uppercase">
                      <tr>
                        <th scope="col" className="py-2.5 pr-4 font-normal">Source</th>
                        <th scope="col" className="py-2.5 px-3 font-normal">Unique Roles</th>
                        <th scope="col" className="py-2.5 px-3 font-normal">Applications</th>
                        <th scope="col" className="py-2.5 px-3 font-normal">Responses</th>
                        <th scope="col" className="py-2.5 px-3 font-normal">Response Rate</th>
                        <th scope="col" className="py-2.5 px-3 font-normal">Avg Ghost Risk</th>
                        <th scope="col" className="py-2.5 pl-3 font-normal">Avg Quality</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {metrics.sourceComparison.map((row) => (
                        <tr key={row.platform}>
                          <td className="py-3 pr-4 font-medium text-foreground">{row.label}</td>
                          <td className="py-3 px-3 font-mono">{row.uniqueRoles}</td>
                          <td className="py-3 px-3 font-mono">{row.applications}</td>
                          <td className="py-3 px-3 font-mono">{row.responses}</td>
                          <td className="py-3 px-3 font-mono">
                            {row.applications > 0 ? `${row.responseRate}%` : '—'}
                          </td>
                          <td className="py-3 px-3 font-mono">{row.avgGhostRisk} / 100</td>
                          <td className="py-3 pl-3 font-mono">{row.avgQuality} / 100</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Follow-ups list */}
            {metrics.followUpsNeeded.length > 0 && (
              <section
                aria-labelledby="follow-ups-heading"
                className="rounded-xl border border-amber-500/30 bg-amber-950/10 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2
                    id="follow-ups-heading"
                    className="font-mono text-xs uppercase tracking-[0.18em] text-amber-300 flex items-center gap-2"
                  >
                    <Clock size={14} aria-hidden="true" />
                    Pending Follow-Ups (7+ Days)
                  </h2>
                  <Link href="/history" className="font-mono text-[10px] text-accent hover:underline">
                    UPDATE IN HISTORY
                  </Link>
                </div>
                <ul className="divide-y divide-border/50 text-xs">
                  {metrics.followUpsNeeded.map((job) => (
                    <li key={job.id} className="py-2 flex items-center justify-between gap-3">
                      <span>
                        <strong className="text-foreground">{job.jobTitle}</strong> at {job.companyName}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDate(job.checkedAt)} • {job.status.toUpperCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </main>
    </Shell>
  )
}
