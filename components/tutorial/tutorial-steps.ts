export interface TutorialStep {
  id: string
  targetSelector: string
  title: string
  description: string
  preferredPosition?: 'top' | 'bottom' | 'left' | 'right'
  route?: string
  badgeText?: string
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    targetSelector: '[data-tutorial="welcome"]',
    title: 'Welcome to GhostFilter',
    description:
      'GhostFilter helps you evaluate job postings before applying. It looks for signals that may indicate ghost hiring, potential scams, or poor job quality.',
    preferredPosition: 'bottom',
    route: '/',
    badgeText: 'STEP 1 OF 10 // WELCOME',
  },
  {
    id: 'analyze-job',
    targetSelector: '[data-tutorial="job-description"]',
    title: 'Analyze a Job Posting',
    description:
      'Paste the full job description and enter any known details (title, company, posting age, pay, and application method). Adding more relevant details improves evidence coverage.',
    preferredPosition: 'bottom',
    route: '/check',
    badgeText: 'STEP 2 OF 10 // SCAN INPUT',
  },
  {
    id: 'ghost-risk',
    targetSelector: '[data-tutorial="risk-score"]',
    title: 'Understand Ghost Risk',
    description:
      'Ghost Risk estimates signs that a listing may be stale or passive. Example: a role open 90+ days, marked as repeatedly reposted, and using "talent pool" wording scores higher.',
    preferredPosition: 'top',
    route: '/check',
    badgeText: 'STEP 3 OF 10 // GHOST RISK',
  },
  {
    id: 'scam-risk',
    targetSelector: '[data-tutorial="risk-score"]',
    title: 'Understand Scam Risk',
    description:
      'Scam Risk looks for suspicious recruitment behavior—like upfront fees, check-cashing requests, or Telegram-only interviews—distinct from ordinary posting weaknesses such as missing salary.',
    preferredPosition: 'top',
    route: '/check',
    badgeText: 'STEP 4 OF 10 // SCAM RISK',
  },
  {
    id: 'job-quality',
    targetSelector: '[data-tutorial="risk-score"]',
    title: 'Understand Job Quality',
    description:
      'Job Quality measures how clear and informative a posting is—checking for concrete responsibilities, explicit requirements, compensation disclosure, and work logistics.',
    preferredPosition: 'top',
    route: '/check',
    badgeText: 'STEP 5 OF 10 // JOB QUALITY',
  },
  {
    id: 'evidence',
    targetSelector: '[data-tutorial="evidence"]',
    title: 'Understand Evidence States',
    description:
      'Every check is sorted into Positive, Negative, or Unknown. Unknown simply means a detail was not provided—it is never treated as suspicious or penalized.',
    preferredPosition: 'top',
    route: '/check',
    badgeText: 'STEP 6 OF 10 // EVIDENCE',
  },
  {
    id: 'investigate',
    targetSelector: 'main h1',
    title: 'Investigate Companies & Repeats',
    description:
      'Use the Duplicate Detector during scans to spot repeated postings in your history, and use this Company Verification Checklist to track your own research on domains, recruiters, and careers pages.',
    preferredPosition: 'bottom',
    route: '/company-check',
    badgeText: 'STEP 7 OF 10 // VERIFY',
  },
  {
    id: 'track-applications',
    targetSelector: '[data-tutorial="outcome"]',
    title: 'Save & Track Applications',
    description:
      'Save scanned jobs to History to track 11 application statuses (Applied, Interview, Rejected, No Response, and more), store private notes, and spot follow-ups.',
    preferredPosition: 'bottom',
    route: '/history',
    badgeText: 'STEP 8 OF 10 // HISTORY',
  },
  {
    id: 'insights-privacy',
    targetSelector: '[data-tutorial="insights"]',
    title: 'Explore Insights & Privacy',
    description:
      'Insights turns your saved history into response and interview rates without double-counting duplicate scans. All job records stay in browser localStorage and can be backed up in Settings.',
    preferredPosition: 'bottom',
    route: '/insights',
    badgeText: 'STEP 9 OF 10 // INSIGHTS',
  },
  {
    id: 'limitations',
    targetSelector: 'footer',
    title: 'Important Limitations',
    description:
      'GhostFilter provides automated heuristic indicators only. It cannot guarantee a job is genuine or confirm real-time hiring status—always verify employers independently before sharing personal info.',
    preferredPosition: 'top',
    route: '/',
    badgeText: 'STEP 10 OF 10 // LIMITATIONS',
  },
]
