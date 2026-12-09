/**
 * GhostFilter V2 Scoring & Evidence Engine
 * Computes 3 independent scores: Ghost Risk, Scam Risk, Job Quality,
 * plus an Evidence Coverage (confidence) summary.
 * Implements a strict 3-state evidence system (Positive, Negative, Unknown)
 * where unknown values carry ZERO penalty.
 */

import type {
  JobFormInput,
  ScoreBreakdown,
  EvidenceItem,
  ConfidenceMetrics,
} from '@/types'
import { parseJobDescription } from './parser'
import { signalCitations } from './signals'

const ATS_HOST_REGEX =
  /greenhouse\.io|lever\.co|workday\.com|myworkdayjobs\.com|bamboohr\.com|ashbyhq\.com|jobvite\.com|icims\.com|smartrecruiters\.com|taleo\.net|icims\.com/i
const SHORTENER_HOST_REGEX = /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd)\b/i
const PERSONAL_EMAIL_DOMAINS =
  /gmail\.com|yahoo\.com|hotmail\.com|outlook\.com|icloud\.com|protonmail\.com|proton\.me|aol\.com/i
const EMAIL_EXTRACT_REGEX = /[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/gi

function extractCompanyTokens(companyName: string): string[] {
  return companyName
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|corp|corporation|co|technologies|technology|tech|solutions|labs|group)\b/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3)
}

function parseUrlMetadata(jobUrl?: string): {
  hasUrl: boolean
  hostname: string
  hasAtsDomain: boolean
  isShortener: boolean
} {
  const trimmed = (jobUrl || '').trim()
  if (!trimmed) {
    return { hasUrl: false, hostname: '', hasAtsDomain: false, isShortener: false }
  }
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const parsed = new URL(normalized)
    const hostname = parsed.hostname.toLowerCase()
    return {
      hasUrl: true,
      hostname,
      hasAtsDomain: ATS_HOST_REGEX.test(hostname),
      isShortener: SHORTENER_HOST_REGEX.test(hostname),
    }
  } catch {
    const lower = trimmed.toLowerCase()
    return {
      hasUrl: true,
      hostname: '',
      hasAtsDomain: ATS_HOST_REGEX.test(lower),
      isShortener: SHORTENER_HOST_REGEX.test(lower),
    }
  }
}

