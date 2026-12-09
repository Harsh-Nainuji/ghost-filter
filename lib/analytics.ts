import type { JobStatus, StoredJob } from '@/types'
import { buildJobFingerprint, normalizeCompanyName, normalizeText } from './duplicate-detector'

export type TimeFilter = '7d' | '30d' | '90d' | 'all'

const APPLIED_STATUSES = new Set<JobStatus>([
  'applied',
  'recruiter-contacted',
  'interview',
  'rejected',
  'no-response',
  'hired',
])

const RESPONSE_STATUSES = new Set<JobStatus>([
  'recruiter-contacted',
  'interview',
  'rejected',
  'hired',
])

const INTERVIEW_STATUSES = new Set<JobStatus>(['interview', 'hired'])

const PLATFORM_LABELS: Record<string, string> = {
  linkedin: 'LinkedIn',
  indeed: 'Indeed',
  naukri: 'Naukri',
  'company-website': 'Company Website',
  other: 'Other',
}

export interface ActivityPoint {
  dateKey: string
  label: string
  scans: number
  applications: number
  responses: number
}

export interface SourceComparisonItem {
  platform: string
  label: string
  scans: number
  uniqueRoles: number
  applications: number
  responses: number
  responseRate: number
  avgGhostRisk: number
  avgQuality: number
}

export interface JobIntelligenceMetrics {
  totalScans: number
  uniqueListings: number
  duplicatesCollapsed: number
  savedOnlyCount: number
  totalApplications: number
  totalResponses: number
  interviews: number
  rejections: number
  pendingApplications: number
  noResponseApplications: number
  hiredCount: number
  suspectedScamCount: number
  responseRate: number
  interviewConversionRate: number
  avgGhostRisk: number
  avgScamRisk: number
  avgJobQuality: number
  activityOverTime: ActivityPoint[]
  sourceComparison: SourceComparisonItem[]
  followUpsNeeded: StoredJob[]
}

function getRoleKey(job: StoredJob): string {
  if (job.fingerprint) {
    return job.fingerprint.split(':')[1] || job.fingerprint
  }
  const company = normalizeCompanyName(job.companyName || '')
  const title = normalizeText(job.jobTitle || '')
  if (company || title) {
    return `${company}|${title}`
  }
  return job.id
}

function getTimeCutoff(filter: TimeFilter, now: Date): number | null {
  if (filter === 'all') return null
  const days = filter === '7d' ? 7 : filter === '30d' ? 30 : 90
  return now.getTime() - days * 24 * 60 * 60 * 1000
}

/**
 * Deduplicate repeated scans of the same job listing so duplicate scans
 * are never counted as separate applications unless the user actually
 * recorded separate applications.
 */
