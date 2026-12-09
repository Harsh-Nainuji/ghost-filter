'use client'

import { ShieldAlert, AlertTriangle, CheckCircle, Info, Compass } from 'lucide-react'
import type { ConfidenceMetrics, EvidenceItem } from '@/types'

interface ScoreOverviewProps {
  ghostRisk: number
  scamRisk: number
  jobQuality: number
  confidence?: ConfidenceMetrics
  evidence?: EvidenceItem[]
}

export function ScoreOverview({
  ghostRisk,
  scamRisk,
  jobQuality,
  confidence,
  evidence = [],
}: ScoreOverviewProps) {
  const ghostSignals = evidence.filter((e) => e.category === 'ghost')
  const scamSignals = evidence.filter((e) => e.category === 'scam')
  const qualitySignals = evidence.filter((e) => e.category === 'quality')

  const getInfluencers = (items: EvidenceItem[]) =>
    items
      .filter((e) => e.state === 'negative' || e.scoreImpact !== 0)
      .slice(0, 2)
      .map((e) => e.name)

  const getMissing = (items: EvidenceItem[]) =>
    items.filter((e) => e.state === 'unknown').map((e) => e.name)

  return (
    <div className="space-y-4">
      {/* Evidence Coverage Indicator (Distinct from Accuracy) */}
      {confidence && (
        <div className="rounded-xl border border-border bg-card/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              <Compass size={13} aria-hidden="true" />
              EVIDENCE COVERAGE: {confidence.score}% ({confidence.level.toUpperCase()})
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {confidence.summary}
            </p>
            {confidence.missingFields.length > 0 && (
              <p className="text-[11px] text-muted-foreground/80">
                Missing inputs (not penalized): {confidence.missingFields.join(', ')}.
              </p>
            )}
          </div>
          <div className="w-full sm:w-36 shrink-0">
            <div
              className="w-full h-2 bg-muted/60 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={confidence.score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Evidence coverage percentage"
            >
              <div
                className="h-full bg-accent rounded-full transition-all duration-300"
                style={{ width: `${confidence.score}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3 Independent Score Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Ghost Risk Card */}
        <article className="interactive-card rounded-xl border border-border bg-card/90 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground flex items-center gap-1.5">
                <GhostRiskIcon score={ghostRisk} /> GHOST RISK
              </span>
              <span className="text-[10px] font-mono text-muted-foreground/70 border border-border px-1.5 py-0.5 rounded">
                0–100
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`font-mono text-4xl font-light tracking-tight ${getScoreColor(ghostRisk, 'ghost')}`}>
                {ghostRisk}
              </span>
              <span className="font-mono text-xs text-muted-foreground/70">/ 100</span>
            </div>

            <div className="w-full h-1.5 bg-muted/60 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getBarBg(ghostRisk, 'ghost')}`}
                style={{ width: `${ghostRisk}%` }}
              />
            </div>

            <p className="text-xs font-medium text-foreground">
              {ghostRisk <= 25
                ? 'Low ghost-listing markers detected.'
                : ghostRisk < 60
                ? 'Moderate ghost-listing indicators.'
                : 'Elevated ghost-listing indicators.'}
            </p>
          </div>

          <dl className="space-y-2 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Measures</dt>
              <dd>Reposting loops, listing age, evergreen wording, and application route.</dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Key drivers</dt>
              <dd>
                {getInfluencers(ghostSignals).length > 0
                  ? getInfluencers(ghostSignals).join(', ')
                  : 'No negative ghost signals flagged.'}
              </dd>
            </div>
            {getMissing(ghostSignals).length > 0 && (
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Missing (neutral)</dt>
                <dd>{getMissing(ghostSignals).join(', ')}</dd>
              </div>
            )}
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-accent">Next step</dt>
              <dd>Check if this exact requisition appears on the employer’s careers page.</dd>
            </div>
          </dl>
        </article>

        {/* Scam Risk Card */}
        <article
          className={`interactive-card rounded-xl border p-5 flex flex-col justify-between gap-4 ${
            scamRisk > 25 ? 'border-red-500/40 bg-red-950/10' : 'border-border bg-card/90'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground flex items-center gap-1.5">
                <ShieldAlert
                  size={12}
                  className={scamRisk > 25 ? 'text-red-400' : 'text-accent'}
                  aria-hidden="true"
                />
                SCAM RISK
              </span>
              <span className="text-[10px] font-mono text-muted-foreground/70 border border-border px-1.5 py-0.5 rounded">
                0–100
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`font-mono text-4xl font-light tracking-tight ${getScoreColor(scamRisk, 'scam')}`}>
                {scamRisk}
              </span>
              <span className="font-mono text-xs text-muted-foreground/70">/ 100</span>
            </div>

            <div className="w-full h-1.5 bg-muted/60 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getBarBg(scamRisk, 'scam')}`}
                style={{ width: `${scamRisk}%` }}
              />
            </div>

            <p className="text-xs font-medium text-foreground">
              {scamRisk === 0
                ? 'No common fraud markers flagged (not a safety guarantee).'
                : scamRisk <= 35
                ? 'Mild caution: verify communication channels.'
                : 'High caution: significant scam patterns flagged.'}
            </p>
          </div>

          <dl className="space-y-2 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Measures</dt>
              <dd>Upfront fee demands, check/wire traps, premature PII requests, and chat-only channels.</dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Key drivers</dt>
              <dd>
                {getInfluencers(scamSignals).length > 0
                  ? getInfluencers(scamSignals).join(', ')
                  : 'No fraud phrases or risky chat links detected.'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-accent">Next step</dt>
              <dd>Verify recruiter domain &amp; never pay fees or send IDs before a verified offer.</dd>
            </div>
          </dl>
        </article>

        {/* Job Quality Card */}
        <article className="interactive-card rounded-xl border border-border bg-card/90 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground flex items-center gap-1.5">
                <CheckCircle size={12} className="text-teal-400" aria-hidden="true" /> JOB QUALITY
              </span>
              <span className="text-[10px] font-mono text-muted-foreground/70 border border-border px-1.5 py-0.5 rounded">
                0–100
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`font-mono text-4xl font-light tracking-tight ${getScoreColor(jobQuality, 'quality')}`}>
                {jobQuality}
              </span>
              <span className="font-mono text-xs text-muted-foreground/70">/ 100</span>
            </div>

            <div className="w-full h-1.5 bg-muted/60 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getBarBg(jobQuality, 'quality')}`}
                style={{ width: `${jobQuality}%` }}
              />
            </div>

            <p className="text-xs font-medium text-foreground">
              {jobQuality >= 75
                ? 'Detailed and well-scoped posting.'
                : jobQuality >= 45
                ? 'Moderate structural clarity.'
                : 'Low detail or vague posting.'}
            </p>
          </div>

          <dl className="space-y-2 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Measures</dt>
              <dd>Title clarity, concrete duties, explicit requirements, pay transparency, and logistics.</dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Key drivers</dt>
              <dd>
                {getInfluencers(qualitySignals).length > 0
                  ? getInfluencers(qualitySignals).join(', ')
                  : 'Supplied text depth and structure.'}
              </dd>
            </div>
            {getMissing(qualitySignals).length > 0 && (
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-wider text-foreground/80">Missing (neutral)</dt>
                <dd>{getMissing(qualitySignals).join(', ')}</dd>
              </div>
            )}
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-wider text-accent">Next step</dt>
              <dd>Ask for a clear role scope and compensation band if omitted.</dd>
            </div>
          </dl>
        </article>
      </div>
    </div>
  )
}

function GhostRiskIcon({ score }: { score: number }) {
  if (score >= 60) return <AlertTriangle size={12} className="text-red-400" aria-hidden="true" />
  if (score >= 35) return <AlertTriangle size={12} className="text-amber-400" aria-hidden="true" />
  return <Info size={12} className="text-teal-400" aria-hidden="true" />
}

function getScoreColor(score: number, type: 'ghost' | 'scam' | 'quality') {
  if (type === 'quality') {
    return score >= 70 ? 'text-teal-400' : score >= 45 ? 'text-amber-400' : 'text-red-400'
  }
  return score > 55 ? 'text-red-400' : score > 30 ? 'text-amber-400' : 'text-teal-400'
}

function getBarBg(score: number, type: 'ghost' | 'scam' | 'quality') {
  if (type === 'quality') {
    return score >= 70 ? 'bg-teal-400' : score >= 45 ? 'bg-amber-400' : 'bg-red-400'
  }
  return score > 55 ? 'bg-red-400' : score > 30 ? 'bg-amber-400' : 'bg-teal-400'
}
