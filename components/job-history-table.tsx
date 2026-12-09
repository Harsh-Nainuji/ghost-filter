'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { DuplicateReport, JobStatus, StoredJob } from '@/types'
import { formatDate } from '@/types'
import { updateJobStatus, updateJobNotes, deleteJob } from '@/lib/storage'
import {
  Trash2,
  FileText,
  Edit3,
  X,
  Check,
  Building2,
  CopyCheck,
} from 'lucide-react'

const STATUS_OPTIONS: { value: JobStatus; label: string }[] = [
  { value: 'saved', label: 'Saved' },
  { value: 'applied', label: 'Applied' },
  { value: 'recruiter-contacted', label: 'Recruiter Contacted' },
  { value: 'interview', label: 'Interview' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'no-response', label: 'No Response' },
  { value: 'position-closed', label: 'Position Closed' },
  { value: 'job-disappeared', label: 'Job Disappeared' },
  { value: 'suspected-scam', label: 'Suspected Scam' },
  { value: 'hired', label: 'Successfully Hired' },
  { value: 'other', label: 'Other' },
]

export function JobHistoryTable({
  jobs,
  duplicateMap = {},
  onChange,
}: {
  jobs: StoredJob[]
  duplicateMap?: Record<string, DuplicateReport>
  onChange: () => void
}) {
  const [editingJob, setEditingJob] = useState<StoredJob | null>(null)
  const [notesText, setNotesText] = useState('')
  const [deletingJob, setDeletingJob] = useState<StoredJob | null>(null)
  const [duplicatePreview, setDuplicatePreview] = useState<{
    job: StoredJob
    report: DuplicateReport
  } | null>(null)

  const notesDialogRef = useRef<HTMLDialogElement>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const duplicateDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = notesDialogRef.current
    if (!dialog) return
    if (editingJob && !dialog.open) dialog.showModal()
    if (!editingJob && dialog.open) dialog.close()
  }, [editingJob])

  useEffect(() => {
    const dialog = deleteDialogRef.current
    if (!dialog) return
    if (deletingJob && !dialog.open) dialog.showModal()
    if (!deletingJob && dialog.open) dialog.close()
  }, [deletingJob])

  useEffect(() => {
    const dialog = duplicateDialogRef.current
    if (!dialog) return
    if (duplicatePreview && !dialog.open) dialog.showModal()
    if (!duplicatePreview && dialog.open) dialog.close()
  }, [duplicatePreview])

  const handleStatus = (id: string, status: JobStatus) => {
    updateJobStatus(id, status)
    onChange()
  }

  const openNotes = (job: StoredJob) => {
    setEditingJob(job)
    setNotesText(job.notes || '')
  }

  const saveNotes = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingJob) {
      updateJobNotes(editingJob.id, notesText)
      setEditingJob(null)
      onChange()
    }
  }

  const confirmDelete = () => {
    if (deletingJob) {
      deleteJob(deletingJob.id)
      setDeletingJob(null)
      onChange()
    }
  }

  return (
    <div className="space-y-4">
      {/* Mobile Stacked View */}
      <div className="md:hidden space-y-3">
        {jobs.map((job) => {
          const ghostRisk = job.ghostRisk ?? job.totalScore ?? 0
          const scamRisk = job.scamRisk ?? 0
          const jobQuality = job.jobQuality ?? 50
          const dupReport = duplicateMap[job.id]

          return (
            <article
              key={job.id}
              className="interactive-card rounded-lg border border-border bg-card p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm leading-tight text-foreground">
                    {job.jobTitle}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{job.companyName}</p>
                </div>

                <span className="font-mono text-[9px] px-2 py-0.5 rounded border border-border/60 bg-background text-muted-foreground shrink-0">
                  {formatDate(job.checkedAt)}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap font-mono text-[10px]">
                <span
                  className={`px-2 py-0.5 rounded border ${
                    ghostRisk > 50
                      ? 'border-amber-400/30 text-amber-400 bg-amber-400/10'
                      : 'border-teal-400/30 text-teal-400 bg-teal-400/10'
                  }`}
                >
                  GHOST: {ghostRisk}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border ${
                    scamRisk > 25
                      ? 'border-red-400/30 text-red-400 bg-red-400/10'
                      : 'border-border text-muted-foreground bg-muted/20'
                  }`}
                >
                  SCAM: {scamRisk}
                </span>
                <span className="px-2 py-0.5 rounded border border-border text-muted-foreground bg-muted/20">
                  QUALITY: {jobQuality}
                </span>
                {dupReport?.hasMatches && (
                  <button
                    type="button"
                    onClick={() => setDuplicatePreview({ job, report: dupReport })}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/40 bg-amber-400/10 text-amber-300"
                  >
                    <CopyCheck size={10} aria-hidden="true" />
                    REPEATED ({dupReport.matchCount})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                <select
                  aria-label={`Application status for ${job.jobTitle}`}
                  value={job.status}
                  onChange={(e) => handleStatus(job.id, e.target.value as JobStatus)}
                  className="bg-background border border-border text-[10px] font-mono tracking-wider uppercase p-1.5 rounded outline-none focus:border-accent min-h-[36px]"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/company-check?jobId=${encodeURIComponent(job.id)}`}
                    className="text-muted-foreground hover:text-accent p-2 transition-colors rounded border border-border/60"
                    aria-label={`Verify company for ${job.jobTitle}`}
                    title="Company Verification Checklist"
                  >
                    <Building2 size={14} aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => openNotes(job)}
                    className="text-muted-foreground hover:text-accent p-2 transition-colors rounded border border-border/60"
                    aria-label={`Edit notes for ${job.jobTitle}`}
                    title="Edit Notes"
                  >
                    <FileText size={14} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingJob(job)}
                    className="text-muted-foreground hover:text-red-400 p-2 transition-colors rounded border border-border/60"
                    aria-label={`Delete ${job.jobTitle}`}
                    title="Delete record"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Desktop Dataset Table View */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="history-table-caption"
        className="hidden md:block overflow-x-auto rounded-lg border border-border bg-card"
      >
        <table className="w-full text-left text-sm whitespace-nowrap">
          <caption id="history-table-caption" className="visually-hidden">
            Saved job posting evaluations and application outcomes
          </caption>
          <thead className="border-b border-border bg-background/60">
            <tr>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Job &amp; Company
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Ghost Risk
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Scam Risk
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Quality
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Outcome Status
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal">
                Date Scanned
              </th>
              <th scope="col" className="p-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-normal text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {jobs.map((job) => {
              const ghostRisk = job.ghostRisk ?? job.totalScore ?? 0
              const scamRisk = job.scamRisk ?? 0
              const jobQuality = job.jobQuality ?? 50
              const dupReport = duplicateMap[job.id]

              return (
                <tr key={job.id} className="hover:bg-muted/15 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{job.jobTitle}</span>
                      {dupReport?.hasMatches && (
                        <button
                          type="button"
                          onClick={() => setDuplicatePreview({ job, report: dupReport })}
                          className="inline-flex items-center gap-1 font-mono text-[9px] px-1.5 py-0.5 rounded border border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20"
                          title="View repeated posting matches"
                        >
                          <CopyCheck size={10} aria-hidden="true" />
                          REPEATED ({dupReport.matchCount})
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {job.companyName} • <span className="capitalize">{job.platform}</span>
                    </div>
                  </td>

                  <td className="p-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded border ${
                        ghostRisk > 50
                          ? 'border-amber-400/30 text-amber-400 bg-amber-400/10'
                          : 'border-teal-400/30 text-teal-400 bg-teal-400/10'
                      }`}
                    >
                      {ghostRisk} / 100
                    </span>
                  </td>

                  <td className="p-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded border ${
                        scamRisk > 25
                          ? 'border-red-400/30 text-red-400 bg-red-400/10'
                          : 'border-border text-muted-foreground bg-muted/20'
                      }`}
                    >
                      {scamRisk} / 100
                    </span>
                  </td>

                  <td className="p-4">
                    <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded border border-border text-muted-foreground bg-muted/20">
                      {jobQuality} / 100
                    </span>
                  </td>

                  <td className="p-4">
                    <select
                      aria-label={`Application status for ${job.jobTitle}`}
                      value={job.status}
                      onChange={(e) => handleStatus(job.id, e.target.value as JobStatus)}
                      className="bg-background border border-border text-[10px] font-mono tracking-wider uppercase p-1.5 rounded outline-none focus:border-accent min-h-[34px]"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="p-4 text-muted-foreground font-mono text-[10px] tracking-widest">
                    {formatDate(job.checkedAt)}
                  </td>

                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/company-check?jobId=${encodeURIComponent(job.id)}`}
                        className={`p-1.5 rounded border transition-colors ${
                          job.companyVerificationId
                            ? 'border-accent/40 text-accent bg-accent/10'
                            : 'border-border/60 text-muted-foreground hover:text-accent'
                        }`}
                        aria-label={`Verify company for ${job.jobTitle}`}
                        title={
                          job.companyVerificationId
                            ? 'Open saved company verification checklist'
                            : 'Start company verification checklist'
                        }
                      >
                        <Building2 size={14} aria-hidden="true" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => openNotes(job)}
                        className="text-muted-foreground hover:text-accent p-1.5 rounded border border-border/60 transition-colors"
                        aria-label={`Notes for ${job.jobTitle}`}
                        title="Edit Notes"
                      >
                        <FileText size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingJob(job)}
                        className="text-muted-foreground hover:text-red-400 p-1.5 rounded border border-border/60 transition-colors"
                        aria-label={`Delete ${job.jobTitle}`}
                        title="Delete record"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Native Notes Dialog */}
      <dialog
        ref={notesDialogRef}
        aria-labelledby="notes-dialog-title"
        onClose={() => setEditingJob(null)}
        className="m-auto w-[calc(100vw-2rem)] max-w-md rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
      >
        {editingJob && (
          <form onSubmit={saveNotes} className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h1
                id="notes-dialog-title"
                className="font-mono text-xs uppercase tracking-widest text-accent font-semibold flex items-center gap-1.5"
              >
                <Edit3 size={14} aria-hidden="true" /> APPLICATION NOTES
              </h1>
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                aria-label="Close notes dialog"
                className="text-muted-foreground hover:text-foreground p-1 rounded"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              {editingJob.jobTitle} — {editingJob.companyName}
            </p>

            <div>
              <label htmlFor="job-notes-textarea" className="visually-hidden">
                Application notes
              </label>
              <textarea
                id="job-notes-textarea"
                autoFocus
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Add recruiter contact names, interview dates, follow-up reminders, or notes..."
                className="field min-h-28 text-xs leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="px-3 py-2 font-mono text-xs text-muted-foreground hover:text-foreground rounded border border-border"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="btn-hover-lift px-4 py-2 rounded font-mono text-xs font-bold flex items-center gap-1"
              >
                <Check size={12} aria-hidden="true" /> SAVE NOTES
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Native Delete Confirmation Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-dialog-title"
        onClose={() => setDeletingJob(null)}
        className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
      >
        {deletingJob && (
          <div className="space-y-4">
            <h1
              id="delete-dialog-title"
              className="font-mono text-xs uppercase tracking-widest text-red-400 font-semibold"
            >
              Delete Saved Job Record?
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Remove <strong className="text-foreground">{deletingJob.jobTitle}</strong> at{' '}
              {deletingJob.companyName} from local browser storage? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeletingJob(null)}
                className="px-3 py-2 font-mono text-xs text-foreground border border-border rounded hover:bg-muted/30"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded border border-red-500/40 bg-red-500/15 text-red-300 font-mono text-xs font-bold hover:bg-red-500/25"
              >
                DELETE
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Native Duplicate Comparison Dialog */}
      <dialog
        ref={duplicateDialogRef}
        aria-labelledby="duplicate-dialog-title"
        onClose={() => setDuplicatePreview(null)}
        className="m-auto w-[calc(100vw-2rem)] max-w-lg rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
      >
        {duplicatePreview && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h1
                id="duplicate-dialog-title"
                className="font-mono text-xs uppercase tracking-widest text-amber-300 font-semibold flex items-center gap-1.5"
              >
                <CopyCheck size={14} aria-hidden="true" /> REPEATED POSTING MATCHES
              </h1>
              <button
                type="button"
                onClick={() => setDuplicatePreview(null)}
                aria-label="Close duplicate comparison"
                className="text-muted-foreground hover:text-foreground p-1 rounded"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {duplicatePreview.report.advisory}
            </p>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded border border-border bg-background/50 p-2.5">
                <span className="font-mono text-[9px] uppercase text-muted-foreground">Matches</span>
                <p className="font-mono text-sm mt-0.5">{duplicatePreview.report.matchCount}</p>
              </div>
              <div className="rounded border border-border bg-background/50 p-2.5">
                <span className="font-mono text-[9px] uppercase text-muted-foreground">First Seen</span>
                <p className="font-mono text-[11px] mt-0.5">
                  {duplicatePreview.report.firstDetectedAt
                    ? formatDate(duplicatePreview.report.firstDetectedAt)
                    : '—'}
                </p>
              </div>
              <div className="rounded border border-border bg-background/50 p-2.5">
                <span className="font-mono text-[9px] uppercase text-muted-foreground">Similarity</span>
                <p className="font-mono text-sm mt-0.5">
                  {duplicatePreview.report.highestSimilarity}%
                </p>
              </div>
            </div>

            {duplicatePreview.report.changedFields.length > 0 && (
              <div className="text-xs space-y-1">
                <p className="font-mono text-[10px] uppercase text-muted-foreground">
                  Changed Fields Across Scans
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {duplicatePreview.report.changedFields.map((f) => (
                    <span
                      key={f}
                      className="font-mono text-[10px] px-2 py-0.5 rounded border border-border bg-background"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <ul className="space-y-1.5 border-t border-border/60 pt-3 text-xs text-muted-foreground max-h-44 overflow-y-auto">
              {duplicatePreview.report.matches.map((m) => (
                <li key={m.jobId} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    <strong className="text-foreground">{m.jobTitle}</strong> ({m.platform})
                  </span>
                  <span className="font-mono text-[10px] shrink-0">
                    {formatDate(m.checkedAt)} • {m.similarity}%
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                autoFocus
                onClick={() => setDuplicatePreview(null)}
                className="px-4 py-2 font-mono text-xs rounded border border-border hover:border-accent"
              >
                CLOSE
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
