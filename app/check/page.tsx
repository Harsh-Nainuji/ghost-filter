'use client'

import { useState } from 'react'
import {
  ArrowLeft,
  Save,
  Check,
  Sparkles,
  SlidersHorizontal,
  ShieldCheck,
  Building2,
} from 'lucide-react'
import Link from 'next/link'
import { Shell } from '@/components/site-shell'
import { ScoreOverview } from '@/components/score-overview'
import { EvidenceReport } from '@/components/evidence-report'
import { DuplicateAlertPanel } from '@/components/duplicate-alert-panel'
import { useTutorial } from '@/components/tutorial/tutorial-provider'
import { evaluateJobPosting } from '@/lib/algorithm'
import { getJobs, incrementChecks, saveJob } from '@/lib/storage'
import { buildJobFingerprint, detectDuplicateJob } from '@/lib/duplicate-detector'
import type { ScoreBreakdown, JobFormInput, StoredJob, DuplicateReport } from '@/types'

const initialForm: JobFormInput = {
  jobUrl: '',
  jobTitle: '',
  companyName: '',
  platform: 'linkedin',
  postingAge: 'unknown',
  salaryMentioned: 'unknown',
  applicationMethod: 'unknown',
  reposted: 'not-sure',
  companySize: 'unknown',
  description: '',
  contactInfo: '',
}