function deduplicateJobsForIntelligence(jobs: StoredJob[]): {
  deduped: StoredJob[]
  duplicatesCollapsed: number
} {
  const unappliedSeen = new Map<string, StoredJob>()
  const appliedKeys = new Set<string>()
  const appliedRecords: StoredJob[] = []

  // Sort newest first so we retain the most recent state when collapsing unapplied duplicates
  const sorted = [...jobs].sort(
    (a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime()
  )

  for (const job of sorted) {
    const key = getRoleKey(job)
    if (APPLIED_STATUSES.has(job.status)) {
      appliedKeys.add(key)
      appliedRecords.push(job)
    }
  }

  for (const job of sorted) {
    if (APPLIED_STATUSES.has(job.status)) continue
    const key = getRoleKey(job)
    // If the user already applied to this role, do not also count stale unapplied duplicate scans
    if (appliedKeys.has(key)) continue
    if (!unappliedSeen.has(key)) {
      unappliedSeen.set(key, job)
    }
  }

  const deduped = [...appliedRecords, ...Array.from(unappliedSeen.values())].sort(
    (a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime()
  )

  return {
    deduped,
    duplicatesCollapsed: Math.max(0, jobs.length - deduped.length),
  }
}

export function computeJobIntelligence(
  jobs: StoredJob[],
  filter: TimeFilter = 'all',
  now: Date = new Date()
): JobIntelligenceMetrics {
  const cutoff = getTimeCutoff(filter, now)
  const scopedJobs = jobs.filter((job) => {
    if (cutoff === null) return true
    const ts = new Date(job.checkedAt).getTime()
    return !Number.isNaN(ts) && ts >= cutoff
  })

  const totalScans = scopedJobs.length
  const { deduped, duplicatesCollapsed } = deduplicateJobsForIntelligence(scopedJobs)

  const applications = deduped.filter((j) => APPLIED_STATUSES.has(j.status))
  const totalApplications = applications.length
  const totalResponses = applications.filter((j) => RESPONSE_STATUSES.has(j.status)).length
  const interviews = applications.filter((j) => INTERVIEW_STATUSES.has(j.status)).length
  const rejections = applications.filter((j) => j.status === 'rejected').length
  const pendingApplications = applications.filter((j) => j.status === 'applied').length
  const noResponseApplications = applications.filter((j) => j.status === 'no-response').length
  const hiredCount = applications.filter((j) => j.status === 'hired').length
  const suspectedScamCount = deduped.filter((j) => j.status === 'suspected-scam').length
  const savedOnlyCount = deduped.filter((j) => !APPLIED_STATUSES.has(j.status)).length

  const responseRate =
    totalApplications > 0 ? Math.round((totalResponses / totalApplications) * 100) : 0
  const interviewConversionRate =
    totalApplications > 0 ? Math.round((interviews / totalApplications) * 100) : 0

  const avgGhostRisk =
    deduped.length > 0
      ? Math.round(
          deduped.reduce((sum, j) => sum + (j.ghostRisk ?? j.totalScore ?? 0), 0) / deduped.length
        )
      : 0
  const avgScamRisk =
    deduped.length > 0
      ? Math.round(deduped.reduce((sum, j) => sum + (j.scamRisk ?? 0), 0) / deduped.length)
      : 0
  const avgJobQuality =
    deduped.length > 0
      ? Math.round(deduped.reduce((sum, j) => sum + (j.jobQuality ?? 50), 0) / deduped.length)
      : 0

  // Activity over time (grouped by local YYYY-MM-DD)
  const dayBuckets = new Map<string, ActivityPoint>()
  const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

  for (const job of scopedJobs) {
    const d = new Date(job.checkedAt)
    if (Number.isNaN(d.getTime())) continue
    const dateKey = d.toISOString().slice(0, 10)
    const existing = dayBuckets.get(dateKey) || {
      dateKey,
      label: dateFmt.format(d),
      scans: 0,
      applications: 0,
      responses: 0,
    }
    existing.scans++
    dayBuckets.set(dateKey, existing)
  }

  for (const job of applications) {
    const d = new Date(job.checkedAt)
    if (Number.isNaN(d.getTime())) continue
    const dateKey = d.toISOString().slice(0, 10)
    const existing = dayBuckets.get(dateKey) || {
      dateKey,
      label: dateFmt.format(d),
      scans: 0,
      applications: 0,
      responses: 0,
    }
    existing.applications++
    if (RESPONSE_STATUSES.has(job.status)) {
      existing.responses++
    }
    dayBuckets.set(dateKey, existing)
  }

  const activityOverTime = Array.from(dayBuckets.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  )

  // Source / platform comparison
  const sourceMap = new Map<
    string,
    {
      scans: number
      uniqueRoles: number
      applications: number
      responses: number
      ghostSum: number
      qualitySum: number
    }
  >()

  for (const job of scopedJobs) {
    const platform = (job.platform || 'other').toLowerCase()
    const entry = sourceMap.get(platform) || {
      scans: 0,
      uniqueRoles: 0,
      applications: 0,
      responses: 0,
      ghostSum: 0,
      qualitySum: 0,
    }
    entry.scans++
    sourceMap.set(platform, entry)
  }

  for (const job of deduped) {
    const platform = (job.platform || 'other').toLowerCase()
    const entry = sourceMap.get(platform) || {
      scans: 0,
      uniqueRoles: 0,
      applications: 0,
      responses: 0,
      ghostSum: 0,
      qualitySum: 0,
    }
    entry.uniqueRoles++
    entry.ghostSum += job.ghostRisk ?? job.totalScore ?? 0
    entry.qualitySum += job.jobQuality ?? 50
    if (APPLIED_STATUSES.has(job.status)) {
      entry.applications++
      if (RESPONSE_STATUSES.has(job.status)) {
        entry.responses++
      }
    }
    sourceMap.set(platform, entry)
  }

  const sourceComparison: SourceComparisonItem[] = Array.from(sourceMap.entries())
    .map(([platform, data]) => ({
      platform,
      label: PLATFORM_LABELS[platform] || platform,
      scans: data.scans,
      uniqueRoles: data.uniqueRoles,
      applications: data.applications,
      responses: data.responses,
      responseRate: data.applications > 0 ? Math.round((data.responses / data.applications) * 100) : 0,
      avgGhostRisk: data.uniqueRoles > 0 ? Math.round(data.ghostSum / data.uniqueRoles) : 0,
      avgQuality: data.uniqueRoles > 0 ? Math.round(data.qualitySum / data.uniqueRoles) : 0,
    }))
    .sort((a, b) => b.uniqueRoles - a.uniqueRoles)

  // Follow-ups needed: applied or recruiter-contacted >= 7 days ago
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
  const followUpsNeeded = deduped.filter((job) => {
    if (job.status !== 'applied' && job.status !== 'recruiter-contacted') return false
    const ts = new Date(job.checkedAt).getTime()
    return !Number.isNaN(ts) && now.getTime() - ts >= sevenDaysMs
  })

  return {
    totalScans,
    uniqueListings: deduped.length,
    duplicatesCollapsed,
    savedOnlyCount,
    totalApplications,
    totalResponses,
    interviews,
    rejections,
    pendingApplications,
    noResponseApplications,
    hiredCount,
    suspectedScamCount,
    responseRate,
    interviewConversionRate,
    avgGhostRisk,
    avgScamRisk,
    avgJobQuality,
    activityOverTime,
    sourceComparison,
    followUpsNeeded,
  }
}

export function ensureFingerprint(job: StoredJob): string {
  if (job.fingerprint) return job.fingerprint
  return buildJobFingerprint(
    job.formInput || {
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      platform: 'other',
      postingAge: 'unknown',
      salaryMentioned: 'unknown',
      applicationMethod: 'unknown',
      reposted: 'not-sure',
      companySize: 'unknown',
      description: '',
    }
  )
}
