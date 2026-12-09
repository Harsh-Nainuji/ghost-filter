'use client'

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { Shell } from '@/components/site-shell'
import {
  CHECKLIST_TEMPLATES,
  createCompanyChecklist,
  isSafeHttpUrl,
  summarizeChecklist,
} from '@/lib/company-checklist'
import {
  deleteCompanyCheck,
  getCompanyCheckById,
  getCompanyCheckForJob,
  getCompanyChecks,
  getJobs,
  saveCompanyCheck,
} from '@/lib/storage'
import type {
  CompanyCheckItemStatus,
  CompanyVerificationRecord,
  StoredJob,
} from '@/types'
import { formatDate } from '@/types'

const STATUS_CHOICES: { value: CompanyCheckItemStatus; label: string }[] = [
  { value: 'verified', label: 'Verified' },
  { value: 'suspicious', label: 'Suspicious' },
  { value: 'unknown', label: 'Unknown' },
  { value: 'not-applicable', label: 'Not applicable' },
]

function CompanyCheckInner() {
  const searchParams = useSearchParams()
  const jobIdParam = searchParams.get('jobId')
  const companyParam = searchParams.get('company')
  const titleParam = searchParams.get('title')

  const [records, setRecords] = useState<CompanyVerificationRecord[]>([])
  const [savedJobs, setSavedJobs] = useState<StoredJob[]>([])
  const [activeRecord, setActiveRecord] = useState<CompanyVerificationRecord | null>(null)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)

  const refreshRecords = () => {
    const all = getCompanyChecks()
    setRecords(all)
    return all
  }

  useEffect(() => {
    const loadedRecords = refreshRecords()
    const loadedJobs = getJobs()
    setSavedJobs(loadedJobs)

    if (jobIdParam) {
      const existingForJob = getCompanyCheckForJob(jobIdParam)
      if (existingForJob) {
        setActiveRecord(existingForJob)
      } else {
        const matchedJob = loadedJobs.find((j) => j.id === jobIdParam)
        const draft = createCompanyChecklist(matchedJob?.companyName || 'Unspecified Company', {
          jobId: jobIdParam,
          jobTitle: matchedJob?.jobTitle,
          initialUrl: matchedJob?.url,
        })
        setActiveRecord(draft)
      }
    } else if (companyParam) {
      const draft = createCompanyChecklist(companyParam, {
        jobTitle: titleParam || undefined,
      })
      setActiveRecord(draft)
    } else if (loadedRecords.length > 0) {
      setActiveRecord(loadedRecords[0])
    }

    setMounted(true)
  }, [jobIdParam, companyParam, titleParam])

  useEffect(() => {
    const dialog = deleteDialogRef.current
    if (!dialog) return
    if (deletingId && !dialog.open) dialog.showModal()
    if (!deletingId && dialog.open) dialog.close()
  }, [deletingId])

  const summary = useMemo(
    () => (activeRecord ? summarizeChecklist(activeRecord) : null),
    [activeRecord]
  )

  const handleStartNew = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCompanyName.trim()) return
    const draft = createCompanyChecklist(newCompanyName.trim())
    setActiveRecord(draft)
    setNewCompanyName('')
    setSaveMessage(null)
  }

  const updateItem = (
    itemId: string,
    patch: Partial<{ status: CompanyCheckItemStatus; url: string; notes: string }>
  ) => {
    if (!activeRecord) return
    setSaveMessage(null)
    setActiveRecord({
      ...activeRecord,
      items: activeRecord.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      ),
    })
  }

  const handleSave = () => {
    if (!activeRecord) return
    saveCompanyCheck(activeRecord)
    const updatedList = refreshRecords()
    const persisted = updatedList.find((r) => r.id === activeRecord.id) || activeRecord
    setActiveRecord(persisted)
    setSaveMessage('Verification progress saved locally in this browser.')
  }

  const handleSelectRecord = (id: string) => {
    const found = getCompanyCheckById(id)
    if (found) {
      setActiveRecord(found)
      setSaveMessage(null)
    }
  }

  const confirmDelete = () => {
    if (!deletingId) return
    deleteCompanyCheck(deletingId)
    const remaining = refreshRecords()
    if (activeRecord?.id === deletingId) {
      setActiveRecord(remaining[0] || null)
    }
    setDeletingId(null)
    setSaveMessage(null)
  }

  if (!mounted) return null

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={12} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        {savedJobs.length > 0 && (
          <Link
            href="/history"
            className="font-mono text-[10px] uppercase tracking-wider text-accent hover:underline"
          >
            OPEN APPLICATION HISTORY
          </Link>
        )}
      </div>

      <div className="border-b border-border pb-6 space-y-2">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          <Building2 size={14} aria-hidden="true" /> USER-ASSISTED COMPANY VERIFICATION
        </div>
        <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
          Company Verification Checklist
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Manually investigate an employer’s domain, careers portal, recruiter identity, and payment safety before sharing sensitive details. GhostFilter does not automatically visit external URLs or verify companies for you.
        </p>
      </div>

      {/* Prominent Caution Banner */}
      <div
        role="note"
        aria-label="Verification limitations"
        className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 flex items-start gap-3 text-xs leading-relaxed text-amber-200/90"
      >
        <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>Self-guided checklist only:</strong> Marking items as &ldquo;Verified&rdquo; records your personal research notes and does not make a company officially verified. HTTPS certificates, a polished website, or a company-looking email address alone do not guarantee legitimacy.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.45fr] items-start">
        {/* Sidebar: New Checklist + Saved Checklists */}
        <aside className="space-y-6">
          <form
            onSubmit={handleStartNew}
            className="interactive-card rounded-xl border border-border bg-card p-5 space-y-3"
          >
            <label
              htmlFor="new-company-name"
              className="block font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
            >
              Start New Company Check
            </label>
            <div className="flex gap-2">
              <input
                id="new-company-name"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
                placeholder="Enter company name..."
                className="field text-xs flex-1"
              />
              <button
                type="submit"
                disabled={!newCompanyName.trim()}
                className="btn-hover-lift px-3.5 rounded-md font-mono text-xs font-bold flex items-center gap-1 disabled:opacity-50"
              >
                <Plus size={14} aria-hidden="true" /> NEW
              </button>
            </div>
          </form>

          <section className="interactive-card rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Saved Checklists ({records.length})
            </h2>

            {records.length === 0 ? (
              <p className="text-xs text-muted-foreground leading-relaxed py-2">
                No saved checklists yet. Start one above or open one from any job in your{' '}
                <Link href="/history" className="text-accent hover:underline">
                  History
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-2">
                {records.map((rec) => {
                  const s = summarizeChecklist(rec)
                  const isCurrent = activeRecord?.id === rec.id
                  return (
                    <li key={rec.id}>
                      <div
                        className={`rounded-lg border p-3 transition-colors flex items-start justify-between gap-2 ${
                          isCurrent
                            ? 'border-accent/60 bg-accent/10'
                            : 'border-border/70 bg-background/50 hover:border-border'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectRecord(rec.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <p className="font-medium text-xs text-foreground truncate">
                            {rec.companyName}
                          </p>
                          {rec.jobTitle && (
                            <p className="text-[11px] text-muted-foreground truncate">
                              {rec.jobTitle}
                            </p>
                          )}
                          <p className="font-mono text-[10px] text-muted-foreground mt-1">
                            {s.verified} verified • {s.suspicious} suspicious • {formatDate(rec.updatedAt)}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingId(rec.id)}
                          aria-label={`Delete checklist for ${rec.companyName}`}
                          className="text-muted-foreground hover:text-red-400 p-1 rounded shrink-0"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </aside>

        {/* Active Checklist Workspace */}
        <section className="space-y-6">
          {!activeRecord ? (
            <div className="rounded-xl border border-dashed border-border bg-card/30 p-10 text-center space-y-3">
              <Building2 className="mx-auto text-accent" size={24} aria-hidden="true" />
              <h2 className="font-mono text-xs uppercase tracking-widest text-foreground">
                SELECT OR START A COMPANY CHECKLIST
              </h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                Enter an employer name on the left or click the Company Check icon on any saved job in History to start tracking verification checks.
              </p>
            </div>
          ) : (
            <div className="interactive-card rounded-xl border border-border bg-card p-5 sm:p-7 space-y-6">
              {/* Checklist Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <label
                    htmlFor="active-company-name"
                    className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
                  >
                    Company Being Investigated
                  </label>
                  <input
                    id="active-company-name"
                    value={activeRecord.companyName}
                    onChange={(e) => {
                      setSaveMessage(null)
                      setActiveRecord({ ...activeRecord, companyName: e.target.value })
                    }}
                    className="field text-sm font-semibold"
                  />
                  {activeRecord.jobTitle && (
                    <p className="text-xs text-muted-foreground pt-1">
                      Linked role: <strong className="text-foreground">{activeRecord.jobTitle}</strong>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="btn-hover-lift inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 font-mono text-xs font-bold"
                  >
                    <Save size={13} aria-hidden="true" /> SAVE PROGRESS
                  </button>
                </div>
              </div>

              {saveMessage && (
                <div
                  role="status"
                  className="rounded-lg border border-teal-500/40 bg-teal-950/20 px-4 py-2.5 text-xs text-teal-300 flex items-center gap-2"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{saveMessage}</span>
                </div>
              )}

              {/* Summary Strip */}
              {summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-[10px]">
                  <div className="rounded-lg border border-teal-500/30 bg-teal-950/15 p-3">
                    <span className="text-teal-400">VERIFIED</span>
                    <p className="text-lg text-foreground mt-0.5">{summary.verified}</p>
                  </div>
                  <div className="rounded-lg border border-red-500/30 bg-red-950/15 p-3">
                    <span className="text-red-400">SUSPICIOUS</span>
                    <p className="text-lg text-foreground mt-0.5">{summary.suspicious}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-3">
                    <span className="text-muted-foreground">UNKNOWN</span>
                    <p className="text-lg text-foreground mt-0.5">{summary.unknown}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-3">
                    <span className="text-muted-foreground">N/A</span>
                    <p className="text-lg text-foreground mt-0.5">{summary.notApplicable}</p>
                  </div>
                </div>
              )}

              {/* 8 Checklist Items */}
              <div className="space-y-4">
                {activeRecord.items.map((item, idx) => {
                  const template = CHECKLIST_TEMPLATES.find((t) => t.id === item.id)
                  const safeUrl = isSafeHttpUrl(item.url)

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 space-y-3 transition-colors ${
                        item.status === 'verified'
                          ? 'border-teal-500/30 bg-teal-950/10'
                          : item.status === 'suspicious'
                          ? 'border-red-500/40 bg-red-950/15'
                          : 'border-border bg-background/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 flex-1 min-w-[220px]">
                          <div className="flex items-center gap-2">
                            {item.status === 'verified' ? (
                              <CheckCircle2 size={14} className="text-teal-400 shrink-0" aria-hidden="true" />
                            ) : item.status === 'suspicious' ? (
                              <ShieldAlert size={14} className="text-red-400 shrink-0" aria-hidden="true" />
                            ) : (
                              <HelpCircle size={14} className="text-muted-foreground shrink-0" aria-hidden="true" />
                            )}
                            <h3 className="font-semibold text-sm text-foreground">
                              {idx + 1}. {item.label}
                            </h3>
                          </div>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                          {template?.guidance && (
                            <p className="text-[11px] text-muted-foreground/80 leading-relaxed">
                              {template.guidance}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          <label htmlFor={`status-${item.id}`} className="visually-hidden">
                            Status for {item.label}
                          </label>
                          <select
                            id={`status-${item.id}`}
                            value={item.status}
                            onChange={(e) =>
                              updateItem(item.id, {
                                status: e.target.value as CompanyCheckItemStatus,
                              })
                            }
                            className="field min-h-[38px] text-xs font-mono uppercase tracking-wider"
                          >
                            {STATUS_CHOICES.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`url-${item.id}`}
                            className="block font-mono text-[10px] uppercase text-muted-foreground mb-1"
                          >
                            Reference URL (Optional)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              id={`url-${item.id}`}
                              type="url"
                              value={item.url || ''}
                              onChange={(e) => updateItem(item.id, { url: e.target.value })}
                              placeholder="https://..."
                              className="field min-h-[38px] text-xs flex-1"
                            />
                            {safeUrl && (
                              <a
                                href={item.url?.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open reference URL for ${item.label} in new tab`}
                                className="inline-flex items-center justify-center rounded border border-border bg-card px-2.5 text-accent hover:border-accent"
                                title="Open URL manually in new tab"
                              >
                                <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`notes-${item.id}`}
                            className="block font-mono text-[10px] uppercase text-muted-foreground mb-1"
                          >
                            Verification Notes
                          </label>
                          <input
                            id={`notes-${item.id}`}
                            value={item.notes || ''}
                            onChange={(e) => updateItem(item.id, { notes: e.target.value })}
                            placeholder="What did you observe?"
                            className="field min-h-[38px] text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Overall Notes */}
              <div className="border-t border-border pt-4 space-y-2">
                <label
                  htmlFor="overall-company-notes"
                  className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
                >
                  Overall Investigation Notes
                </label>
                <textarea
                  id="overall-company-notes"
                  value={activeRecord.overallNotes || ''}
                  onChange={(e) => {
                    setSaveMessage(null)
                    setActiveRecord({ ...activeRecord, overallNotes: e.target.value })
                  }}
                  placeholder="Summarize your findings before applying or interviewing..."
                  className="field min-h-24 text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  className="btn-hover-lift inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 font-mono text-xs font-bold"
                >
                  <Save size={13} aria-hidden="true" /> SAVE PROGRESS
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Native Delete Checklist Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-checklist-title"
        onClose={() => setDeletingId(null)}
        className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
      >
        <div className="space-y-4">
          <h1 id="delete-checklist-title" className="font-mono text-xs uppercase tracking-widest text-red-400 font-semibold">
            Delete Company Checklist?
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Remove this company verification checklist from local browser storage? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeletingId(null)}
              className="px-3 py-2 font-mono text-xs rounded border border-border"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="px-4 py-2 font-mono text-xs font-bold rounded border border-red-500/40 bg-red-500/15 text-red-300"
            >
              DELETE
            </button>
          </div>
        </div>
      </dialog>
    </main>
  )
}

export default function CompanyCheckPage() {
  return (
    <Shell>
      <Suspense
        fallback={
          <main className="mx-auto max-w-6xl px-4 py-16 font-mono text-xs text-muted-foreground">
            Loading verification checklist...
          </main>
        }
      >
        <CompanyCheckInner />
      </Suspense>
    </Shell>
  )
}