function CheckPageContent() {
  const [form, setForm] = useState<JobFormInput>(initialForm)
  const [breakdown, setBreakdown] = useState<ScoreBreakdown | null>(null)
  const [duplicateReport, setDuplicateReport] = useState<DuplicateReport | null>(null)
  const [savedJobId, setSavedJobId] = useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const { startTutorial } = useTutorial()

  const update = <K extends keyof JobFormInput>(key: K, value: JobFormInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const isFormValid =
    form.description.trim().length > 10 ||
    form.jobTitle.trim().length > 2 ||
    (form.jobUrl ? form.jobUrl.trim().length > 5 : false)

  const runAnalysis = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!isFormValid) return

    const res = evaluateJobPosting(form)
    const dupes = detectDuplicateJob(form, getJobs())
    incrementChecks()

    setBreakdown(res)
    setDuplicateReport(dupes)
    setSavedJobId(null)
  }

  const handleSave = () => {
    if (!breakdown || savedJobId) return
    const id = crypto.randomUUID()
    const job: StoredJob = {
      id,
      jobTitle: form.jobTitle.trim() || 'Analyzed Job Requisition',
      companyName: form.companyName.trim() || 'Unspecified Company',
      platform: form.platform,
      ghostRisk: breakdown.ghostRisk,
      scamRisk: breakdown.scamRisk,
      jobQuality: breakdown.jobQuality,
      verdict: breakdown.verdict,
      evidence: breakdown.allEvidence,
      status: 'saved',
      checkedAt: new Date().toISOString(),
      formInput: form,
      url: form.jobUrl?.trim() || undefined,
      fingerprint: buildJobFingerprint(form),
      confidenceScore: breakdown.confidence.score,
    }
    saveJob(job)
    setSavedJobId(id)
  }

  const companyCheckHref = savedJobId
    ? `/company-check?jobId=${encodeURIComponent(savedJobId)}`
    : `/company-check?company=${encodeURIComponent(form.companyName.trim() || 'Unspecified Company')}&title=${encodeURIComponent(form.jobTitle.trim())}`

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={12} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        <button
          type="button"
          onClick={startTutorial}
          className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase border border-border bg-card/60 px-3 py-1.5 rounded text-accent hover:border-accent/40 transition-colors"
        >
          <Sparkles size={12} aria-hidden="true" />
          <span>PRODUCT WALKTHROUGH</span>
        </button>
      </div>

      <div data-tutorial="welcome" className="mb-8 border-b border-border pb-6">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-2">
          <ShieldCheck size={14} aria-hidden="true" /> GHOSTFILTER ENGINE V2.0
        </div>
        <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
          Job Posting Risk &amp; Quality Scan
        </h1>
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-2xl">
          Paste the job description and any available details below. All checks run deterministically in your browser with zero penalty for unspecified fields.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] items-start">
        {/* Form Input Section */}
        <form
          onSubmit={runAnalysis}
          className="interactive-card rounded-xl border border-border bg-card p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div data-tutorial="job-description">
            <label
              htmlFor="job-description-input"
              className="block text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2"
            >
              Paste Job Description <span className="text-accent">*</span>
            </label>
            <textarea
              id="job-description-input"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Paste full job description text here. GhostFilter checks duties, qualifications, salary ranges, evergreen wording, and scam patterns locally..."
              className="field min-h-44 resize-y text-xs leading-relaxed"
            />
          </div>

          <div data-tutorial="job-url">
            <label
              htmlFor="job-url-input"
              className="block text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
            >
              Job Posting URL (Optional)
            </label>
            <p id="job-url-hint" className="text-[11px] text-muted-foreground mb-2">
              Inspected locally for ATS/domain structure and saved for reference. GhostFilter never fetches external URLs.
            </p>
            <input
              id="job-url-input"
              type="url"
              aria-describedby="job-url-hint"
              value={form.jobUrl || ''}
              onChange={(e) => update('jobUrl', e.target.value)}
              placeholder="https://boards.greenhouse.io/..."
              className="field text-xs"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="job-title-input"
                className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
              >
                Job Title
              </label>
              <input
                id="job-title-input"
                value={form.jobTitle}
                onChange={(e) => update('jobTitle', e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="field text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="company-name-input"
                className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
              >
                Company Name
              </label>
              <input
                id="company-name-input"
                value={form.companyName}
                onChange={(e) => update('companyName', e.target.value)}
                placeholder="e.g. Acme Corp"
                className="field text-xs"
              />
            </div>
          </div>

          {/* Supporting Metadata */}
          <div className="border-t border-border/60 pt-4">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors min-h-[32px]"
            >
              <SlidersHorizontal size={12} aria-hidden="true" />
              <span>
                {showAdvanced ? 'HIDE SUPPORTING METADATA' : 'ADD SUPPORTING METADATA (OPTIONAL)'}
              </span>
            </button>

            {showAdvanced && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 pt-2 animate-fade-in-scale">
                <div>
                  <label
                    htmlFor="platform-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Posting Platform
                  </label>
                  <select
                    id="platform-select"
                    value={form.platform}
                    onChange={(e) => update('platform', e.target.value as JobFormInput['platform'])}
                    className="field text-xs"
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="indeed">Indeed</option>
                    <option value="naukri">Naukri</option>
                    <option value="company-website">Company Website</option>
                    <option value="other">Other Platform</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="posting-age-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Posting Age
                  </label>
                  <select
                    id="posting-age-select"
                    value={form.postingAge}
                    onChange={(e) => update('postingAge', e.target.value as JobFormInput['postingAge'])}
                    className="field text-xs"
                  >
                    <option value="unknown">Unknown / Not Sure (0 penalty)</option>
                    <option value="today">Posted Today</option>
                    <option value="this-week">Posted This Week</option>
                    <option value="two-to-four-weeks">2 to 4 Weeks Ago</option>
                    <option value="one-to-two-months">1 to 2 Months Ago</option>
                    <option value="over-two-months">Over 2 Months Ago (60–90 days)</option>
                    <option value="three-months-plus">Over 3 Months Ago (90+ days)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="salary-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Is Salary Disclosed?
                  </label>
                  <select
                    id="salary-select"
                    value={form.salaryMentioned}
                    onChange={(e) =>
                      update('salaryMentioned', e.target.value as JobFormInput['salaryMentioned'])
                    }
                    className="field text-xs"
                  >
                    <option value="unknown">Unspecified (0 penalty)</option>
                    <option value="yes">Yes — Salary Mentioned</option>
                    <option value="no">No — Salary Omitted</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="application-method-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    How to Apply
                  </label>
                  <select
                    id="application-method-select"
                    value={form.applicationMethod}
                    onChange={(e) =>
                      update(
                        'applicationMethod',
                        e.target.value as JobFormInput['applicationMethod']
                      )
                    }
                    className="field text-xs"
                  >
                    <option value="unknown">Unknown (0 penalty)</option>
                    <option value="company-careers-page">Company Careers Page</option>
                    <option value="external-ats">External ATS (Greenhouse, Lever, Workday…)</option>
                    <option value="easy-apply">Easy Apply / One-Click</option>
                    <option value="email-only">Email Only</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="telegram">Telegram</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reposted-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Is This Reposted?
                  </label>
                  <select
                    id="reposted-select"
                    value={form.reposted}
                    onChange={(e) => update('reposted', e.target.value as JobFormInput['reposted'])}
                    className="field text-xs"
                  >
                    <option value="not-sure">Unsure / Unverified (0 penalty)</option>
                    <option value="no">No — Original Post</option>
                    <option value="yes">Yes — Reposted Once</option>
                    <option value="persistent">Yes — Repeatedly Reposted</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="company-size-select"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Company Size
                  </label>
                  <select
                    id="company-size-select"
                    value={form.companySize}
                    onChange={(e) =>
                      update('companySize', e.target.value as JobFormInput['companySize'])
                    }
                    className="field text-xs"
                  >
                    <option value="unknown">Unknown / Unverified (0 penalty)</option>
                    <option value="1-10">1–10 Employees</option>
                    <option value="11-50">11–50 Employees</option>
                    <option value="51-200">51–200 Employees</option>
                    <option value="201-1000">201–1,000 Employees</option>
                    <option value="1000+">1,000+ Employees</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-info-input"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1.5"
                  >
                    Recruiter / Contact Info (Optional)
                  </label>
                  <input
                    id="contact-info-input"
                    value={form.contactInfo || ''}
                    onChange={(e) => update('contactInfo', e.target.value)}
                    placeholder="e.g. recruiter@company.com or Telegram handle"
                    className="field text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div data-tutorial="analyze" className="space-y-2">
            <button
              type="submit"
              disabled={!isFormValid}
              className="btn-hover-lift w-full min-h-[48px] rounded-lg px-4 py-3.5 font-mono text-xs font-bold tracking-[0.2em] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>RUN DIAGNOSTIC SCAN</span>
            </button>
            {!isFormValid && (
              <p className="text-[11px] text-muted-foreground text-center">
                Enter at least a job description (&gt;10 characters), job title, or URL to analyze.
              </p>
            )}
          </div>
        </form>

        {/* Results Output Section */}
        {breakdown ? (
          <section aria-live="polite" className="animate-fade-in-scale space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                EVALUATION COMPLETE // DETERMINISTIC V2 OUTPUT
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={companyCheckHref}
                  className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider min-h-[36px] px-3 rounded border border-border bg-card hover:border-accent text-foreground transition-colors"
                >
                  <Building2 size={13} className="text-accent" aria-hidden="true" />
                  <span>VERIFY COMPANY</span>
                </Link>

                <button
                  type="button"
                  data-tutorial="history"
                  onClick={handleSave}
                  disabled={Boolean(savedJobId)}
                  className={`flex items-center gap-1.5 font-mono text-[10px] tracking-widest transition-colors min-h-[36px] px-3 rounded border ${
                    savedJobId
                      ? 'text-teal-400 border-teal-500/40 bg-teal-400/10'
                      : 'text-accent border-accent/40 hover:bg-accent/10'
                  }`}
                >
                  {savedJobId ? <Check size={13} aria-hidden="true" /> : <Save size={13} aria-hidden="true" />}
                  <span>{savedJobId ? 'SAVED TO HISTORY' : 'SAVE TO HISTORY'}</span>
                </button>
              </div>
            </div>

            {duplicateReport?.hasMatches && <DuplicateAlertPanel report={duplicateReport} />}

            <div data-tutorial="risk-score">
              <ScoreOverview
                ghostRisk={breakdown.ghostRisk}
                scamRisk={breakdown.scamRisk}
                jobQuality={breakdown.jobQuality}
                confidence={breakdown.confidence}
                evidence={breakdown.allEvidence}
              />
            </div>

            <div data-tutorial="evidence">
              <EvidenceReport breakdown={breakdown} />
            </div>
          </section>
        ) : (
          <section className="flex min-h-[440px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center bg-card/30">
            <div data-tutorial="risk-score" className="w-full max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-mono text-sm text-accent">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <p className="font-mono text-xs uppercase tracking-[0.15em] text-foreground">
                GHOSTFILTER V2 ENGINE READY
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                Paste the job description on the left and run a scan to compute Ghost Risk, Scam Risk, Job Quality, Evidence Coverage, and duplicate history matches.
              </p>

              <div data-tutorial="evidence" className="grid grid-cols-3 gap-2 font-mono text-[10px] pt-2">
                <div className="p-2.5 rounded border border-amber-500/30 bg-amber-950/20 text-amber-400">
                  GHOST RISK
                </div>
                <div className="p-2.5 rounded border border-red-500/30 bg-red-950/20 text-red-400">
                  SCAM RISK
                </div>
                <div className="p-2.5 rounded border border-teal-500/30 bg-teal-950/20 text-teal-400">
                  JOB QUALITY
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

export default function CheckPage() {
  return (
    <Shell>
      <CheckPageContent />
    </Shell>
  )
}
