'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react'
import { Shell } from '@/components/site-shell'
import {
  clearAllJobs,
  clearCompanyChecks,
  exportAllDataAsJson,
  getCheckCount,
  getCompanyChecks,
  getJobs,
  importBackupFromJson,
  type ImportResult,
} from '@/lib/storage'

export default function SettingsPage() {
  const [jobsCount, setJobsCount] = useState(0)
  const [checksCount, setChecksCount] = useState(0)
  const [scansCount, setScansCount] = useState(0)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [clearTarget, setClearTarget] = useState<'jobs' | 'checklists' | null>(null)
  const [mounted, setMounted] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const clearDialogRef = useRef<HTMLDialogElement>(null)

  const refreshCounts = () => {
    setJobsCount(getJobs().length)
    setChecksCount(getCompanyChecks().length)
    setScansCount(getCheckCount())
  }

  useEffect(() => {
    refreshCounts()
    setMounted(true)
  }, [])

  useEffect(() => {
    const dialog = clearDialogRef.current
    if (!dialog) return
    if (clearTarget && !dialog.open) dialog.showModal()
    if (!clearTarget && dialog.open) dialog.close()
  }, [clearTarget])

  const handleExportAll = () => {
    const json = exportAllDataAsJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ghostfilter_backup_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const res = importBackupFromJson(text, importMode)
      setImportResult(res)
      refreshCounts()
    } catch {
      setImportResult({
        ok: false,
        error: 'Unable to read the selected file.',
        addedJobs: 0,
        skippedJobs: 0,
        addedChecks: 0,
        skippedChecks: 0,
        warnings: [],
      })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const confirmClear = () => {
    if (clearTarget === 'jobs') {
      clearAllJobs()
    } else if (clearTarget === 'checklists') {
      clearCompanyChecks()
    }
    setClearTarget(null)
    refreshCounts()
  }

  if (!mounted) return null

  return (
    <Shell>
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={12} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        <div className="border-b border-border pb-6 space-y-2">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
            <Settings size={14} aria-hidden="true" /> LOCAL DATA &amp; BACKUP CONTROLS
          </div>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Settings, Backup &amp; Restore
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            GhostFilter stores your job scans, notes, and company verification checklists inside browser localStorage. Export regular JSON backups so you do not lose data if browser storage is cleared.
          </p>
        </div>

        {/* Storage Overview */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Saved Jobs
            </p>
            <p className="mt-2 font-mono text-2xl text-foreground">{jobsCount}</p>
          </div>
          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Company Checklists
            </p>
            <p className="mt-2 font-mono text-2xl text-foreground">{checksCount}</p>
          </div>
          <div className="interactive-card rounded-xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Total Scans Run
            </p>
            <p className="mt-2 font-mono text-2xl text-foreground">{scansCount}</p>
          </div>
        </section>

        {/* Export Backup */}
        <section className="interactive-card rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-foreground">
            <Database size={15} className="text-accent" aria-hidden="true" />
            Export Full Backup (JSON)
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Downloads a single JSON file containing all saved jobs, application statuses, notes, company verification checklists, and scan count.
          </p>
          <button
            type="button"
            onClick={handleExportAll}
            className="btn-hover-lift inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-mono text-xs font-bold"
          >
            <Download size={14} aria-hidden="true" /> DOWNLOAD FULL BACKUP
          </button>
        </section>

        {/* Import Backup */}
        <section className="interactive-card rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-foreground">
            <Upload size={15} className="text-accent" aria-hidden="true" />
            Import Backup (JSON)
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Supports full GhostFilter v2 backups and legacy history JSON exports. Files are validated before writing to storage.
          </p>

          <fieldset className="space-y-2">
            <legend className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Import Strategy
            </legend>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label
                htmlFor="mode-merge"
                className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer ${
                  importMode === 'merge' ? 'border-accent/60 bg-accent/10' : 'border-border bg-background/40'
                }`}
              >
                <input
                  id="mode-merge"
                  type="radio"
                  name="import-mode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-foreground">Merge Safely (Recommended)</strong>
                  <span className="text-muted-foreground">
                    Keeps all existing records and adds only records with new IDs.
                  </span>
                </span>
              </label>

              <label
                htmlFor="mode-replace"
                className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer ${
                  importMode === 'replace' ? 'border-amber-500/60 bg-amber-950/15' : 'border-border bg-background/40'
                }`}
              >
                <input
                  id="mode-replace"
                  type="radio"
                  name="import-mode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-foreground">Replace Existing Data</strong>
                  <span className="text-muted-foreground">
                    Overwrites current local records only after the imported file passes validation.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="backup-file-input"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-accent/50 bg-accent/10 px-4 py-2.5 font-mono text-xs text-accent hover:bg-accent/20 transition-colors"
            >
              <Upload size={14} aria-hidden="true" />
              <span>CHOOSE JSON BACKUP FILE</span>
            </label>
            <input
              ref={fileInputRef}
              id="backup-file-input"
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="visually-hidden"
            />
          </div>

          {importResult && (
            <div
              role="status"
              className={`rounded-lg border p-4 text-xs space-y-1.5 ${
                importResult.ok
                  ? 'border-teal-500/40 bg-teal-950/20 text-teal-200'
                  : 'border-red-500/40 bg-red-950/20 text-red-200'
              }`}
            >
              {importResult.ok ? (
                <>
                  <p className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 size={14} aria-hidden="true" /> Import succeeded
                  </p>
                  <p>
                    Jobs added: <strong>{importResult.addedJobs}</strong> (skipped duplicates:{' '}
                    {importResult.skippedJobs}). Checklists added:{' '}
                    <strong>{importResult.addedChecks}</strong> (skipped duplicates:{' '}
                    {importResult.skippedChecks}).
                  </p>
                </>
              ) : (
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle size={14} aria-hidden="true" /> {importResult.error}
                </p>
              )}
              {importResult.warnings.map((w, i) => (
                <p key={i} className="text-amber-300">
                  Note: {w}
                </p>
              ))}
            </div>
          )}
        </section>

        {/* Danger Zone */}
        <section className="rounded-xl border border-red-500/30 bg-red-950/10 p-6 space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-red-400">
            Clear Local Storage
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Permanently remove saved records from this browser. Export a backup above before clearing.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setClearTarget('jobs')}
              disabled={jobsCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 font-mono text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-40"
            >
              <Trash2 size={13} aria-hidden="true" /> CLEAR SAVED JOBS ({jobsCount})
            </button>
            <button
              type="button"
              onClick={() => setClearTarget('checklists')}
              disabled={checksCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 font-mono text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-40"
            >
              <Trash2 size={13} aria-hidden="true" /> CLEAR COMPANY CHECKLISTS ({checksCount})
            </button>
          </div>
        </section>

        <dialog
          ref={clearDialogRef}
          aria-labelledby="settings-clear-title"
          onClose={() => setClearTarget(null)}
          className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-border bg-card p-6 text-foreground shadow-2xl"
        >
          <div className="space-y-4">
            <h1 id="settings-clear-title" className="font-mono text-xs uppercase tracking-widest text-red-400 font-semibold">
              Confirm Permanent Deletion
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {clearTarget === 'jobs'
                ? `Delete all ${jobsCount} saved job record(s)?`
                : `Delete all ${checksCount} company verification checklist(s)?`}{' '}
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setClearTarget(null)}
                className="px-3 py-2 font-mono text-xs rounded border border-border"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={confirmClear}
                className="px-4 py-2 font-mono text-xs font-bold rounded border border-red-500/40 bg-red-500/20 text-red-200"
              >
                DELETE
              </button>
            </div>
          </div>
        </dialog>
      </main>
    </Shell>
  )
}
