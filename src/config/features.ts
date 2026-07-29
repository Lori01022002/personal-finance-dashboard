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
