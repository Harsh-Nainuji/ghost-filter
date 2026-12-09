import type {
  CompanyVerificationRecord,
  JobFormInput,
  JobStatus,
  StoredJob,
} from '@/types'
import { buildJobFingerprint } from './duplicate-detector'
import { normalizeChecklistItems } from './company-checklist'

const KEY = 'ghostfilter_jobs'
const COUNT = 'ghostfilter_total_checks'
const COMPANY_CHECKS_KEY = 'ghostfilter_company_checks'

const VALID_STATUSES = new Set<JobStatus>([
  'saved',
  'applied',
  'recruiter-contacted',
  'interview',
  'rejected',
  'no-response',
  'position-closed',
  'job-disappeared',
  'suspected-scam',
  'hired',
  'other',
])

function clampScore(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback
  return Math.min(100, Math.max(0, Math.round(value)))
}

function normalizeFormInput(raw: Partial<JobFormInput> | undefined, fallbackJob: Partial<StoredJob>): JobFormInput {
  const rawMethod = raw?.applicationMethod as unknown
  const normalizedMethod: JobFormInput['applicationMethod'] = Array.isArray(rawMethod)
    ? ((rawMethod[0] as JobFormInput['applicationMethod']) || 'unknown')
    : (raw?.applicationMethod || 'unknown')

  return {
    jobUrl: typeof raw?.jobUrl === 'string' ? raw.jobUrl : fallbackJob.url || '',
    jobTitle: typeof raw?.jobTitle === 'string' ? raw.jobTitle : fallbackJob.jobTitle || '',
    companyName: typeof raw?.companyName === 'string' ? raw.companyName : fallbackJob.companyName || '',
    platform: raw?.platform || (fallbackJob.platform as JobFormInput['platform']) || 'other',
    postingAge: raw?.postingAge || 'unknown',
    salaryMentioned: raw?.salaryMentioned || 'unknown',
    applicationMethod: normalizedMethod,
    reposted: raw?.reposted || 'not-sure',
    companySize: raw?.companySize || 'unknown',
    description: typeof raw?.description === 'string' ? raw.description : '',
    contactInfo: typeof raw?.contactInfo === 'string' ? raw.contactInfo : '',
  }
}

export function sanitizeStoredJob(raw: unknown): StoredJob | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Partial<StoredJob>
  if (!record.id || typeof record.id !== 'string') return null

  const formInput = normalizeFormInput(record.formInput, record)
  const checkedAt =
    typeof record.checkedAt === 'string' && !Number.isNaN(new Date(record.checkedAt).getTime())
      ? record.checkedAt
      : new Date().toISOString()

  const status: JobStatus =
    record.status && VALID_STATUSES.has(record.status) ? record.status : 'saved'

  const sanitized: StoredJob = {
    id: record.id,
    jobTitle:
      typeof record.jobTitle === 'string' && record.jobTitle.trim()
        ? record.jobTitle
        : formInput.jobTitle || 'Analyzed Job Requisition',
    companyName:
      typeof record.companyName === 'string' && record.companyName.trim()
        ? record.companyName
        : formInput.companyName || 'Unspecified Company',
    platform: typeof record.platform === 'string' ? record.platform : formInput.platform,
    ghostRisk: clampScore(record.ghostRisk ?? record.totalScore, 0),
    scamRisk: clampScore(record.scamRisk, 0),
    jobQuality: clampScore(record.jobQuality, 50),
    totalScore: record.totalScore,
    riskLevel: record.riskLevel,
    verdict: typeof record.verdict === 'string' && record.verdict ? record.verdict : 'Legacy Analysis Record',
    evidence: Array.isArray(record.evidence) ? record.evidence : [],
    signals: Array.isArray(record.signals) ? record.signals : undefined,
    status,
    checkedAt,
    formInput,
    notes: typeof record.notes === 'string' ? record.notes : undefined,
    url: typeof record.url === 'string' ? record.url : formInput.jobUrl || undefined,
    fingerprint:
      typeof record.fingerprint === 'string' && record.fingerprint
        ? record.fingerprint
        : buildJobFingerprint(formInput),
    companyVerificationId:
      typeof record.companyVerificationId === 'string' ? record.companyVerificationId : undefined,
    confidenceScore:
      typeof record.confidenceScore === 'number' ? clampScore(record.confidenceScore, 0) : undefined,
  }

  return sanitized
}

export function sanitizeCompanyCheck(raw: unknown): CompanyVerificationRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<CompanyVerificationRecord>
  if (!r.id || typeof r.id !== 'string') return null

  const now = new Date().toISOString()
  return {
    id: r.id,
    companyName: typeof r.companyName === 'string' && r.companyName.trim() ? r.companyName : 'Unspecified Company',
    jobId: typeof r.jobId === 'string' ? r.jobId : undefined,
    jobTitle: typeof r.jobTitle === 'string' ? r.jobTitle : undefined,
    items: normalizeChecklistItems(Array.isArray(r.items) ? r.items : undefined),
    overallNotes: typeof r.overallNotes === 'string' ? r.overallNotes : '',
    createdAt:
      typeof r.createdAt === 'string' && !Number.isNaN(new Date(r.createdAt).getTime())
        ? r.createdAt
        : now,
    updatedAt:
      typeof r.updatedAt === 'string' && !Number.isNaN(new Date(r.updatedAt).getTime())
        ? r.updatedAt
        : now,
  }
}

