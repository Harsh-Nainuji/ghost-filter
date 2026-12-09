import type { DuplicateMatch, DuplicateReport, JobFormInput, StoredJob } from '@/types'

const COMPANY_SUFFIX_REGEX =
  /\b(inc|incorporated|llc|ltd|limited|corp|corporation|co|company|plc|gmbh|pvt|private|technologies|technology|solutions|labs|group)\b/g

export function normalizeText(value: string = ''): string {
  return value
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeCompanyName(company: string = ''): string {
  return normalizeText(company).replace(COMPANY_SUFFIX_REGEX, ' ').replace(/\s+/g, ' ').trim()
}

function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function extractLocationHint(description: string = ''): string {
  const lower = description.toLowerCase()
  if (/\bremote\b|\bwfh\b|\bwork from home\b/.test(lower)) return 'remote'
  if (/\bhybrid\b/.test(lower)) return 'hybrid'
  if (/\bon[\s-]?site\b|\bin[\s-]?office\b/.test(lower)) return 'onsite'
  return ''
}

export function buildJobFingerprint(input: JobFormInput): string {
  const normCompany = normalizeCompanyName(input.companyName || '')
  const normTitle = normalizeText(input.jobTitle || '')
  const normLocation = extractLocationHint(input.description || '')
  const normDesc = normalizeText(input.description || '')
  const descHash = fnv1aHash(normDesc)
  return `gf2:${fnv1aHash(`${normCompany}|${normTitle}|${normLocation}`)}:${descHash}`
}

function tokenizeMeaningful(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .filter((w) => w.length >= 2)
}

export function computeTokenSimilarity(textA: string, textB: string): number {
  const aTokens = tokenizeMeaningful(textA)
  const bTokens = tokenizeMeaningful(textB)
  if (aTokens.length === 0 && bTokens.length === 0) return 1
  if (aTokens.length === 0 || bTokens.length === 0) return 0

  const setA = new Set(aTokens)
  const setB = new Set(bTokens)
  let intersection = 0
  setA.forEach((tok) => {
    if (setB.has(tok)) intersection++
  })
  const union = setA.size + setB.size - intersection
  return union === 0 ? 0 : intersection / union
}

function detectChangedFields(current: JobFormInput, previous?: JobFormInput): string[] {
  if (!previous) return []
  const changed: string[] = []

  if (normalizeText(current.jobTitle) !== normalizeText(previous.jobTitle)) {
    changed.push('Job Title')
  }
  if (normalizeCompanyName(current.companyName) !== normalizeCompanyName(previous.companyName)) {
    changed.push('Company Name')
  }
  if (normalizeText(current.description) !== normalizeText(previous.description)) {
    changed.push('Description Text')
  }
  if (current.salaryMentioned !== previous.salaryMentioned) {
    changed.push('Salary Disclosure')
  }
  if (current.platform !== previous.platform) {
    changed.push('Platform')
  }
  if (current.postingAge !== previous.postingAge) {
    changed.push('Posting Age')
  }
  if (current.applicationMethod !== previous.applicationMethod) {
    changed.push('Application Method')
  }
  if (current.reposted !== previous.reposted) {
    changed.push('Reposted Status')
  }
  if ((current.jobUrl || '').trim() !== (previous.jobUrl || '').trim()) {
    changed.push('Job URL')
  }
  if ((current.contactInfo || '').trim() !== (previous.contactInfo || '').trim()) {
    changed.push('Contact Info')
  }
  if (
    extractLocationHint(current.description) !== extractLocationHint(previous.description)
  ) {
    changed.push('Work Arrangement')
  }

  return changed
}

export function detectDuplicateJob(
  candidate: JobFormInput,
  existingJobs: StoredJob[],
  excludeJobId?: string
): DuplicateReport {
  const normTitle = normalizeText(candidate.jobTitle || '')
  const normCompany = normalizeCompanyName(candidate.companyName || '')
  const normDesc = normalizeText(candidate.description || '')
  const candidateFingerprint = buildJobFingerprint(candidate)

  if (!normTitle && !normCompany && normDesc.length < 15) {
    return {
      hasMatches: false,
      matchType: 'none',
      matchCount: 0,
      firstDetectedAt: null,
      mostRecentDetectedAt: null,
      highestSimilarity: 0,
      changedFields: [],
      matches: [],
      advisory: '',
    }
  }

  const matches: DuplicateMatch[] = []

  for (const job of existingJobs) {
    if (excludeJobId && job.id === excludeJobId) continue

    const prevInput: JobFormInput = job.formInput || {
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      platform: (job.platform as JobFormInput['platform']) || 'other',
      postingAge: 'unknown',
      salaryMentioned: 'unknown',
      applicationMethod: 'unknown',
      reposted: 'not-sure',
      companySize: 'unknown',
      description: '',
      jobUrl: job.url,
    }

    const prevTitle = normalizeText(prevInput.jobTitle || job.jobTitle)
    const prevCompany = normalizeCompanyName(prevInput.companyName || job.companyName)
    const prevDesc = normalizeText(prevInput.description || '')
    const prevFingerprint = job.fingerprint || buildJobFingerprint(prevInput)

    const companyMatched =
      normCompany !== '' &&
      prevCompany !== '' &&
      (normCompany === prevCompany || computeTokenSimilarity(normCompany, prevCompany) >= 0.8)

    const titleSim = computeTokenSimilarity(normTitle, prevTitle)
    const descSim = computeTokenSimilarity(normDesc, prevDesc)

    const isExactFingerprint = candidateFingerprint === prevFingerprint
    const isExactTextMatch =
      companyMatched &&
      normTitle === prevTitle &&
      ((normDesc !== '' && normDesc === prevDesc) || (normDesc === '' && prevDesc === ''))

    const isExact = isExactFingerprint || isExactTextMatch

    const bothHaveSubstance = tokenizeMeaningful(normDesc).length >= 12 && tokenizeMeaningful(prevDesc).length >= 12
    const isSimilarByCompanyTitle =
      companyMatched && titleSim >= 0.65 && (!bothHaveSubstance || descSim >= 0.45)
    const isSimilarByDescription =
      bothHaveSubstance && descSim >= 0.78 && (titleSim >= 0.45 || companyMatched)

    if (!isExact && !isSimilarByCompanyTitle && !isSimilarByDescription) {
      continue
    }

    let weightedSim: number
    if (isExact) {
      weightedSim = 100
    } else if (bothHaveSubstance) {
      weightedSim = Math.round((titleSim * 0.3 + (companyMatched ? 0.25 : 0) + descSim * 0.45) * 100)
    } else {
      weightedSim = Math.round((titleSim * 0.55 + (companyMatched ? 0.45 : 0)) * 100)
    }
    weightedSim = Math.min(99, Math.max(50, weightedSim))

    const changedFields = detectChangedFields(candidate, prevInput)

    matches.push({
      jobId: job.id,
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      platform: job.platform,
      checkedAt: job.checkedAt,
      matchType: isExact ? 'exact' : 'similar',
      similarity: isExact ? 100 : weightedSim,
      changedFields,
    })
  }

  if (matches.length === 0) {
    return {
      hasMatches: false,
      matchType: 'none',
      matchCount: 0,
      firstDetectedAt: null,
      mostRecentDetectedAt: null,
      highestSimilarity: 0,
      changedFields: [],
      matches: [],
      advisory: '',
    }
  }

  matches.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity
    return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime()
  })

  const timestamps = matches
    .map((m) => new Date(m.checkedAt).getTime())
    .filter((t) => !Number.isNaN(t))
  const firstDetectedAt =
    timestamps.length > 0 ? new Date(Math.min(...timestamps)).toISOString() : null
  const mostRecentDetectedAt =
    timestamps.length > 0 ? new Date(Math.max(...timestamps)).toISOString() : null

  const hasExact = matches.some((m) => m.matchType === 'exact')
  const highestSimilarity = Math.max(...matches.map((m) => m.similarity))
  const allChangedFields = Array.from(new Set(matches.flatMap((m) => m.changedFields)))

  return {
    hasMatches: true,
    matchType: hasExact ? 'exact' : 'similar',
    matchCount: matches.length,
    firstDetectedAt,
    mostRecentDetectedAt,
    highestSimilarity,
    changedFields: allChangedFields,
    matches,
    advisory:
      'Repeated posting detected. This may indicate an ongoing vacancy, an unfilled position, or repeated recruitment activity.',
  }
}

export function getHistoryDuplicateMap(jobs: StoredJob[]): Record<string, DuplicateReport> {
  const map: Record<string, DuplicateReport> = {}
  for (const job of jobs) {
    const input: JobFormInput = job.formInput || {
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      platform: (job.platform as JobFormInput['platform']) || 'other',
      postingAge: 'unknown',
      salaryMentioned: 'unknown',
      applicationMethod: 'unknown',
      reposted: 'not-sure',
      companySize: 'unknown',
      description: '',
      jobUrl: job.url,
    }
    const report = detectDuplicateJob(input, jobs, job.id)
    if (report.hasMatches) {
      map[job.id] = report
    }
  }
  return map
}
