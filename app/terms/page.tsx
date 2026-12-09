import Link from 'next/link'
import { ArrowLeft, FileText, AlertTriangle, ShieldCheck } from 'lucide-react'
import { Shell } from '@/components/site-shell'

export default function TermsPage() {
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
            <FileText size={14} aria-hidden="true" /> TERMS &amp; CONDITIONS
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Terms of Use
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            Effective &amp; last updated: <strong className="text-foreground">December 9, 2026</strong>. By accessing or using GhostFilter, you agree to these terms.
          </p>
        </header>

        <div className="space-y-6 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              1. Informational Analysis Tool Only
            </h2>
            <p>
              GhostFilter is an informational, rules-based job-posting evaluation and personal application tracking tool. It is not a recruitment agency, staffing service, background-check provider, or legal advisor.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              2. Automated Assessments, Not Verified Facts
            </h2>
            <p>
              Ghost Risk, Scam Risk, Job Quality, Evidence Coverage, and Duplicate Detection outputs are automated heuristic indicators derived solely from the text and metadata you supply. They are not verified facts and cannot confirm whether a job is genuine, whether a company is actively hiring, or whether a vacancy will be filled.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              3. User Verification Responsibility
            </h2>
            <p>
              You are solely responsible for independently verifying employers, recruiters, job listings, and compensation terms before applying, sharing personal or financial information, or accepting an offer. GhostFilter does not guarantee interviews, employment, or protection against fraud.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              4. Acceptable Use
            </h2>
            <p>
              You agree not to misuse the application, attempt to disrupt hosting infrastructure, or present GhostFilter scores as official certifications or defamatory assertions about any employer.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              5. Disclaimers &amp; Limitation of Liability
            </h2>
            <p>
              GhostFilter is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis without warranties of any kind, express or implied, including accuracy, reliability, or fitness for a particular purpose. To the fullest extent permitted by applicable law, the project maintainers are not liable for any indirect, incidental, consequential, or employment-related damages arising from your use of, or reliance on, the tool or local browser storage.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              6. Changes to the Product &amp; Terms
            </h2>
            <p>
              Features, scoring heuristics, and these terms may be updated over time. Continued use after an update indicates acceptance of the revised terms.
            </p>
          </section>

          <section className="interactive-card rounded-xl border border-border bg-card/60 p-6 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-foreground">
              7. Project Contact &amp; Governance Note
            </h2>
            <p>
              GhostFilter is maintained as an open-source web project at{' '}
              <a
                href="https://github.com/Harsh-Nainuji/ghost-filter"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                github.com/Harsh-Nainuji/ghost-filter
              </a>
              . No separate corporate entity or legal address is configured in this repository. These terms do not constitute formal legal advice and should be reviewed by qualified counsel before commercial operation.
            </p>
          </section>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-5 flex items-start gap-3 text-xs text-amber-200/90 leading-relaxed">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            See also our{' '}
            <Link href="/privacy" className="text-accent hover:underline">
              Privacy Policy
            </Link>{' '}
            for details on browser <code className="text-foreground">localStorage</code>, backups, and analytics.
          </p>
        </div>
      </main>
    </Shell>
  )
}