export function getJobs(): StoredJob[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .map((item) => sanitizeStoredJob(item))
      .filter((item): item is StoredJob => item !== null)
  } catch {
    return []
  }
}

export function saveJob(job: StoredJob) {
  if (typeof window === 'undefined') return
  const normalized = sanitizeStoredJob(job)
  if (!normalized) return
  const next = [normalized, ...getJobs().filter((item) => item.id !== normalized.id)]
  window.localStorage.setItem(KEY, JSON.stringify(next))
}

export function deleteJob(id: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(KEY, JSON.stringify(getJobs().filter((item) => item.id !== id)))
}

export function updateJobStatus(id: string, status: JobStatus) {
  if (typeof window === 'undefined') return
  if (!VALID_STATUSES.has(status)) return
  window.localStorage.setItem(
    KEY,
    JSON.stringify(getJobs().map((item) => (item.id === id ? { ...item, status } : item)))
  )
}

export function updateJobNotes(id: string, notes: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    KEY,
    JSON.stringify(getJobs().map((item) => (item.id === id ? { ...item, notes } : item)))
  )
}

export function linkJobToVerification(jobId: string, verificationId: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    KEY,
    JSON.stringify(
      getJobs().map((item) =>
        item.id === jobId ? { ...item, companyVerificationId: verificationId } : item
      )
    )
  )
}

export function incrementChecks(): number {
  if (typeof window === 'undefined') return 0
  const current = Number(window.localStorage.getItem(COUNT) || 0)
  const next = Number.isFinite(current) && current >= 0 ? current + 1 : 1
  window.localStorage.setItem(COUNT, String(next))
  return next
}

export function getCheckCount(): number {
  if (typeof window === 'undefined') return 0
  const parsed = Number(window.localStorage.getItem(COUNT) || 0)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

export function clearAllJobs() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(KEY)
}

// ---------------------------------------------------------------------------
// Company Verification Checklist Storage
// ---------------------------------------------------------------------------

export function getCompanyChecks(): CompanyVerificationRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(COMPANY_CHECKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .map((item) => sanitizeCompanyCheck(item))
      .filter((item): item is CompanyVerificationRecord => item !== null)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  } catch {
    return []
  }
}

export function getCompanyCheckById(id: string): CompanyVerificationRecord | null {
  return getCompanyChecks().find((c) => c.id === id) || null
}

export function getCompanyCheckForJob(jobId: string): CompanyVerificationRecord | null {
  return getCompanyChecks().find((c) => c.jobId === jobId) || null
}

export function saveCompanyCheck(record: CompanyVerificationRecord) {
  if (typeof window === 'undefined') return
  const normalized = sanitizeCompanyCheck({
    ...record,
    updatedAt: new Date().toISOString(),
  })
  if (!normalized) return

  const existing = getCompanyChecks().filter((c) => c.id !== normalized.id)
  window.localStorage.setItem(COMPANY_CHECKS_KEY, JSON.stringify([normalized, ...existing]))

  if (normalized.jobId) {
    linkJobToVerification(normalized.jobId, normalized.id)
  }
}

export function deleteCompanyCheck(id: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    COMPANY_CHECKS_KEY,
    JSON.stringify(getCompanyChecks().filter((c) => c.id !== id))
  )
}

export function clearCompanyChecks() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(COMPANY_CHECKS_KEY)
}

// ---------------------------------------------------------------------------
// Export / Import Backup & Restore
// ---------------------------------------------------------------------------

export interface GhostFilterBackupPayload {
  schemaVersion: number
  app: string
  exportedAt: string
  totalChecks: number
  jobs: StoredJob[]
  companyChecks: CompanyVerificationRecord[]
}

export function exportJobsAsJson(): string {
  return JSON.stringify(getJobs(), null, 2)
}

export function exportAllDataAsJson(): string {
  const payload: GhostFilterBackupPayload = {
    schemaVersion: 2,
    app: 'GhostFilter',
    exportedAt: new Date().toISOString(),
    totalChecks: getCheckCount(),
    jobs: getJobs(),
    companyChecks: getCompanyChecks(),
  }
  return JSON.stringify(payload, null, 2)
}

export interface ImportResult {
  ok: boolean
  error?: string
  addedJobs: number
  skippedJobs: number
  addedChecks: number
  skippedChecks: number
  warnings: string[]
}

