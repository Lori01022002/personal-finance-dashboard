export const FEATURES = {
  importStatements: false,
  budgets: false,
  investments: false,
  goals: false,
  dashboardCustomization: false,
  statistics: false,
} as const

export const HIDDEN_LAUNCH_SECTIONS = new Set([
  'Importa',
  'Budget',
  'Investimenti',
  'Obiettivi',
  'Statistiche',
])

export function isLaunchSectionEnabled(section: string) {
  return !HIDDEN_LAUNCH_SECTIONS.has(section)
}


export const PLAN_LIMITS = {
  maxAccounts: 4,
} as const

export const ACCOUNT_LIMIT_MESSAGE = 'Non è possibile creare altri conti. Hai raggiunto il numero massimo consentito.'

export function hasReachedAccountLimit(accountCount: number) {
  return Number.isFinite(PLAN_LIMITS.maxAccounts) && accountCount >= PLAN_LIMITS.maxAccounts
}
