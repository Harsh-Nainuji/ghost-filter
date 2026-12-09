import type {
  CompanyCheckItem,
  CompanyCheckItemId,
  CompanyVerificationRecord,
} from '@/types'

export const CHECKLIST_TEMPLATES: {
  id: CompanyCheckItemId
  label: string
  description: string
  guidance: string
}[] = [
  {
    id: 'company-website',
    label: 'Company website',
    description: 'Confirm the official company domain exists and matches the employer name.',
    guidance:
      'HTTPS or a polished site does not guarantee legitimacy. Check domain age, spelling (watch for lookalike typos), and real product/service details.',
  },
  {
    id: 'official-email',
    label: 'Official company email',
    description: 'Verify recruiter emails use the official company domain rather than free webmail.',
    guidance:
      'Corporate domains are stronger than generic Gmail/Yahoo addresses, though email headers can still be spoofed—cross-verify on the company site.',
  },
  {
    id: 'careers-page',
    label: 'Official careers page',
    description: 'Check if this exact job title and requisition appear on the employer’s careers portal.',
    guidance:
      'Active roles listed on aggregators are usually mirrored on the employer’s official ATS or careers page.',
  },
  {
    id: 'public-presence',
    label: 'Company presence and public information',
    description: 'Review public profiles, business registries, employee history, and recent news.',
    guidance:
      'Look for consistent leadership, verified employees, and independent press or customer footprint.',
  },
  {
    id: 'recruiter-identity',
    label: 'Recruiter identity',
    description: 'Confirm the recruiter or hiring manager visibly works for the company.',
    guidance:
      'Verify their profile history matches the company and beware of newly created accounts or refusal to use video/corporate channels.',
  },
  {
    id: 'contact-info',
    label: 'Contact information',
    description: 'Check phone numbers, office locations, and interview channels against official sources.',
    guidance:
      'Watch out for interviews conducted exclusively via text chat on Telegram/WhatsApp or unverified numbers.',
  },
  {
    id: 'upfront-payments',
    label: 'Requests for upfront payments',
    description: 'Confirm no fees, equipment deposits, check cashing, or crypto transfers are requested.',
    guidance:
      'Legitimate employers never ask candidates to pay for training, background checks, or equipment purchases.',
  },
  {
    id: 'posting-consistency',
    label: 'Consistency between company and job posting information',
    description: 'Verify pay range, scope, location, and application route align with the company’s actual business.',
    guidance:
      'Mismatched salaries, copied descriptions from unrelated firms, or broken apply links warrant extra caution.',
  },
]

export function createCompanyChecklist(
  companyName: string,
  options?: { jobId?: string; jobTitle?: string; initialUrl?: string }
): CompanyVerificationRecord {
  const now = new Date().toISOString()
  const items: CompanyCheckItem[] = CHECKLIST_TEMPLATES.map((tpl) => ({
    id: tpl.id,
    label: tpl.label,
    description: tpl.description,
    status: 'unknown',
    url: tpl.id === 'careers-page' && options?.initialUrl ? options.initialUrl : '',
    notes: '',
  }))

  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `chk_${Date.now()}`,
    companyName: companyName.trim() || 'Unspecified Company',
    jobId: options?.jobId,
    jobTitle: options?.jobTitle,
    items,
    overallNotes: '',
    createdAt: now,
    updatedAt: now,
  }
}

export function normalizeChecklistItems(items?: CompanyCheckItem[]): CompanyCheckItem[] {
  const byId = new Map((items || []).map((item) => [item.id, item]))
  return CHECKLIST_TEMPLATES.map((tpl) => {
    const existing = byId.get(tpl.id)
    return {
      id: tpl.id,
      label: tpl.label,
      description: tpl.description,
      status: existing?.status || 'unknown',
      url: existing?.url || '',
      notes: existing?.notes || '',
    }
  })
}

export function summarizeChecklist(record: CompanyVerificationRecord): {
  verified: number
  suspicious: number
  unknown: number
  notApplicable: number
  total: number
  completedCount: number
} {
  let verified = 0
  let suspicious = 0
  let unknown = 0
  let notApplicable = 0

  for (const item of record.items) {
    if (item.status === 'verified') verified++
    else if (item.status === 'suspicious') suspicious++
    else if (item.status === 'not-applicable') notApplicable++
    else unknown++
  }

  return {
    verified,
    suspicious,
    unknown,
    notApplicable,
    total: record.items.length,
    completedCount: verified + suspicious + notApplicable,
  }
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return false
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