export function parseAndValidateBackup(rawJson: string): {
  valid: boolean
  error?: string
  jobs: StoredJob[]
  companyChecks: CompanyVerificationRecord[]
  totalChecks: number
  warnings: string[]
} {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    return {
      valid: false,
      error: 'The selected file is not valid JSON.',
      jobs: [],
      companyChecks: [],
      totalChecks: 0,
      warnings: [],
    }
  }

  const warnings: string[] = []
  let rawJobs: unknown[] = []
  let rawChecks: unknown[] = []
  let totalChecks = 0

  if (Array.isArray(parsed)) {
    rawJobs = parsed
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>
    if (!Array.isArray(obj.jobs) && !Array.isArray(obj.companyChecks)) {
      return {
        valid: false,
        error: 'Unrecognized backup format: expected a jobs array or a GhostFilter backup object.',
        jobs: [],
        companyChecks: [],
        totalChecks: 0,
        warnings: [],
      }
    }
    if (Array.isArray(obj.jobs)) rawJobs = obj.jobs
    if (Array.isArray(obj.companyChecks)) rawChecks = obj.companyChecks
    if (typeof obj.totalChecks === 'number' && Number.isFinite(obj.totalChecks) && obj.totalChecks >= 0) {
      totalChecks = Math.round(obj.totalChecks)
    }
  } else {
    return {
      valid: false,
      error: 'Invalid backup structure.',
      jobs: [],
      companyChecks: [],
      totalChecks: 0,
      warnings: [],
    }
  }

  const validJobs: StoredJob[] = []
  let invalidJobCount = 0
  for (const item of rawJobs) {
    const sanitized = sanitizeStoredJob(item)
    if (sanitized) validJobs.push(sanitized)
    else invalidJobCount++
  }

  const validChecks: CompanyVerificationRecord[] = []
  let invalidCheckCount = 0
  for (const item of rawChecks) {
    const sanitized = sanitizeCompanyCheck(item)
    if (sanitized) validChecks.push(sanitized)
    else invalidCheckCount++
  }

  if (invalidJobCount > 0) {
    warnings.push(`${invalidJobCount} malformed job record(s) were skipped during validation.`)
  }
  if (invalidCheckCount > 0) {
    warnings.push(`${invalidCheckCount} malformed checklist record(s) were skipped during validation.`)
  }

  if (validJobs.length === 0 && validChecks.length === 0 && (rawJobs.length > 0 || rawChecks.length > 0)) {
    return {
      valid: false,
      error: 'No valid GhostFilter records were found in the imported file.',
      jobs: [],
      companyChecks: [],
      totalChecks: 0,
      warnings,
    }
  }

  return {
    valid: true,
    jobs: validJobs,
    companyChecks: validChecks,
    totalChecks,
    warnings,
  }
}

export function importBackupFromJson(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge'
): ImportResult {
  if (typeof window === 'undefined') {
    return {
      ok: false,
      error: 'Browser storage is unavailable outside the browser.',
      addedJobs: 0,
      skippedJobs: 0,
      addedChecks: 0,
      skippedChecks: 0,
      warnings: [],
    }
  }

  const validation = parseAndValidateBackup(rawJson)
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.error,
      addedJobs: 0,
      skippedJobs: 0,
      addedChecks: 0,
      skippedChecks: 0,
      warnings: validation.warnings,
    }
  }

  if (mode === 'replace') {
    window.localStorage.setItem(KEY, JSON.stringify(validation.jobs))
    window.localStorage.setItem(COMPANY_CHECKS_KEY, JSON.stringify(validation.companyChecks))
    const nextCount = Math.max(validation.totalChecks, validation.jobs.length)
    window.localStorage.setItem(COUNT, String(nextCount))
    return {
      ok: true,
      addedJobs: validation.jobs.length,
      skippedJobs: 0,
      addedChecks: validation.companyChecks.length,
      skippedChecks: 0,
      warnings: validation.warnings,
    }
  }

  // Merge mode: preserve all existing records safely
  const existingJobs = getJobs()
  const existingJobIds = new Set(existingJobs.map((j) => j.id))
  const newJobs: StoredJob[] = []
  let skippedJobs = 0

  for (const job of validation.jobs) {
    if (existingJobIds.has(job.id)) {
      skippedJobs++
    } else {
      existingJobIds.add(job.id)
      newJobs.push(job)
    }
  }

  const mergedJobs = [...newJobs, ...existingJobs].sort(
    (a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime()
  )
  window.localStorage.setItem(KEY, JSON.stringify(mergedJobs))

  const existingChecks = getCompanyChecks()
  const existingCheckIds = new Set(existingChecks.map((c) => c.id))
  const newChecks: CompanyVerificationRecord[] = []
  let skippedChecks = 0

  for (const check of validation.companyChecks) {
    if (existingCheckIds.has(check.id)) {
      skippedChecks++
    } else {
      existingCheckIds.add(check.id)
      newChecks.push(check)
    }
  }

  const mergedChecks = [...newChecks, ...existingChecks].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )
  window.localStorage.setItem(COMPANY_CHECKS_KEY, JSON.stringify(mergedChecks))

  const currentTotalChecks = getCheckCount()
  const updatedCount = Math.max(currentTotalChecks, validation.totalChecks, mergedJobs.length)
  window.localStorage.setItem(COUNT, String(updatedCount))

  return {
    ok: true,
    addedJobs: newJobs.length,
    skippedJobs,
    addedChecks: newChecks.length,
    skippedChecks,
    warnings: validation.warnings,
  }
}
