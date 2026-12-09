'use client'

import { CopyCheck, Calendar, Layers } from 'lucide-react'
import type { DuplicateReport } from '@/types'
import { formatDate } from '@/types'

export function DuplicateAlertPanel({ report }: { report: DuplicateReport }) {
  if (!report.hasMatches) return null

  return (
    <section
      aria-label="Duplicate and repeated posting detection"
      className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">
          <CopyCheck size={14} aria-hidden="true" />
          {report.matchType === 'exact'
            ? 'EXACT DUPLICATE IN SAVED HISTORY'
            : 'SIMILAR / REPEATED POSTING IN SAVED HISTORY'}
        </div>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-amber-400/40 bg-amber-400/10 text-amber-300">
          {report.highestSimilarity}% SIMILARITY
        </span>
      </div>

      <p className="text-xs sm:text-sm text-foreground leading-relaxed">{report.advisory}</p>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <p className="font-mono text-[9px] uppercase text-muted-foreground">Prior Detections</p>
          <p className="mt-1 font-mono text-base text-foreground">{report.matchCount}</p>
        </div>
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <p className="font-mono text-[9px] uppercase text-muted-foreground flex items-center gap-1">
            <Calendar size={10} aria-hidden="true" /> First Detected
          </p>
          <p className="mt-1 font-mono text-xs text-foreground">
            {report.firstDetectedAt ? formatDate(report.firstDetectedAt) : 'Unknown'}
          </p>
        </div>
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <p className="font-mono text-[9px] uppercase text-muted-foreground flex items-center gap-1">
            <Calendar size={10} aria-hidden="true" /> Most Recent
          </p>
          <p className="mt-1 font-mono text-xs text-foreground">
            {report.mostRecentDetectedAt ? formatDate(report.mostRecentDetectedAt) : 'Unknown'}
          </p>
        </div>
      </div>

      {report.changedFields.length > 0 && (
        <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
          <Layers size={13} className="text-accent shrink-0" aria-hidden="true" />
          <span className="font-medium text-foreground">Changed fields vs. prior scan(s):</span>
          {report.changedFields.map((field) => (
            <span
              key={field}
              className="font-mono text-[10px] px-2 py-0.5 rounded border border-border bg-background/60 text-muted-foreground"
            >
              {field}
            </span>
          ))}
        </div>
      )}

      <div className="border-t border-border/60 pt-3 space-y-1.5">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Matched Saved Record(s)
        </p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {report.matches.slice(0, 3).map((m) => (
            <li key={m.jobId} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-foreground">{m.jobTitle}</strong> at {m.companyName} ({m.platform})
              </span>
              <span className="font-mono text-[10px]">
                {formatDate(m.checkedAt)} • {m.matchType.toUpperCase()} ({m.similarity}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