export function evaluateJobPosting(input: JobFormInput): ScoreBreakdown {
  const parsed = parseJobDescription(input.description || '', input.jobTitle || '')
  const evidence: EvidenceItem[] = []
  const urlMeta = parseUrlMetadata(input.jobUrl)

  const contactRaw = (input.contactInfo || '').trim()
  const contactEmails = contactRaw.match(EMAIL_EXTRACT_REGEX) || []
  const allEmails = Array.from(new Set([...parsed.contactChannels.detectedEmails, ...contactEmails]))
  const hasPersonalEmail =
    allEmails.some((e) => PERSONAL_EMAIL_DOMAINS.test(e)) ||
    parsed.contactChannels.hasPersonalEmail
  const corporateEmails = allEmails.filter((e) => !PERSONAL_EMAIL_DOMAINS.test(e))
  const hasCorporateEmail = corporateEmails.length > 0 || parsed.contactChannels.hasCorporateEmail

  const companyTokens = extractCompanyTokens(input.companyName || '')
  const domainMatchesCompany =
    companyTokens.length > 0 &&
    (corporateEmails.some((email) => {
      const domain = email.split('@')[1]?.toLowerCase() || ''
      return companyTokens.some((tok) => domain.includes(tok))
    }) ||
      (urlMeta.hostname !== '' && companyTokens.some((tok) => urlMeta.hostname.includes(tok))))

  // -------------------------------------------------------------
  // 1. GHOST RISK EVALUATION (0 - 100)
  // -------------------------------------------------------------
  let ghostPoints = 0

  // Reposting History Signal
  if (input.reposted === 'persistent') {
    ghostPoints += 35
    evidence.push({
      id: 'ghost-reposted-persistent',
      name: 'Repeatedly Reposted Listing',
      category: 'ghost',
      state: 'negative',
      title: 'Listing Repeatedly Reposted',
      detail: 'Marked as repeatedly reposted over time without being filled.',
      explanation:
        'Chronic reposting without a hire is one of the strongest signs of an evergreen pipeline or unapproved headcount.',
      scoreImpact: +35,
      citation: signalCitations.reposted,
    })
  } else if (input.reposted === 'yes') {
    ghostPoints += 25
    evidence.push({
      id: 'ghost-reposted-yes',
      name: 'Repeated Posting History',
      category: 'ghost',
      state: 'negative',
      title: 'Listing Marked as Reposted',
      detail: 'This role has been reposted rather than remaining a single original listing.',
      explanation:
        'Reposting can indicate an ongoing vacancy, high turnover, or passive resume collection.',
      scoreImpact: +25,
      citation: signalCitations.reposted,
    })
  } else if (input.reposted === 'no') {
    evidence.push({
      id: 'ghost-reposted-no',
      name: 'Single Initial Posting',
      category: 'ghost',
      state: 'positive',
      title: 'First-Time Original Posting',
      detail: 'Not marked as a recycled or reposted role.',
      explanation: 'Original listings carry higher probability of an active, newly opened requisition.',
      scoreImpact: 0,
      citation: signalCitations.reposted,
    })
  } else {
    evidence.push({
      id: 'ghost-reposted-unknown',
      name: 'Reposting History',
      category: 'ghost',
      state: 'unknown',
      title: 'Reposting History Unverified',
      detail: 'Not enough historical data provided to determine repost frequency.',
      explanation: 'Unknown repost history is held neutral and produces zero score penalty.',
      scoreImpact: 0,
      citation: signalCitations.reposted,
    })
  }

  // Posting Age Signal
  const isStaleAge =
    input.postingAge === 'over-two-months' || input.postingAge === 'three-months-plus'

  if (input.postingAge === 'three-months-plus') {
    ghostPoints += 25
    evidence.push({
      id: 'ghost-age-over-90',
      name: 'Stale Posting Age (90+ Days)',
      category: 'ghost',
      state: 'negative',
      title: 'Listing Active > 90 Days',
      detail: 'Marked as posted over 3 months ago.',
      explanation:
        'Most urgent open requisitions are filled within 30–60 days. Roles open beyond 90 days are frequently evergreen pipelines or unclosed listings.',
      scoreImpact: +25,
      citation: signalCitations.postingAge,
    })
  } else if (input.postingAge === 'over-two-months') {
    ghostPoints += 18
    evidence.push({
      id: 'ghost-age-over-60',
      name: 'Stale Posting Age (60–90 Days)',
      category: 'ghost',
      state: 'negative',
      title: 'Listing Active 60–90 Days',
      detail: 'Marked as posted over 2 months ago.',
      explanation:
        'Roles open beyond 60 days carry higher likelihood of passive pipelining or stalled hiring, though specialized roles can take longer.',
      scoreImpact: +18,
      citation: signalCitations.postingAge,
    })
  } else if (input.postingAge === 'one-to-two-months') {
    ghostPoints += 10
    evidence.push({
      id: 'ghost-age-30-60',
      name: 'Aging Posting (30–60 Days)',
      category: 'ghost',
      state: 'negative',
      title: 'Listing Active 30–60 Days',
      detail: 'Job has been live for over a month.',
      explanation: 'Aging postings can indicate slower hiring cycles or passive recruitment.',
      scoreImpact: +10,
      citation: signalCitations.postingAge,
    })
  } else if (input.postingAge === 'today' || input.postingAge === 'this-week') {
    evidence.push({
      id: 'ghost-age-recent',
      name: 'Recent Active Posting',
      category: 'ghost',
      state: 'positive',
      title: 'Fresh Requisition (< 7 Days)',
      detail: `Posted ${input.postingAge.replaceAll('-', ' ')}.`,
      explanation: 'Newly published listings commonly reflect current hiring activity.',
      scoreImpact: 0,
      citation: signalCitations.postingAge,
    })
  } else if (input.postingAge === 'two-to-four-weeks') {
    evidence.push({
      id: 'ghost-age-moderate',
      name: 'Standard Active Window',
      category: 'ghost',
      state: 'positive',
      title: 'Posted 2–4 Weeks Ago',
      detail: 'Within a standard active interview window.',
      explanation: 'Standard interview cycles typically span 2 to 4 weeks.',
      scoreImpact: 0,
      citation: signalCitations.postingAge,
    })
  } else {
    evidence.push({
      id: 'ghost-age-unknown',
      name: 'Posting Date',
      category: 'ghost',
      state: 'unknown',
      title: 'Posting Date Unspecified',
      detail: 'Date of posting was not provided.',
      explanation: 'Missing posting date carries zero penalty.',
      scoreImpact: 0,
      citation: signalCitations.postingAge,
    })
  }

  // Compound Stale + Reposted Signal
  const isReposted = input.reposted === 'yes' || input.reposted === 'persistent'
  if (isReposted && isStaleAge) {
    ghostPoints += 10
    evidence.push({
      id: 'ghost-compound-stale-repost',
      name: 'Compound Stale & Reposted Pattern',
      category: 'ghost',
      state: 'negative',
      title: 'Long-Lived and Repeatedly Listed',
      detail: 'Combines extended posting age (60+ days) with reposting activity.',
      explanation:
        'When a listing remains open past 60 days and is actively reposted, the combination strongly raises ghost-listing likelihood.',
      scoreImpact: +10,
      citation: signalCitations.reposted,
    })
  }

  // Evergreen & Talent Pool Language Signal
  if (parsed.ghostSignals.hasEvergreenLanguage || parsed.ghostSignals.hasTalentPoolLanguage) {
    ghostPoints += 20
    evidence.push({
      id: 'ghost-evergreen-detected',
      name: 'Evergreen / Talent Pool Phrasing',
      category: 'ghost',
      state: 'negative',
      title: 'Talent Pipelining Phrases Found',
      detail: `Matched: ${parsed.ghostSignals.evergreenMatches.join(', ') || 'Talent pool language'}`,
      explanation:
        'Phrases such as "always hiring", "talent pool", or "future pipeline" indicate collecting resumes without a confirmed immediate seat.',
      scoreImpact: +20,
      citation: signalCitations.vagueLanguage,
    })
  } else if (parsed.hasText) {
    evidence.push({
      id: 'ghost-evergreen-none',
      name: 'Specific Hiring Intent',
      category: 'ghost',
      state: 'positive',
      title: 'No Evergreen Phrasing Detected',
      detail: 'Description does not rely on generic talent-pool wording.',
      explanation: 'Specific team or deliverable framing aligns with an active opening.',
      scoreImpact: 0,
      citation: signalCitations.vagueLanguage,
    })
  }

  // Excessive Vague Buzzwords as Supporting Ghost Signal
  if (parsed.qualitySignals.vagueStrength === 3) {
    ghostPoints += 12
    evidence.push({
      id: 'ghost-vague-heavy',
      name: 'Undefined Buzzword-Heavy Scope',
      category: 'ghost',
      state: 'negative',
      title: 'Heavy Buzzwords Without Concrete Scope',
      detail: `Detected ${parsed.qualitySignals.vagueCount} vague clichés (${parsed.qualitySignals.vaguePhraseMatches.slice(0, 4).join(', ')}) with minimal substance.`,
      explanation:
        'Descriptions dominated by clichés instead of real duties often lack an approved role definition.',
      scoreImpact: +12,
      citation: signalCitations.vagueLanguage,
    })
  } else if (parsed.qualitySignals.vagueStrength === 2) {
    ghostPoints += 6
    evidence.push({
      id: 'ghost-vague-moderate',
      name: 'Moderate Vague Phrasing',
      category: 'ghost',
      state: 'negative',
      title: 'Noticeable Generic Buzzword Usage',
      detail: `Matched: ${parsed.qualitySignals.vaguePhraseMatches.slice(0, 4).join(', ')}`,
      explanation: 'Several generic phrases appear relative to concrete role details.',
      scoreImpact: +6,
      citation: signalCitations.vagueLanguage,
    })
  }

  // Application Route Signal
  const hasDirectAts =
    input.applicationMethod === 'external-ats' ||
    input.applicationMethod === 'company-careers-page' ||
    parsed.contactChannels.hasAtsUrl ||
    urlMeta.hasAtsDomain
  const isEasyApplyOnly = input.applicationMethod === 'easy-apply' && !hasDirectAts

  if (hasDirectAts) {
    const atsOffset = ghostPoints > 0 && isStaleAge ? -8 : 0
    ghostPoints = Math.max(0, ghostPoints + atsOffset)
    evidence.push({
      id: 'ghost-app-ats',
      name: 'Direct Company ATS / Careers Route',
      category: 'ghost',
      state: 'positive',
      title: 'Official Company Careers / ATS Route',
      detail:
        'Applications route through a company careers page or recognized enterprise ATS (Greenhouse, Lever, Workday, etc.).',
      explanation:
        'Direct ATS routing indicates structured corporate hiring workflows and partially offsets age-based ghost risk.',
      scoreImpact: atsOffset,
      citation: signalCitations.applicationMethod,
    })
  } else if (isEasyApplyOnly) {
    ghostPoints += 10
    evidence.push({
      id: 'ghost-app-easyonly',
      name: 'Aggregator-Only Application',
      category: 'ghost',
      state: 'negative',
      title: 'Easy-Apply / One-Click Route Only',
      detail: 'No direct company careers link or ATS route indicated.',
      explanation:
        'One-click aggregator applications are easier to leave running passively than dedicated ATS requisitions.',
      scoreImpact: +10,
      citation: signalCitations.applicationMethod,
    })
  } else if (input.applicationMethod === 'unknown') {
    evidence.push({
      id: 'ghost-app-unknown',
      name: 'Application Method',
      category: 'ghost',
      state: 'unknown',
      title: 'Application Route Unspecified',
      detail: 'No application route selected.',
      explanation: 'Unspecified application route is unverified and produces zero penalty.',
      scoreImpact: 0,
      citation: signalCitations.applicationMethod,
    })
  }

  // Recruiter Contact & Domain Alignment
  if (domainMatchesCompany) {
    const domainOffset = ghostPoints > 0 ? -6 : 0
    ghostPoints = Math.max(0, ghostPoints + domainOffset)
    evidence.push({
      id: 'ghost-domain-match',
      name: 'Company Domain Alignment',
      category: 'ghost',
      state: 'positive',
      title: 'Recruiter Domain Matches Company Name',
      detail: 'Contact email or URL domain aligns with the stated company name.',
      explanation:
        'Alignment between company name and corporate domain supports recruiter authenticity.',
      scoreImpact: domainOffset,
    })
  } else if (hasPersonalEmail && !hasCorporateEmail) {
    ghostPoints += 10
    evidence.push({
      id: 'ghost-personal-email',
      name: 'Unverified Personal Email Contact',
      category: 'ghost',
      state: 'negative',
      title: 'Uses Free Webmail Domain',
      detail: 'Contact address uses a consumer email provider rather than a corporate domain.',
      explanation:
        'Small startups occasionally use free webmail, so this is only a mild caution unless paired with financial or PII red flags.',
      scoreImpact: +10,
    })
  }

  // Detailed Role Structure Offset for Older Legitimate Roles
  if (
    parsed.hasResponsibilities &&
    parsed.hasRequirements &&
    parsed.wordCount >= 70 &&
    !parsed.ghostSignals.hasEvergreenLanguage
  ) {
    const detailOffset = ghostPoints > 0 && isStaleAge && !isReposted ? -8 : 0
    if (detailOffset < 0) {
      ghostPoints = Math.max(0, ghostPoints + detailOffset)
      evidence.push({
        id: 'ghost-detailed-offset',
        name: 'Specific Scoped Requisition',
        category: 'ghost',
        state: 'positive',
        title: 'Concrete Role Detail Offsets Posting Age',
        detail: 'Well-structured responsibilities and requirements reduce ghost-listing likelihood.',
        explanation:
          'Long-lived roles with specific technical expectations are sometimes hard-to-fill legitimate openings.',
        scoreImpact: detailOffset,
      })
    }
  }

  // Company Size Metadata (Informational / Zero Penalty on Unknown)
  if (input.companySize && input.companySize !== 'unknown') {
    evidence.push({
      id: 'ghost-company-size-known',
      name: 'Company Size Context',
      category: 'ghost',
      state: 'positive',
      title: `Reported Headcount: ${input.companySize} Employees`,
      detail: 'Company scale context supplied for manual cross-checking.',
      explanation:
        'Known company headcount makes it easier to cross-check open roles against public profiles.',
      scoreImpact: 0,
      citation: signalCitations.companySize,
    })
  } else {
    evidence.push({
      id: 'ghost-company-size-unknown',
      name: 'Company Size',
      category: 'ghost',
      state: 'unknown',
      title: 'Company Size Unspecified',
      detail: 'Employer headcount tier was not specified.',
      explanation: 'Missing company size carries zero penalty.',
      scoreImpact: 0,
      citation: signalCitations.companySize,
    })
  }

  const finalGhostRisk = Math.min(100, Math.max(0, ghostPoints))

  // -------------------------------------------------------------
  // 2. SCAM RISK EVALUATION (0 - 100)
  // -------------------------------------------------------------
  let scamPoints = 0

  if (
    parsed.scamSignals.hasPaymentRequest ||
    parsed.scamSignals.hasTrainingFee ||
    parsed.scamSignals.hasEquipmentPurchase
  ) {
    scamPoints += 50
    evidence.push({
      id: 'scam-fee-demand',
      name: 'Upfront Payment / Fee Demand',
      category: 'scam',
      state: 'negative',
      title: 'Financial Demand Detected',
      detail: `Detected: ${parsed.scamSignals.scamKeywordMatches.join(', ') || 'Upfront fee request'}`,
      explanation:
        'Legitimate employers do not require applicants to pay application fees, training costs, or equipment deposits.',
      scoreImpact: +50,
      citation: {
        finding:
          'Legitimate employers cover recruitment and onboarding costs. Demands for money or equipment purchases prior to work are strongly associated with job scams.',
        source: 'FTC Consumer Alert on Job Scams',
        searchQuery: 'employment scam application fee check cashing equipment purchase',
      },
    })
  }

  if (parsed.scamSignals.hasMoneyTransferOrCheck || parsed.scamSignals.hasCryptoPayment) {
    scamPoints += 50
    evidence.push({
      id: 'scam-fake-check',
      name: 'Fake Check / Crypto Transfer',
      category: 'scam',
      state: 'negative',
      title: 'Financial Transfer or Crypto Scheme',
      detail: 'Mentions check deposits, wire transfers, or cryptocurrency payments.',
      explanation:
        'Fake-check scams instruct victims to deposit a check and wire funds back before the check bounces.',
      scoreImpact: +50,
      citation: {
        finding:
          'Fake check recruitment scams are among the most financially damaging employment frauds reported to consumer protection agencies.',
        source: 'FBI Internet Crime Complaint Center (IC3)',
        searchQuery: 'job scam fake check wire transfer crypto reimbursement',
      },
    })
  }

  // Suspicious Contact Channels
  const contactText =
    (input.contactInfo || '').toLowerCase() + ' ' + (input.description || '').toLowerCase()
  const usesTelegram =
    input.applicationMethod === 'telegram' ||
    parsed.contactChannels.hasTelegram ||
    contactText.includes('telegram') ||
    contactText.includes('t.me/')
  const usesWhatsApp =
    input.applicationMethod === 'whatsapp' ||
    parsed.contactChannels.hasWhatsApp ||
    contactText.includes('whatsapp') ||
    contactText.includes('wa.me/')

  if (usesTelegram) {
    scamPoints += 35
    evidence.push({
      id: 'scam-telegram',
      name: 'Unverified Telegram Channel',
      category: 'scam',
      state: 'negative',
      title: 'Telegram Recruitment Channel',
      detail: 'Hiring communication routes through Telegram.',
      explanation:
        'Legitimate corporate recruitment typically uses verified email domains or official ATS portals rather than anonymous Telegram handles.',
      scoreImpact: +35,
      citation: {
        finding:
          'Scammers frequently use Telegram due to anonymous handles and encrypted direct messaging.',
        source: 'Better Business Bureau Scam Tracker',
        searchQuery: 'recruiter reaching out on telegram job scam',
      },
    })
  } else if (usesWhatsApp) {
    const pts = scamPoints > 0 || hasPersonalEmail ? 25 : 15
    scamPoints += pts
    evidence.push({
      id: 'scam-whatsapp',
      name: 'Messaging App Recruitment',
      category: 'scam',
      state: 'negative',
      title: 'WhatsApp Recruitment Channel',
      detail: 'Application or contact routes via WhatsApp.',
      explanation:
        'While some local/regional employers use WhatsApp, verify the employer independently and never send fees or sensitive ID documents over chat.',
      scoreImpact: +pts,
      citation: {
        finding:
          'Messaging apps lack corporate domain verification, making independent company verification important.',
        source: 'Better Business Bureau Scam Tracker',
        searchQuery: 'recruiter reaching out on whatsapp job verification',
      },
    })
  }

  if (parsed.scamSignals.hasSensitiveDataUpfront) {
    scamPoints += 40
    evidence.push({
      id: 'scam-pii-upfront',
      name: 'Premature Sensitive Data Request',
      category: 'scam',
      state: 'negative',
      title: 'Banking / PII Details Requested Early',
      detail: 'Requests bank details, SSN, or passport copies before a verified formal offer.',
      explanation:
        'Sensitive identity and banking documents should only be collected through verified onboarding after a formal employment offer.',
      scoreImpact: +40,
      citation: {
        finding:
          'Identity theft scams often disguise early document collection as standard recruitment screening.',
        source: 'Identity Theft Resource Center',
        searchQuery: 'job application asking for ssn bank account before offer',
      },
    })
  }

  if (parsed.scamSignals.hasUnrealisticIncomeClaim) {
    scamPoints += 25
    evidence.push({
      id: 'scam-unrealistic-pay',
      name: 'Unrealistic Income Claim',
      category: 'scam',
      state: 'negative',
      title: 'Extremely High Pay for Minimal Work',
      detail: 'Promises high guaranteed income for simple tasks or minimal effort.',
      explanation:
        'Offers of high guaranteed payouts with no experience are a common lure for task-based advance-fee scams.',
      scoreImpact: +25,
      citation: {
        finding:
          'Task-based work scams promise high hourly or daily rates for minimal work to entice victims into depositing funds.',
        source: 'Global Anti-Scam Alliance',
        searchQuery: 'job scam high daily pay simple tasks no experience',
      },
    })
  }

  if (urlMeta.isShortener) {
    scamPoints += 10
    evidence.push({
      id: 'scam-url-shortener',
      name: 'Shortened Posting URL',
      category: 'scam',
      state: 'negative',
      title: 'Obfuscated / Shortened URL Used',
      detail: `URL hostname (${urlMeta.hostname}) uses a link shortener.`,
      explanation:
        'Link shorteners mask the final destination domain. Verify the target domain before entering personal details.',
      scoreImpact: +10,
    })
  }

  if (scamPoints === 0) {
    evidence.push({
      id: 'scam-clean',
      name: 'No Scam Markers Flagged',
      category: 'scam',
      state: 'positive',
      title: 'No Common Fraud Indicators Detected',
      detail: 'No fee demands, check-cashing language, or premature PII requests found in supplied text.',
      explanation:
        'Absence of known scam keywords does not guarantee legitimacy—always verify employer identity independently.',
      scoreImpact: 0,
    })
  }

  const finalScamRisk = Math.min(100, Math.max(0, scamPoints))

  // -------------------------------------------------------------
  // 3. JOB QUALITY EVALUATION (0 - 100)
  // Higher score = More complete and specific posting
  // -------------------------------------------------------------
  let qualityPoints = 0

  // Title Quality
  if (input.jobTitle.trim().length > 0) {
    if (parsed.titleQuality.isSpammy || parsed.titleQuality.score < 4) {
      qualityPoints -= 5
      evidence.push({
        id: 'quality-title-weak',
        name: 'Promotional or Unclear Title',
        category: 'quality',
        state: 'negative',
        title: 'Title Contains Spammy or Unclear Phrasing',
        detail: parsed.titleQuality.detail,
        explanation:
          'Promotional wording, excessive punctuation, or crammed role lists reduce posting clarity.',
        scoreImpact: -5,
      })
    } else if (parsed.titleQuality.score >= 8) {
      qualityPoints += 10
      evidence.push({
        id: 'quality-title',
        name: 'Clear Role Title',
        category: 'quality',
        state: 'positive',
        title: 'Well-Defined Position Title',
        detail: `Role title: "${input.jobTitle.trim()}"`,
        explanation: 'A specific professional title establishes clear role accountability.',
        scoreImpact: +10,
      })
    } else {
      qualityPoints += 5
      evidence.push({
        id: 'quality-title-generic',
        name: 'Generic Role Title',
        category: 'quality',
        state: 'positive',
        title: 'Basic Role Title Provided',
        detail: parsed.titleQuality.detail,
        explanation: 'A role title is present, though slightly generic.',
        scoreImpact: +5,
      })
    }
  }

  // Description Substance & Depth
  if (!parsed.hasText) {
    evidence.push({
      id: 'quality-desc-missing',
      name: 'Description Text',
      category: 'quality',
      state: 'unknown',
      title: 'No Job Description Supplied',
      detail: 'Paste the full description text to evaluate duties, requirements, and clarity.',
      explanation: 'Without description text, posting quality cannot be fully assessed.',
      scoreImpact: 0,
    })
  } else if (parsed.wordCount >= 120) {
    qualityPoints += 20
    evidence.push({
      id: 'quality-desc-detailed',
      name: 'Substantial Role Description',
      category: 'quality',
      state: 'positive',
      title: 'Detailed Description Length',
      detail: `${parsed.wordCount} words providing substantive role context.`,
      explanation: 'Detailed descriptions indicate a thoughtfully scoped position.',
      scoreImpact: +20,
      citation: signalCitations.descriptionLength,
    })
  } else if (parsed.wordCount >= 40) {
    qualityPoints += 10
    evidence.push({
      id: 'quality-desc-moderate',
      name: 'Moderate Description Length',
      category: 'quality',
      state: 'positive',
      title: 'Concise Description Provided',
      detail: `${parsed.wordCount} words supplied.`,
      explanation: 'Contains basic context, though fuller detail improves clarity.',
      scoreImpact: +10,
      citation: signalCitations.descriptionLength,
    })
  } else {
    qualityPoints += 3
    evidence.push({
      id: 'quality-desc-brief',
      name: 'Very Brief Description',
      category: 'quality',
      state: 'negative',
      title: 'Minimal Role Information',
      detail: `Only ${parsed.wordCount} words provided.`,
      explanation: 'Very short postings often omit essential scope, expectations, and team context.',
      scoreImpact: +3,
      citation: signalCitations.descriptionLength,
    })
  }

  // Responsibilities
  if (parsed.hasResponsibilities) {
    qualityPoints += 25
    evidence.push({
      id: 'quality-resp',
      name: 'Detailed Responsibilities',
      category: 'quality',
      state: 'positive',
      title: 'Concrete Role Scope & Duties',
      detail: `${parsed.responsibilityCount > 0 ? parsed.responsibilityCount + ' explicit duties' : 'Core responsibilities outlined'}.`,
      explanation: 'Detailed responsibilities demonstrate a clearly scoped position.',
      scoreImpact: +25,
    })
  } else if (parsed.hasText) {
    evidence.push({
      id: 'quality-resp-missing',
      name: 'Vague Responsibilities',
      category: 'quality',
      state: 'negative',
      title: 'Missing Core Responsibilities',
      detail: 'No specific day-to-day duties or deliverables detected in description.',
      explanation: 'Postings without clear duties make candidate fit evaluation difficult.',
      scoreImpact: 0,
    })
  }

  // Requirements
  if (parsed.hasRequirements) {
    qualityPoints += 20
    evidence.push({
      id: 'quality-req',
      name: 'Explicit Qualifications',
      category: 'quality',
      state: 'positive',
      title: 'Clear Skills & Experience Metrics',
      detail: 'Outlines specific skills, education, or experience prerequisites.',
      explanation: 'Explicit requirements support structured candidate screening.',
      scoreImpact: +20,
    })
  } else if (parsed.hasText) {
    evidence.push({
      id: 'quality-req-missing',
      name: 'Missing Qualifications',
      category: 'quality',
      state: 'negative',
      title: 'No Explicit Requirements Section',
      detail: 'No clear skills or experience criteria detected.',
      explanation: 'Legitimate requisitions usually specify baseline qualifications.',
      scoreImpact: 0,
    })
  }

  // Compensation Disclosure
  if (input.salaryMentioned === 'yes' || parsed.hasSalary) {
    qualityPoints += 15
    evidence.push({
      id: 'quality-salary',
      name: 'Transparent Compensation',
      category: 'quality',
      state: 'positive',
      title: 'Salary / Compensation Disclosed',
      detail: parsed.extractedSalaryText
        ? `Disclosed pay: ${parsed.extractedSalaryText}`
        : 'Compensation information stated.',
      explanation: 'Disclosing compensation improves transparency and suggests budgeted headcount.',
      scoreImpact: +15,
      citation: signalCitations.salaryMentioned,
    })
  } else if (input.salaryMentioned === 'no') {
    qualityPoints -= 5
    evidence.push({
      id: 'quality-salary-missing',
      name: 'Compensation Undisclosed',
      category: 'quality',
      state: 'negative',
      title: 'No Pay Range Provided',
      detail: 'Listing omits salary ranges.',
      explanation:
        'Missing compensation reduces posting transparency, though it does not prove a job is fake.',
      scoreImpact: -5,
      citation: signalCitations.salaryMentioned,
    })
  } else {
    evidence.push({
      id: 'quality-salary-unknown',
      name: 'Compensation Status',
      category: 'quality',
      state: 'unknown',
      title: 'Salary Status Unspecified',
      detail: 'Salary presence was not specified or detected.',
      explanation: 'Unspecified salary status is held neutral.',
      scoreImpact: 0,
      citation: signalCitations.salaryMentioned,
    })
  }

  // Location / Work Arrangement & Employment Type
  if (parsed.hasLocation || parsed.workArrangement !== 'unspecified') {
    qualityPoints += 10
    evidence.push({
      id: 'quality-location',
      name: 'Clear Work Arrangement',
      category: 'quality',
      state: 'positive',
      title: `Work Arrangement: ${parsed.workArrangement.toUpperCase()}`,
      detail: 'Work arrangement or location expectations are stated.',
      explanation: 'Clear logistics help candidates confirm eligibility and attendance terms.',
      scoreImpact: +10,
    })
  }

  if (parsed.hasEmploymentType) {
    qualityPoints += 5
    evidence.push({
      id: 'quality-emp-type',
      name: 'Employment Type Stated',
      category: 'quality',
      state: 'positive',
      title: 'Contract / Full-Time Status Clear',
      detail: 'Posting specifies employment type (e.g. full-time, contract).',
      explanation: 'Explicit engagement terms add structural clarity.',
      scoreImpact: +5,
    })
  }

  // Quality Buzzword Penalty
  if (parsed.qualitySignals.vagueStrength === 3) {
    qualityPoints -= 15
    evidence.push({
      id: 'quality-vague-penalty',
      name: 'Low-Substance Buzzwords',
      category: 'quality',
      state: 'negative',
      title: 'Clichés Replace Concrete Details',
      detail: `Excessive buzzwords (${parsed.qualitySignals.vagueCount}) with weak role specifics.`,
      explanation: 'Heavy cliché usage without duties or requirements reduces posting quality.',
      scoreImpact: -15,
      citation: signalCitations.vagueLanguage,
    })
  } else if (parsed.qualitySignals.vagueStrength === 2) {
    qualityPoints -= 8
    evidence.push({
      id: 'quality-vague-minor',
      name: 'Generic Buzzword Density',
      category: 'quality',
      state: 'negative',
      title: 'Moderate Generic Phrasing',
      detail: `${parsed.qualitySignals.vagueCount} generic buzzwords detected.`,
      explanation: 'A high ratio of buzzwords to concrete specifics lowers clarity.',
      scoreImpact: -8,
      citation: signalCitations.vagueLanguage,
    })
  }

  const finalJobQuality = Math.min(100, Math.max(0, qualityPoints))

  // -------------------------------------------------------------
  // 4. EVIDENCE COVERAGE (CONFIDENCE INDICATOR)
  // Distinct from statistical prediction accuracy!
  // -------------------------------------------------------------
  const coverageChecks: { label: string; weight: number; credit: number }[] = [
    {
      label: 'Job description text',
      weight: 2.5,
      credit: !parsed.hasText ? 0 : parsed.wordCount >= 40 ? 1 : 0.5,
    },
    { label: 'Job title', weight: 1, credit: input.jobTitle.trim().length > 2 ? 1 : 0 },
    { label: 'Company name', weight: 1, credit: input.companyName.trim().length > 1 ? 1 : 0 },
    { label: 'Posting age', weight: 1, credit: input.postingAge !== 'unknown' ? 1 : 0 },
    {
      label: 'Salary disclosure',
      weight: 1,
      credit: input.salaryMentioned !== 'unknown' || parsed.hasSalary ? 1 : 0,
    },
    {
      label: 'Application method',
      weight: 1,
      credit:
        input.applicationMethod !== 'unknown' || parsed.contactChannels.hasAtsUrl || urlMeta.hasAtsDomain
          ? 1
          : 0,
    },
    { label: 'Reposted status', weight: 1, credit: input.reposted !== 'not-sure' ? 1 : 0 },
    {
      label: 'Company size or contact/URL',
      weight: 1.5,
      credit:
        (input.companySize && input.companySize !== 'unknown' ? 0.5 : 0) +
        (contactRaw.length > 0 || allEmails.length > 0 || urlMeta.hasUrl ? 0.5 : 0),
    },
  ]

  const totalWeight = coverageChecks.reduce((acc, c) => acc + c.weight, 0)
  const coveredWeight = coverageChecks.reduce((acc, c) => acc + c.weight * c.credit, 0)
  const coverageScore = Math.round((coveredWeight / totalWeight) * 100)
  const evaluatedSignals = coverageChecks.filter((c) => c.credit >= 0.5).length
  const totalSignals = coverageChecks.length
  const missingSignals = totalSignals - evaluatedSignals
  const missingFields = coverageChecks.filter((c) => c.credit === 0).map((c) => c.label)

  const coverageLevel =
    coverageScore >= 75 ? 'high' : coverageScore >= 45 ? 'moderate' : 'low'

  const confidence: ConfidenceMetrics = {
    score: coverageScore,
    level: coverageLevel,
    evaluatedSignals,
    totalSignals,
    missingSignals,
    missingFields,
    summary: `Evidence coverage is ${coverageScore}% (${evaluatedSignals} of ${totalSignals} input areas supplied). This reflects how much information was available to inspect—not prediction accuracy.`,
  }

  // -------------------------------------------------------------
  // 5. VERDICT GENERATOR (Nuanced & Responsible)
  // -------------------------------------------------------------
  let verdictTitle = 'Standard Structural Profile — Verify Independently'
  let summary =
    'Supplied text shows standard posting structure without strong ghost or scam markers. Always confirm active hiring on the company website.'

  if (finalScamRisk > 40) {
    verdictTitle = 'High Caution — Potential Scam Indicators Detected'
    summary =
      'Multiple signals associated with recruitment fraud (such as fee requests, check/transfer wording, or unverified messaging channels) were flagged. Do not send money or sensitive documents.'
  } else if (finalGhostRisk >= 60) {
    verdictTitle = 'Elevated Ghost Indicators — Verify Before Investing Heavy Effort'
    summary =
      'Multiple indicators (such as reposting, extended posting age, or talent-pool phrasing) suggest this could be a stale or pipeline listing rather than an urgent hire.'
  } else if (finalGhostRisk >= 35 || finalScamRisk >= 15) {
    verdictTitle = 'Moderate Caution — Mixed Signals Detected'
    summary =
      'Some warning indicators were detected in the supplied details. Cross-check the role on the employer’s official careers page before applying.'
  } else if (finalJobQuality < 40) {
    verdictTitle = 'Incomplete / Low Detail Posting — Needs Clarification'
    summary =
      'The listing lacks detailed duties, requirements, or clarity. While no fraud markers were flagged, confirm the actual role scope with the employer.'
  } else {
    verdictTitle = 'Low Detected Risk — Structurally Detailed Listing'
    summary =
      'The supplied text includes concrete role details and no major flagged risk markers. Results remain automated indicators, so verify employer authenticity independently.'
  }

  const strongestWarnings = evidence
    .filter((e) => e.state === 'negative')
    .sort((a, b) => Math.abs(b.scoreImpact) - Math.abs(a.scoreImpact))

  const positiveEvidence = evidence.filter((e) => e.state === 'positive')
  const unverifiedSignals = evidence.filter((e) => e.state === 'unknown')

  return {
    ghostRisk: finalGhostRisk,
    scamRisk: finalScamRisk,
    jobQuality: finalJobQuality,
    verdict: verdictTitle,
    summary,
    confidence,
    strongestWarnings,
    positiveEvidence,
    unverifiedSignals,
    allEvidence: evidence,
  }
}
