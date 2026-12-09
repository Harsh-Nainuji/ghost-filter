import Link from 'next/link'
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  Database,
  Globe,
  Download,
  AlertTriangle,
  FileText,
} from 'lucide-react'
import { Shell } from '@/components/site-shell'

export default function PrivacyPage() {
  return (
    <Shell>
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 font-mono text-[10px] sm:text-xs uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" /> BACK TO DASHBOARD
        </Link>

        <header className="border-b border-border pb-8 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-accent">
            <ShieldCheck size={14} aria-hidden="true" /> PRIVACY POLICY
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            How GhostFilter Handles Your Data
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            Last updated: <strong className="text-foreground">December 9, 2026</strong>. This policy describes how the current GhostFilter application processes inputs, stores local records, and interacts with external services.
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2">
          <article className="interactive-card rounded-xl border border-border bg-card/70 p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-accent">
              <Lock size={16} aria-hidden="true" /> 1. Information You Enter
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              You may enter job descriptions, job titles, company names, optional posting URLs, recruiter contact details, application statuses, personal notes, and company verification checklist URLs or notes. All heuristic parsing and scoring execute locally in your browser using deterministic TypeScript rules.
            </p>
          </article>

          <article className="interactive-card rounded-xl border border-border bg-card/70 p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-accent">
              <Database size={16} aria-hidden="true" /> 2. Browser LocalStorage
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Saved job scans, duplicate-detection fingerprints, application history, notes, and company verification checklists are stored on your device via browser <code className="text-foreground">localStorage</code> (<code className="text-foreground">ghostfilter_jobs</code>, <code className="text-foreground">ghostfilter_company_checks</code>, <code className="text-foreground">ghostfilter_total_checks</code>, <code className="text-foreground">ghostfilter_tutorial_seen</code>). GhostFilter has no backend database.
            </p>
          </article>

          <article className="interactive-card rounded-xl border border-border bg-card/70 p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-accent">
              <Globe size={16} aria-hidden="true" /> 3. External Services &amp; Telemetry
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Pasted job text, notes, and checklist entries are not sent to any GhostFilter server or AI API. However, in production builds, <strong className="text-foreground">Vercel Analytics</strong> (<code className="text-foreground">@vercel/analytics</code>) runs to collect aggregate page-view and performance telemetry. Clicking external research or reference links also opens third-party websites in your browser.
            </p>
          </article>

          <article className="interactive-card rounded-xl border border-border bg-card/70 p-6 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-accent">
              <Download size={16} aria-hidden="true" /> 4. Export, Retention &amp; Deletion
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Data remains in your browser until you delete individual items, clear records in{' '}
              <Link href="/history" className="text-accent hover:underline">History</Link> or{' '}
              <Link href="/settings" className="text-accent hover:underline">Settings</Link>, or clear browser site data. You can export and re-import your dataset as JSON at any time from Settings.
            </p>
          </article>
        </section>

        <section className="rounded-xl border border-border bg-card/40 p-6 space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <h2 className="font-mono text-xs uppercase tracking-widest text-foreground">
            Browser Storage Limitations &amp; Security Notice
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-foreground">Device-only persistence:</strong> Records saved in <code className="text-foreground">localStorage</code> do not sync across devices or browsers and are subject to browser storage quotas.
            </li>
            <li>
              <strong className="text-foreground">Unencrypted local storage:</strong> Avoid storing highly sensitive personal identity documents (such as SSNs or bank numbers) in application notes, as browser storage is accessible on your local profile.
            </li>
            <li>
              <strong className="text-foreground">No automated URL fetching:</strong> Optional job URLs entered in the scanner are checked locally as text strings only; GhostFilter does not fetch external pages in the background.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-5 flex items-start gap-3 text-xs text-muted-foreground leading-relaxed">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="text-foreground font-medium">Accuracy &amp; Legal Scope</p>
            <p>
              GhostFilter provides automated heuristic indicators—not verified facts or guarantees of employer legitimacy. Please also review our{' '}
              <Link href="/terms" className="text-accent hover:underline">
                Terms &amp; Conditions
              </Link>
              . If this software is operated commercially or under a formal legal entity, this policy should be reviewed by qualified legal counsel.
            </p>
          </div>
        </section>

        <div className="border-t border-border/80 pt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <FileText size={13} className="text-accent" aria-hidden="true" />
          <span>
            Source repository:{' '}
            <a
              href="https://github.com/Harsh-Nainuji/ghost-filter"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              github.com/Harsh-Nainuji/ghost-filter
            </a>
          </span>
        </div>
      </main>
    </Shell>
  )
}
