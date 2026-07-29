import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Landmark, Plus,
  Search, Sparkles, TrendingDown, TrendingUp, WalletCards, X, Settings2, ChevronUp, ChevronDown, Eye, EyeOff, RotateCcw, Columns2, Maximize2, GripVertical,
  CircleAlert, Lightbulb, PiggyBank, Utensils, Gauge, Target, Pencil, Trash2, Check, Upload, FileSpreadsheet, FileText, CheckCircle2, Image as ImageIcon, ScanLine, BarChart3, Camera, LockKeyhole, Copy, LifeBuoy, Shield, Sun, Moon, Monitor, Download, Tags, Palette, AlertTriangle, ExternalLink, Mail, Bug, HelpCircle, Info, Smartphone, BellRing, UserRound, WandSparkles, Power,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Account, AccountType, Category, Transaction, TransactionKind } from '../types/finance'
import { Card } from '../components/Card'
import { AppShell, type FinanceNotification, type GlobalSearchResult } from '../components/layout/AppShell'
import { FEATURES, PLAN_LIMITS, hasReachedAccountLimit, isLaunchSectionEnabled } from '../config/features'
import { APP_INFO } from '../config/appInfo'
import { FinanceLane } from '../components/FinanceLane'
import { QuickStat } from '../components/QuickStat'
import { TransactionItem } from '../components/TransactionItem'
import { EmptyState } from '../components/EmptyState'
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.js'
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.js?url'

GlobalWorkerOptions.workerSrc = pdfWorker

const supportedCurrencies = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD', 'JPY'] as const
type CurrencyCode = typeof supportedCurrencies[number]
const currencyLabels: Record<CurrencyCode, string> = { EUR: 'Euro', USD: 'Dollaro USA', GBP: 'Sterlina', CHF: 'Franco svizzero', AUD: 'Dollaro australiano', CAD: 'Dollaro canadese', JPY: 'Yen giapponese' }
const formatMoney = (value: number, currency: string = 'EUR', compact = false) => new Intl.NumberFormat('it-IT', { style: 'currency', currency, maximumFractionDigits: compact ? 0 : currency === 'JPY' ? 0 : 2 }).format(value)
const euro = { format: (value: number) => formatMoney(value, 'EUR') }
const shortEuro = { format: (value: number) => formatMoney(value, 'EUR', true) }
const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
const today = () => new Date().toISOString().slice(0, 10)

const defaultCategories = [
  ['Stipendio', 'income', '💼', '#34d399'], ['Rimborsi', 'income', '↩️', '#22d3ee'], ['Altro', 'income', '＋', '#a78bfa'],
  ['Spesa', 'expense', '🛒', '#f59e0b'], ['Ristoranti', 'expense', '🍽️', '#fb7185'], ['Trasporti', 'expense', '🚗', '#60a5fa'],
  ['Casa', 'expense', '🏠', '#c084fc'], ['Sport', 'expense', '🏋️', '#2dd4bf'], ['Shopping', 'expense', '🛍️', '#f472b6'],
  ['Salute', 'expense', '❤️', '#ef4444'], ['Viaggi', 'expense', '✈️', '#38bdf8'], ['Altro', 'expense', '•••', '#94a3b8'],
] as const

const accountTypeLabels: Record<AccountType, string> = {
  bank: 'Conto corrente', cash: 'Contanti', debit_card: 'Carta di debito', credit_card: 'Carta di credito', savings: 'Risparmio', investment: 'Investimenti',
}

type FilterPeriod = 'all' | 'month' | 'week' | 'today'
type RecurrenceFrequency = 'none' | 'weekly' | 'monthly' | 'yearly'
type TxDraft = { id?: string; account_id: string; currency: string; kind: TransactionKind; amount: string; category_id: string; description: string; transaction_date: string; recurrence: RecurrenceFrequency; recurrence_end: string }
type RecurringTransaction = { id: string; user_id: string; account_id: string; category_id: string | null; currency?: string; kind: TransactionKind; amount: number; description: string | null; frequency: Exclude<RecurrenceFrequency, 'none'>; start_date: string; next_run_date: string; end_date: string | null; is_active: boolean; created_at: string; updated_at: string }
type DetectedRecurringPayment = { id: string; merchant: string; displayName: string; amount: number; currency: string; frequency: 'weekly' | 'monthly' | 'yearly'; lastDate: string; nextDate: string; occurrences: number; categoryName: string; confidence: number; isSubscription: boolean }
type DashboardWidgetId = 'feed' | 'goals' | 'patrimony' | 'summary' | 'metrics' | 'lanes' | 'insights' | 'upcoming' | 'accounts' | 'recent'
type DashboardWidgetSize = 'half' | 'full'
type FinancialGoal = { id: string; name: string; emoji: string; target: number; saved: number; createdAt: string }
type GoalDraft = { id?: string; name: string; emoji: string; target: string; saved: string }
type ImportRow = { id: string; date: string; description: string; amount: number; kind: TransactionKind; category_id: string; selected: boolean; duplicate?: boolean; learned?: boolean }
type CategoryBudget = { categoryId: string; limit: number }
type CategorizationRule = { id: string; user_id: string; match_text: string; display_name: string | null; category_id: string; kind: TransactionKind; is_active: boolean; priority: number; created_at: string; updated_at: string }
type CategoryDraft = { id?: string; name: string; kind: TransactionKind; icon: string; color: string }
type InvestmentAsset = { id: string; name: string; symbol: string; type: 'stock' | 'etf' | 'crypto' | 'bond' | 'fund' | 'other'; quantity: number; averagePrice: number; currentPrice: number; createdAt: string }
type InvestmentDraft = { id?: string; name: string; symbol: string; type: InvestmentAsset['type']; quantity: string; averagePrice: string; currentPrice: string }
type UserProfile = { first_name: string; last_name: string; birth_year: string; phone: string }
type AppTheme = 'dark' | 'light' | 'system'
type AppPreferences = { startPage: 'Panoramica' | 'Conti' | 'Movimenti'; showNotifications: boolean; theme: AppTheme; baseCurrency: CurrencyCode; exchangeRates: Record<string, number>; autoUpdateExchangeRates: boolean; exchangeRatesUpdatedAt?: string; exchangeRatesDate?: string }

const dashboardWidgetDefinitions: { id: DashboardWidgetId; label: string; description: string }[] = [
  { id: 'feed', label: 'Finance Feed', description: 'Una lettura immediata e narrativa di ciò che sta succedendo ai tuoi soldi.' },
  { id: 'goals', label: 'Obiettivi finanziari', description: 'Traguardi, avanzamento e data stimata di raggiungimento.' },
  { id: 'patrimony', label: 'Patrimonio e andamento', description: 'Saldo complessivo e andamento degli ultimi 30 giorni.' },
  { id: 'summary', label: 'Riepilogo mensile', description: 'Entrate, uscite, risparmio e numero di conti.' },
  { id: 'metrics', label: 'Metriche rapide', description: 'Cash flow, media giornaliera, giorno più costoso e ultima entrata.' },
  { id: 'lanes', label: 'Corsie di spesa', description: 'Distribuzione delle uscite per categoria.' },
  { id: 'insights', label: 'In sintesi', description: 'Indicazioni immediate generate dai tuoi dati.' },
  { id: 'upcoming', label: 'Prossime scadenze', description: 'Entrate e uscite ricorrenti previste nei prossimi giorni.' },
  { id: 'accounts', label: 'Disponibilità conti', description: 'Saldo aggiornato dei conti collegati.' },
  { id: 'recent', label: 'Ultimi movimenti', description: 'Le operazioni registrate più di recente.' },
]

const defaultDashboardOrder = dashboardWidgetDefinitions.map(widget => widget.id)
const resizableWidgets: DashboardWidgetId[] = ['goals', 'metrics', 'lanes', 'insights', 'upcoming', 'accounts', 'recent']
const defaultWidgetSizes: Record<DashboardWidgetId, DashboardWidgetSize> = { feed: 'full', goals: 'full', patrimony: 'full', summary: 'full', metrics: 'full', lanes: 'full', insights: 'full', upcoming: 'full', accounts: 'full', recent: 'full' }
const legacyDashboardPreferencesKey = 'finance-os-dashboard-preferences-v09'
const emptyDraft = (): TxDraft => ({ account_id: '', currency: 'EUR', kind: 'expense', amount: '', category_id: '', description: '', transaction_date: today(), recurrence: 'none', recurrence_end: '' })
const emptyGoalDraft = (): GoalDraft => ({ name: '', emoji: '🎯', target: '', saved: '' })
const emptyInvestmentDraft = (): InvestmentDraft => ({ name: '', symbol: '', type: 'etf', quantity: '', averagePrice: '', currentPrice: '' })
const emptyCategoryDraft = (): CategoryDraft => ({ name: '', kind: 'expense', icon: '🏷️', color: '#60a5fa' })

export function DashboardPage({ user }: { user: User }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categorizationRules, setCategorizationRules] = useState<CategorizationRule[]>([])
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft>(emptyCategoryDraft())
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false)
  const [rulesEditorOpen, setRulesEditorOpen] = useState(false)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([])
  const upcomingHorizonStorageKey = `finance-os-upcoming-horizon-${user.id}`
  const [upcomingHorizon, setUpcomingHorizon] = useState<7 | 15 | 30 | 90>(() => {
    const stored = Number(localStorage.getItem(`finance-os-upcoming-horizon-${user.id}`))
    return ([7, 15, 30, 90].includes(stored) ? stored : 30) as 7 | 15 | 30 | 90
  })
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<FilterPeriod>('all')
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all')
  const [accountFilter, setAccountFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const preferencesStorageKey = `finance-os-app-preferences-${user.id}`
  const [preferences, setPreferences] = useState<AppPreferences>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(`finance-os-app-preferences-${user.id}`) || '{}') as Partial<AppPreferences>
      return { startPage: stored.startPage || 'Panoramica', showNotifications: stored.showNotifications ?? true, theme: stored.theme || 'dark', baseCurrency: stored.baseCurrency || 'EUR', exchangeRates: { EUR: 1, USD: 0.92, GBP: 1.18, CHF: 1.04, AUD: 0.56, CAD: 0.67, JPY: 0.0058, ...(stored.exchangeRates || {}) }, autoUpdateExchangeRates: stored.autoUpdateExchangeRates ?? true, exchangeRatesUpdatedAt: stored.exchangeRatesUpdatedAt, exchangeRatesDate: stored.exchangeRatesDate }
    } catch { return { startPage: 'Panoramica', showNotifications: true, theme: 'dark', baseCurrency: 'EUR', exchangeRates: { EUR: 1, USD: 0.92, GBP: 1.18, CHF: 1.04, AUD: 0.56, CAD: 0.67, JPY: 0.0058 }, autoUpdateExchangeRates: true } }
  })
  const [exchangeRatesUpdating, setExchangeRatesUpdating] = useState(false)
  const [exchangeRatesError, setExchangeRatesError] = useState('')

  async function updateExchangeRates(silent = false) {
    if (exchangeRatesUpdating) return
    setExchangeRatesUpdating(true)
    if (!silent) setExchangeRatesError('')
    try {
      const symbols = supportedCurrencies.filter(code => code !== 'EUR').join(',')
      const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=EUR&symbols=${symbols}`, { headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(`Servizio cambi non disponibile (${response.status})`)
      const data = await response.json() as { date?: string; rates?: Record<string, number> }
      if (!data.rates) throw new Error('Risposta del servizio cambi non valida')
      const euroValues: Record<string, number> = { EUR: 1 }
      for (const code of supportedCurrencies) {
        if (code === 'EUR') continue
        const unitsPerEuro = Number(data.rates[code])
        if (!Number.isFinite(unitsPerEuro) || unitsPerEuro <= 0) throw new Error(`Cambio ${code} non disponibile`)
        euroValues[code] = 1 / unitsPerEuro
      }
      setPreferences(current => ({ ...current, exchangeRates: euroValues, exchangeRatesUpdatedAt: new Date().toISOString(), exchangeRatesDate: data.date || today() }))
      setExchangeRatesError('')
      if (!silent) notify('Tassi di cambio aggiornati')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Impossibile aggiornare i tassi di cambio'
      setExchangeRatesError(message)
      if (!silent) notify(message)
    } finally {
      setExchangeRatesUpdating(false)
    }
  }

  const notificationReadStorageKey = `finance-os-read-notifications-${user.id}`
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(`finance-os-read-notifications-${user.id}`) || '[]') as string[] } catch { return [] }
  })
  const [active, setActive] = useState<string>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(`finance-os-app-preferences-${user.id}`) || '{}') as Partial<AppPreferences>
      return stored.startPage || 'Panoramica'
    } catch { return 'Panoramica' }
  })
  useEffect(() => {
    if (!isLaunchSectionEnabled(active)) setActive('Panoramica')
  }, [active])

  const [profile, setProfile] = useState<UserProfile>({ first_name: String(user.user_metadata?.first_name || ''), last_name: String(user.user_metadata?.last_name || ''), birth_year: user.user_metadata?.birth_year ? String(user.user_metadata.birth_year) : '', phone: String(user.user_metadata?.phone || '') })
  const [profileSaving, setProfileSaving] = useState(false)
  const avatarStorageKey = `finance-os-avatar-${user.id}`
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem(`finance-os-avatar-${user.id}`) || '')
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(today())
  const [accountName, setAccountName] = useState('')
  const [accountType, setAccountType] = useState<AccountType>('bank')
  const [openingBalance, setOpeningBalance] = useState('')
  const [accountCurrency, setAccountCurrency] = useState<CurrencyCode>('EUR')
  const [draft, setDraft] = useState<TxDraft>(emptyDraft())
  const [editing, setEditing] = useState<TxDraft | null>(null)
  const [error, setError] = useState('')
  const [accountLimitOpen, setAccountLimitOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let activeCheck = true
    supabase.rpc('is_velior_admin').then(({ data }) => { if (activeCheck) setIsAdmin(Boolean(data)) })
    return () => { activeCheck = false }
  }, [])

  useEffect(() => {
    if (!error) return
    const timer = window.setTimeout(() => setError(''), 7000)
    return () => window.clearTimeout(timer)
  }, [error])

  useEffect(() => {
    setError('')
  }, [active])
  const [widgetSettingsOpen, setWidgetSettingsOpen] = useState(false)
  const [goalEditorOpen, setGoalEditorOpen] = useState(false)
  const [goalDraft, setGoalDraft] = useState<GoalDraft>(emptyGoalDraft())
  const goalsStorageKey = `finance-os-goals-${user.id}`
  const [goals, setGoals] = useState<FinancialGoal[]>(() => {
    try { return JSON.parse(localStorage.getItem(`finance-os-goals-${user.id}`) || '[]') as FinancialGoal[] } catch { return [] }
  })
  const budgetsStorageKey = `finance-os-budgets-${user.id}`
  const [budgets, setBudgets] = useState<CategoryBudget[]>(() => {
    try { return JSON.parse(localStorage.getItem(`finance-os-budgets-${user.id}`) || '[]') as CategoryBudget[] } catch { return [] }
  })
  const investmentsStorageKey = `finance-os-investments-${user.id}`
  const [investments, setInvestments] = useState<InvestmentAsset[]>(() => {
    try { return JSON.parse(localStorage.getItem(`finance-os-investments-${user.id}`) || '[]') as InvestmentAsset[] } catch { return [] }
  })
  const dashboardPreferencesKey = `finance-os-dashboard-preferences-v10-${user.id}`
  const readDashboardPreferences = () => {
    const current = localStorage.getItem(dashboardPreferencesKey)
    const legacy = localStorage.getItem(legacyDashboardPreferencesKey)
    return current || legacy || '{}'
  }
  const [draggedWidget, setDraggedWidget] = useState<DashboardWidgetId | null>(null)
  const [widgetOrder, setWidgetOrder] = useState<DashboardWidgetId[]>(() => {
    try {
      const stored = JSON.parse(readDashboardPreferences()) as { order?: DashboardWidgetId[] }
      const valid = (stored.order || []).filter(id => defaultDashboardOrder.includes(id))
      return [...valid, ...defaultDashboardOrder.filter(id => !valid.includes(id))]
    } catch { return defaultDashboardOrder }
  })
  const [hiddenWidgets, setHiddenWidgets] = useState<DashboardWidgetId[]>(() => {
    try {
      const stored = JSON.parse(readDashboardPreferences()) as { hidden?: DashboardWidgetId[] }
      return (stored.hidden || []).filter(id => defaultDashboardOrder.includes(id))
    } catch { return [] }
  })
  const [widgetSizes, setWidgetSizes] = useState<Record<DashboardWidgetId, DashboardWidgetSize>>(() => {
    try {
      const stored = JSON.parse(readDashboardPreferences()) as { sizes?: Partial<Record<DashboardWidgetId, DashboardWidgetSize>> }
      return { ...defaultWidgetSizes, ...(stored.sizes || {}) }
    } catch { return defaultWidgetSizes }
  })

  function addRecurrence(date: string, frequency: Exclude<RecurrenceFrequency, 'none'>) {
    const value = new Date(`${date}T12:00:00`)
    if (frequency === 'weekly') value.setDate(value.getDate() + 7)
    if (frequency === 'monthly') value.setMonth(value.getMonth() + 1)
    if (frequency === 'yearly') value.setFullYear(value.getFullYear() + 1)
    return value.toISOString().slice(0, 10)
  }

  async function materializeDueRecurring(rules: RecurringTransaction[], existing: Transaction[]) {
    const todayKey = today()
    const inserts: Array<Record<string, unknown>> = []
    const updates: Array<{ id: string; next_run_date: string; is_active: boolean }> = []
    const fingerprints = new Set(existing.map(item => `${item.transaction_date}|${item.account_id}|${item.kind}|${Number(item.amount).toFixed(2)}|${item.description || ''}`))
    for (const rule of rules) {
      let due = rule.next_run_date
      let guard = 0
      while (due <= todayKey && (!rule.end_date || due <= rule.end_date) && guard < 120) {
        const fingerprint = `${due}|${rule.account_id}|${rule.kind}|${Number(rule.amount).toFixed(2)}|${rule.description || ''}`
        if (!fingerprints.has(fingerprint)) {
          inserts.push({ user_id: user.id, account_id: rule.account_id, category_id: rule.category_id, kind: rule.kind, amount: rule.amount, description: rule.description, transaction_date: due, recurring_transaction_id: rule.id })
          fingerprints.add(fingerprint)
        }
        due = addRecurrence(due, rule.frequency)
        guard += 1
      }
      updates.push({ id: rule.id, next_run_date: due, is_active: rule.end_date ? due <= rule.end_date : true })
    }
    if (inserts.length) {
      const { data: insertedRows, error: insertError } = await supabase.from('transactions').insert(inserts).select('*')
      if (insertError) {
        setError(insertError.message)
      } else if (insertedRows?.length) {
        setTransactions(current => [...(insertedRows as Transaction[]), ...current])
      }
    }
    for (const update of updates) await supabase.from('recurring_transactions').update({ next_run_date: update.next_run_date, is_active: update.is_active }).eq('id', update.id)
    return rules.map(rule => {
      const update = updates.find(item => item.id === rule.id)
      return update ? { ...rule, next_run_date: update.next_run_date, is_active: update.is_active } : rule
    }).filter(rule => rule.is_active)
  }

  async function load() {
    const [a, c, t, r] = await Promise.all([
      supabase.from('accounts').select('*').eq('is_archived', false).order('created_at'),
      supabase.from('categories').select('*').order('kind').order('name'),
      supabase.from('transactions').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false }).limit(500),
      supabase.from('recurring_transactions').select('*').eq('is_active', true).order('next_run_date'),
    ])
    if (a.error || c.error || t.error) return setError(a.error?.message || c.error?.message || t.error?.message || 'Errore nel caricamento')
    const accountData = (a.data || []) as Account[]
    let categoryData = (c.data || []) as Category[]
    if (categoryData.length === 0) {
      const rows = defaultCategories.map(([name, kind, icon, color]) => ({ user_id: user.id, name, kind, icon, color, is_system: true }))
      const seeded = await supabase.from('categories').insert(rows).select('*')
      if (!seeded.error) categoryData = seeded.data as Category[]
    }
    setAccounts(accountData)
    setCategories(categoryData)
    const rulesResult = await supabase.from('categorization_rules').select('*').order('priority', { ascending: false }).order('created_at')
    if (!rulesResult.error) setCategorizationRules((rulesResult.data || []) as CategorizationRule[])
    const transactionData = (t.data || []) as Transaction[]
    setTransactions(transactionData)
    const recurringData = r.error ? [] : (r.data || []) as RecurringTransaction[]
    if (!r.error) {
      const refreshedRecurring = await materializeDueRecurring(recurringData, transactionData)
      setRecurringTransactions(refreshedRecurring)
    } else setRecurringTransactions([])
    setDraft(current => ({ ...current, account_id: current.account_id || accountData[0]?.id || '' }))
    setError('')
  }

  async function loadProfile() {
    const { data, error: profileError } = await supabase.from('profiles').select('first_name,last_name,birth_year').eq('user_id', user.id).maybeSingle()
    if (!profileError && data) setProfile({ first_name: data.first_name || '', last_name: data.last_name || '', birth_year: data.birth_year ? String(data.birth_year) : '', phone: String(user.user_metadata?.phone || '') })
  }

  function openNewCategory(kind: TransactionKind = 'expense') {
    setCategoryDraft({ ...emptyCategoryDraft(), kind })
    setCategoryEditorOpen(true)
  }

  function openEditCategory(category: Category) {
    if (category.is_system) return
    setCategoryDraft({ id: category.id, name: category.name, kind: category.kind, icon: category.icon || '🏷️', color: category.color || '#60a5fa' })
    setCategoryEditorOpen(true)
  }

  async function saveCategory() {
    const name = categoryDraft.name.trim()
    if (!name) return setError('Inserisci il nome della categoria.')
    const duplicate = categories.some(category => category.id !== categoryDraft.id && category.kind === categoryDraft.kind && category.name.trim().toLowerCase() === name.toLowerCase())
    if (duplicate) return setError('Esiste già una categoria con questo nome per lo stesso tipo di movimento.')
    setSaving(true)
    const payload = { user_id: user.id, name, kind: categoryDraft.kind, icon: categoryDraft.icon.trim() || '🏷️', color: categoryDraft.color || '#60a5fa', is_system: false }
    const result = categoryDraft.id
      ? await supabase.from('categories').update(payload).eq('id', categoryDraft.id).eq('is_system', false).select('*').single()
      : await supabase.from('categories').insert(payload).select('*').single()
    setSaving(false)
    if (result.error) return setError(result.error.message)
    const saved = result.data as Category
    setCategories(current => categoryDraft.id ? current.map(item => item.id === saved.id ? saved : item) : [...current, saved].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)))
    setCategoryEditorOpen(false)
    setCategoryDraft(emptyCategoryDraft())
    notify(categoryDraft.id ? 'Categoria aggiornata' : 'Categoria creata')
  }

  async function deleteCategory(category: Category) {
    if (category.is_system) return
    const usage = transactions.filter(transaction => transaction.category_id === category.id).length
    const recurringUsage = recurringTransactions.filter(rule => rule.category_id === category.id).length
    const detail = usage || recurringUsage ? ` Verrà rimossa anche da ${usage} movimenti${recurringUsage ? ` e ${recurringUsage} ricorrenze` : ''}, che resteranno senza categoria.` : ''
    if (!window.confirm(`Eliminare la categoria “${category.name}”?${detail}`)) return
    setSaving(true)
    if (usage) await supabase.from('transactions').update({ category_id: null }).eq('category_id', category.id)
    if (recurringUsage) await supabase.from('recurring_transactions').update({ category_id: null }).eq('category_id', category.id)
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', category.id).eq('is_system', false)
    setSaving(false)
    if (deleteError) return setError(deleteError.message)
    setCategories(current => current.filter(item => item.id !== category.id))
    setTransactions(current => current.map(item => item.category_id === category.id ? { ...item, category_id: null } : item))
    setRecurringTransactions(current => current.map(item => item.category_id === category.id ? { ...item, category_id: null } : item))
    setBudgets(current => current.filter(item => item.categoryId !== category.id))
    if (categoryFilter === category.id) setCategoryFilter('all')
    notify('Categoria eliminata')
  }

  async function saveProfile() {
    const year = profile.birth_year ? Number(profile.birth_year) : null
    if (year && (year < 1900 || year > new Date().getFullYear())) return setError('Inserisci un anno di nascita valido.')
    setProfileSaving(true)
    const payload = { user_id: user.id, first_name: profile.first_name.trim(), last_name: profile.last_name.trim(), birth_year: year, updated_at: new Date().toISOString() }
    const { error: profileError } = await supabase.from('profiles').upsert(payload, { onConflict: 'user_id' })
    if (!profileError) await supabase.auth.updateUser({ data: { first_name: payload.first_name, last_name: payload.last_name, birth_year: year, phone: profile.phone.trim() } })
    setProfileSaving(false)
    if (profileError) setError(profileError.message.includes('profiles') ? 'Prima esegui la migration profilo inclusa nello ZIP su Supabase.' : profileError.message)
    else notify('Profilo aggiornato')
  }

  async function deleteUserAccount(): Promise<boolean> {
    const confirmation = window.prompt('Per eliminare definitivamente account e dati, scrivi ELIMINA.')
    if (confirmation !== 'ELIMINA') return false
    setProfileSaving(true)
    const { error: deleteError } = await supabase.rpc('delete_user_account')
    setProfileSaving(false)
    if (deleteError) { setError(deleteError.message); return false }
    localStorage.clear()
    await supabase.auth.signOut()
    return true
  }

  async function changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    if (!currentPassword) {
      setError('Inserisci la password attuale.')
      return false
    }
    if (newPassword.length < 8) {
      setError('La nuova password deve contenere almeno 8 caratteri.')
      return false
    }

    setProfileSaving(true)
    setError('')

    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: user.email || '',
      password: currentPassword,
    })

    if (reauthError) {
      setProfileSaving(false)
      setError('La password attuale non è corretta.')
      return false
    }

    const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword })
    setProfileSaving(false)

    if (passwordError) {
      setError(passwordError.message)
      return false
    }

    notify('Password aggiornata')
    return true
  }

  useEffect(() => { void load(); void loadProfile() }, [])
  useEffect(() => {
    localStorage.setItem(dashboardPreferencesKey, JSON.stringify({ order: widgetOrder, hidden: hiddenWidgets, sizes: widgetSizes }))
  }, [dashboardPreferencesKey, widgetOrder, hiddenWidgets, widgetSizes])
  useEffect(() => { localStorage.setItem(preferencesStorageKey, JSON.stringify(preferences)) }, [preferences, preferencesStorageKey])
  useEffect(() => {
    if (!preferences.autoUpdateExchangeRates) return
    const lastUpdate = preferences.exchangeRatesUpdatedAt ? new Date(preferences.exchangeRatesUpdatedAt).getTime() : 0
    const oneDay = 24 * 60 * 60 * 1000
    if (!lastUpdate || Date.now() - lastUpdate >= oneDay) void updateExchangeRates(true)
  }, [preferences.autoUpdateExchangeRates, preferences.exchangeRatesUpdatedAt])
  useEffect(() => { localStorage.setItem(notificationReadStorageKey, JSON.stringify(readNotificationIds)) }, [readNotificationIds, notificationReadStorageKey])
  useEffect(() => { localStorage.setItem(upcomingHorizonStorageKey, String(upcomingHorizon)) }, [upcomingHorizon, upcomingHorizonStorageKey])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const resolved = preferences.theme === 'system' ? (media.matches ? 'dark' : 'light') : preferences.theme
      document.documentElement.dataset.theme = resolved
      document.documentElement.style.colorScheme = resolved
    }
    applyTheme()
    media.addEventListener?.('change', applyTheme)
    return () => media.removeEventListener?.('change', applyTheme)
  }, [preferences.theme])
  useEffect(() => { if (avatarUrl) localStorage.setItem(avatarStorageKey, avatarUrl); else localStorage.removeItem(avatarStorageKey) }, [avatarUrl, avatarStorageKey])
  useEffect(() => { localStorage.setItem(goalsStorageKey, JSON.stringify(goals)) }, [goals, goalsStorageKey])
  useEffect(() => { localStorage.setItem(budgetsStorageKey, JSON.stringify(budgets)) }, [budgets, budgetsStorageKey])
  useEffect(() => { localStorage.setItem(investmentsStorageKey, JSON.stringify(investments)) }, [investments, investmentsStorageKey])

  function toggleWidget(id: DashboardWidgetId) {
    setHiddenWidgets(current => current.includes(id) ? current.filter(widgetId => widgetId !== id) : [...current, id])
  }

  function removeWidget(id: DashboardWidgetId) {
    setHiddenWidgets(current => current.includes(id) ? current : [...current, id])
    notify('Widget rimosso dalla Home')
  }

  function restoreWidget(id: DashboardWidgetId) {
    setHiddenWidgets(current => current.filter(widgetId => widgetId !== id))
    notify('Widget aggiunto alla Home')
  }

  function setWidgetSize(id: DashboardWidgetId, size: DashboardWidgetSize) {
    if (!resizableWidgets.includes(id)) return
    setWidgetSizes(current => ({ ...current, [id]: size }))
  }

  function moveWidget(id: DashboardWidgetId, direction: -1 | 1) {
    setWidgetOrder(current => {
      const index = current.indexOf(id)
      const nextIndex = index + direction
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current
      const next = [...current]
      ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
      return next
    })
  }

  function reorderWidget(sourceId: DashboardWidgetId, targetId: DashboardWidgetId) {
    if (sourceId === targetId) return
    setWidgetOrder(current => {
      const sourceIndex = current.indexOf(sourceId)
      const targetIndex = current.indexOf(targetId)
      if (sourceIndex < 0 || targetIndex < 0) return current
      const next = [...current]
      const [moved] = next.splice(sourceIndex, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }

  function resetDashboardPreferences() {
    setWidgetOrder(defaultDashboardOrder)
    setHiddenWidgets([])
    setWidgetSizes(defaultWidgetSizes)
    notify('Home ripristinata')
  }
  function notify(text: string) { setMessage(text); window.setTimeout(() => setMessage(''), 2400) }


  function saveGoal() {
    const target = Number(goalDraft.target.replace(',', '.'))
    const saved = Number(goalDraft.saved.replace(',', '.') || 0)
    if (!goalDraft.name.trim() || !Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved < 0) return setError('Inserisci nome, obiettivo e importo già risparmiato validi.')
    const nextGoal: FinancialGoal = { id: goalDraft.id || crypto.randomUUID(), name: goalDraft.name.trim(), emoji: goalDraft.emoji.trim() || '🎯', target, saved: Math.min(saved, target), createdAt: new Date().toISOString() }
    setGoals(current => goalDraft.id ? current.map(goal => goal.id === goalDraft.id ? { ...goal, ...nextGoal, createdAt: goal.createdAt } : goal) : [nextGoal, ...current])
    setGoalDraft(emptyGoalDraft())
    setGoalEditorOpen(false)
    setError('')
    notify(goalDraft.id ? 'Obiettivo aggiornato' : 'Obiettivo creato')
  }

  function editGoal(goal: FinancialGoal) {
    setGoalDraft({ id: goal.id, name: goal.name, emoji: goal.emoji, target: String(goal.target), saved: String(goal.saved) })
    setGoalEditorOpen(true)
  }

  function deleteGoal(id: string) {
    if (!window.confirm('Eliminare questo obiettivo?')) return
    setGoals(current => current.filter(goal => goal.id !== id))
    notify('Obiettivo eliminato')
  }

  async function addAccount() {
    if (hasReachedAccountLimit(accounts.length)) return setAccountLimitOpen(true)
    const opening = Number(openingBalance.replace(',', '.') || 0)
    if (!accountName.trim() || !Number.isFinite(opening)) return setError('Inserisci nome e saldo iniziale validi.')
    setSaving(true)
    const { error: insertError } = await supabase.from('accounts').insert({ user_id: user.id, name: accountName.trim(), type: accountType, currency: accountCurrency, opening_balance: opening })
    setSaving(false)
    if (insertError) setError(insertError.message)
    else { setAccountName(''); setOpeningBalance(''); setAccountCurrency('EUR'); notify('Conto creato'); await load() }
  }


  async function updateAccount(id: string, values: { name: string; type: AccountType; currency: string; openingBalance: number }) {
    if (!values.name.trim() || !Number.isFinite(values.openingBalance)) return setError('Inserisci nome e saldo iniziale validi.')
    setSaving(true)
    const { error: updateError } = await supabase.from('accounts').update({ name: values.name.trim(), type: values.type, currency: values.currency, opening_balance: values.openingBalance }).eq('id', id)
    setSaving(false)
    if (updateError) setError(updateError.message)
    else { setError(''); notify('Conto aggiornato'); await load() }
  }

  async function deleteAccount(id: string) {
    const linked = transactions.filter(transaction => transaction.account_id === id).length
    if (linked > 0) return setError(`Questo conto contiene ${linked} ${linked === 1 ? 'movimento' : 'movimenti'}. Elimina o sposta prima i movimenti collegati.`)
    if (!window.confirm('Eliminare definitivamente questo conto?')) return
    setSaving(true)
    const { error: deleteError } = await supabase.from('accounts').delete().eq('id', id)
    setSaving(false)
    if (deleteError) setError(deleteError.message)
    else { setError(''); notify('Conto eliminato'); await load() }
  }

  async function learnCategorization(description: string, kind: TransactionKind, categoryId: string, displayName?: string) {
    const matchText = extractMerchantKey(description)
    if (!matchText || !categoryId) return
    const existing = categorizationRules.find(rule => rule.kind === kind && normalizeCategoryText(rule.match_text) === normalizeCategoryText(matchText))
    const payload = { user_id: user.id, match_text: matchText, display_name: displayName?.trim() || cleanMerchantDisplayName(description), category_id: categoryId, kind, is_active: true, priority: 100 }
    const result = existing
      ? await supabase.from('categorization_rules').update(payload).eq('id', existing.id).select('*').single()
      : await supabase.from('categorization_rules').insert(payload).select('*').single()
    if (!result.error && result.data) setCategorizationRules(current => existing ? current.map(rule => rule.id === existing.id ? result.data as CategorizationRule : rule) : [result.data as CategorizationRule, ...current])
  }

  async function saveTransaction(source: TxDraft, closeEdit = false) {
    const amount = Number(source.amount.replace(',', '.'))
    if (!source.account_id || !Number.isFinite(amount) || amount <= 0 || !source.transaction_date) return setError('Inserisci conto, importo e data validi.')
    setSaving(true)
    const payload = { account_id: source.account_id, kind: source.kind, amount, category_id: source.category_id || null, description: source.description.trim() || null, transaction_date: source.transaction_date }
    let result: { error: { message: string } | null }
    if (!source.id && source.recurrence !== 'none') {
      const { error: recurringError } = await supabase.from('recurring_transactions').insert({
        user_id: user.id, account_id: source.account_id, category_id: source.category_id || null, kind: source.kind,
        amount, description: source.description.trim() || null, frequency: source.recurrence, start_date: source.transaction_date,
        next_run_date: source.transaction_date, end_date: source.recurrence_end || null, is_active: true,
      })
      result = { error: recurringError }
      if (recurringError) { setSaving(false); setError(recurringError.message.includes('recurring_transactions') ? 'Esegui prima la migration v2.6 inclusa nello ZIP su Supabase.' : recurringError.message); return }
    } else {
      result = source.id
        ? await supabase.from('transactions').update(payload).eq('id', source.id)
        : await supabase.from('transactions').insert({ ...payload, user_id: user.id })
    }
    setSaving(false)
    if (result.error) setError(result.error.message)
    else {
      if (closeEdit) setEditing(null); else setDraft({ ...emptyDraft(), account_id: accounts[0]?.id || '' })
      notify(source.id ? 'Movimento aggiornato' : source.recurrence !== 'none' ? 'Movimento ricorrente creato' : 'Movimento salvato')
      if (source.category_id && source.description.trim()) await learnCategorization(source.description, source.kind, source.category_id)
      await load()
    }
  }

  async function deleteTransaction(id: string) {
    if (!window.confirm('Eliminare definitivamente questo movimento?')) return
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id)
    if (deleteError) setError(deleteError.message); else { notify('Movimento eliminato'); await load() }
  }


  async function deleteCalendarItem(item: Transaction) {
    if (item.recurring_transaction_id || item.id.startsWith('forecast-')) {
      const recurringId = item.recurring_transaction_id
      if (!recurringId) return setError('Impossibile individuare la ricorrenza collegata.')
      if (!window.confirm('Eliminare questa ricorrenza e tutte le scadenze future? I movimenti già registrati resteranno invariati.')) return
      const { error: recurringError } = await supabase.from('recurring_transactions').update({ is_active: false }).eq('id', recurringId)
      if (recurringError) setError(recurringError.message)
      else { notify('Ricorrenza eliminata'); await load() }
      return
    }
    await deleteTransaction(item.id)
  }

  async function importTransactions(rows: ImportRow[], accountId: string) {
    const selected = rows.filter(row => row.selected)
    if (!accountId) return setError('Seleziona il conto su cui importare i movimenti.')
    if (!selected.length) return setError('Seleziona almeno un movimento da importare.')
    setSaving(true)
    const payload = selected.map(row => ({
      user_id: user.id,
      account_id: accountId,
      category_id: row.category_id || null,
      kind: row.kind,
      amount: Math.abs(row.amount),
      description: row.description.trim() || null,
      transaction_date: row.date,
    }))
    const { error: importError } = await supabase.from('transactions').insert(payload)
    setSaving(false)
    if (importError) setError(importError.message)
    else {
      for (const row of selected.filter(item => item.category_id && item.description.trim())) await learnCategorization(row.description, row.kind, row.category_id)
      notify(`${selected.length} movimenti importati`); await load(); setActive('Movimenti')
    }
  }

  const accountMap = useMemo(() => Object.fromEntries(accounts.map(a => [a.id, a])), [accounts])
  const categoryMap = useMemo(() => Object.fromEntries(categories.map(c => [c.id, c])), [categories])
  const currentMonth = new Date().toISOString().slice(0, 7)
  const monthTransactions = useMemo(() => transactions.filter(t => t.transaction_date.startsWith(currentMonth)), [transactions, currentMonth])
  const toBase = (amount: number, currency?: string) => amount * (preferences.exchangeRates[currency || 'EUR'] || 1) / (preferences.exchangeRates[preferences.baseCurrency] || 1)
  const transactionCurrency = (transaction: Transaction | RecurringTransaction) => accountMap[transaction.account_id]?.currency || 'EUR'
  const baseMoney = (value: number, compact = false) => formatMoney(value, preferences.baseCurrency, compact)

  const totals = useMemo(() => {
    const income = monthTransactions.filter(t => t.kind === 'income').reduce((s, t) => s + toBase(Number(t.amount), transactionCurrency(t)), 0)
    const expense = monthTransactions.filter(t => t.kind === 'expense').reduce((s, t) => s + toBase(Number(t.amount), transactionCurrency(t)), 0)
    const allIncome = transactions.filter(t => t.kind === 'income').reduce((s, t) => s + toBase(Number(t.amount), transactionCurrency(t)), 0)
    const allExpense = transactions.filter(t => t.kind === 'expense').reduce((s, t) => s + toBase(Number(t.amount), transactionCurrency(t)), 0)
    const opening = accounts.reduce((s, a) => s + toBase(Number(a.opening_balance), a.currency), 0)
    return { income, expense, balance: opening + allIncome - allExpense, savings: income - expense, savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0 }
  }, [accounts, transactions, monthTransactions, preferences.baseCurrency, preferences.exchangeRates])

  const accountBalances = useMemo(() => accounts.map(account => ({
    ...account,
    computedBalance: Number(account.opening_balance) + transactions.filter(t => t.account_id === account.id).reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0),
  })), [accounts, transactions])

  const upcomingOccurrences = useMemo(() => projectRecurringBetween(recurringTransactions, today(), addDays(today(), upcomingHorizon)), [recurringTransactions, upcomingHorizon])
  const projectedBalance = useMemo(() => totals.balance + upcomingOccurrences.reduce((sum, item) => sum + (item.kind === 'income' ? toBase(Number(item.amount), transactionCurrency(item)) : -toBase(Number(item.amount), transactionCurrency(item))), 0), [totals.balance, upcomingOccurrences, preferences.baseCurrency, preferences.exchangeRates])

  const notifications = useMemo<FinanceNotification[]>(() => {
    const items: FinanceNotification[] = []
    const spentByCategory = new Map<string, number>()
    for (const transaction of monthTransactions.filter(item => item.kind === 'expense')) {
      if (!transaction.category_id) continue
      spentByCategory.set(transaction.category_id, (spentByCategory.get(transaction.category_id) || 0) + Number(transaction.amount))
    }
    for (const budget of budgets) {
      const spent = spentByCategory.get(budget.categoryId) || 0
      const category = categoryMap[budget.categoryId]
      if (budget.limit > 0 && spent >= budget.limit) {
        const over = spent - budget.limit
        items.push({ id: `budget-over-${currentMonth}-${budget.categoryId}`, type: 'budget', title: `Budget ${category?.name || 'categoria'} superato`, message: over > 0 ? `Hai superato il limite mensile di ${euro.format(over)}.` : 'Hai raggiunto il limite mensile impostato.', destination: 'Budget' })
      } else if (budget.limit > 0 && spent / budget.limit >= 0.8) {
        items.push({ id: `budget-warning-${currentMonth}-${budget.categoryId}`, type: 'budget', title: `Budget ${category?.name || 'categoria'} quasi esaurito`, message: `Hai utilizzato il ${Math.round(spent / budget.limit * 100)}% del limite mensile.`, destination: 'Budget' })
      }
    }
    for (const goal of goals) {
      const progress = goal.target > 0 ? goal.saved / goal.target : 0
      if (progress >= 1) items.push({ id: `goal-complete-${goal.id}`, type: 'goal', title: `Obiettivo raggiunto: ${goal.name}`, message: `Hai completato il tuo obiettivo da ${euro.format(goal.target)}.`, destination: 'Obiettivi' })
      else if (progress >= 0.75) items.push({ id: `goal-75-${goal.id}`, type: 'goal', title: `${goal.name} è al ${Math.round(progress * 100)}%`, message: `Ti mancano ${euro.format(Math.max(0, goal.target - goal.saved))} per raggiungerlo.`, destination: 'Obiettivi' })
      else if (progress >= 0.5) items.push({ id: `goal-50-${goal.id}`, type: 'goal', title: `${goal.name}: metà strada`, message: `Hai già accantonato ${euro.format(goal.saved)}.`, destination: 'Obiettivi' })
    }
    const nearTerm = projectRecurringBetween(recurringTransactions, today(), addDays(today(), 3))
    for (const occurrence of nearTerm) {
      const days = daysBetween(today(), occurrence.transaction_date)
      const when = days === 0 ? 'Oggi' : days === 1 ? 'Domani' : `Tra ${days} giorni`
      items.push({ id: `recurring-due-${occurrence.id}`, type: 'info', title: `${when}: ${occurrence.description?.replace(' · previsto', '') || 'Movimento ricorrente'}`, message: `${occurrence.kind === 'income' ? 'Entrata prevista' : 'Uscita prevista'} di ${euro.format(Number(occurrence.amount))}.`, destination: 'Calendario' })
    }
    const negativeAccounts = accountBalances.filter(account => account.computedBalance < 0)
    for (const account of negativeAccounts) items.push({ id: `negative-account-${account.id}`, type: 'account', title: `${account.name} è in negativo`, message: `Il saldo disponibile è ${formatMoney(account.computedBalance, account.currency)}.`, destination: 'Conti' })
    if (!items.length && transactions.length > 0) items.push({ id: `monthly-summary-${currentMonth}`, type: 'info', title: 'Situazione aggiornata', message: `Questo mese hai registrato ${monthTransactions.length} movimenti. Saldo mensile: ${baseMoney(totals.savings)}.`, destination: 'Panoramica' })
    return items.slice(0, 12)
  }, [monthTransactions, budgets, categoryMap, goals, accountBalances, transactions.length, currentMonth, totals.savings, recurringTransactions])

  function markNotificationRead(id: string) {
    setReadNotificationIds(current => current.includes(id) ? current : [...current, id])
  }

  function markAllNotificationsRead() {
    setReadNotificationIds(current => [...new Set([...current, ...notifications.map(item => item.id)])])
  }

  const financeStory = useMemo(() => {
    const now = new Date()
    const elapsedDays = Math.max(1, now.getDate())
    const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const previousMonthPrefix = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, '0')}`
    const previousComparableExpense = transactions
      .filter(t => t.kind === 'expense' && t.transaction_date.startsWith(previousMonthPrefix) && Number(t.transaction_date.slice(8, 10)) <= elapsedDays)
      .reduce((sum, t) => sum + Number(t.amount), 0)
    const expenseChange = previousComparableExpense > 0 ? ((totals.expense - previousComparableExpense) / previousComparableExpense) * 100 : null

    const categoryTotals = new Map<string, { name: string; icon: string; amount: number }>()
    for (const t of monthTransactions.filter(t => t.kind === 'expense')) {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const key = category?.id || 'uncategorized'
      const row = categoryTotals.get(key) || { name: category?.name || 'Senza categoria', icon: category?.icon || '•', amount: 0 }
      row.amount += Number(t.amount)
      categoryTotals.set(key, row)
    }
    const topCategory = [...categoryTotals.values()].sort((a, b) => b.amount - a.amount)[0]

    const weekdayTotals = new Map<number, number>()
    for (const t of monthTransactions.filter(t => t.kind === 'expense')) {
      const weekday = new Date(`${t.transaction_date}T12:00:00`).getDay()
      weekdayTotals.set(weekday, (weekdayTotals.get(weekday) || 0) + Number(t.amount))
    }
    const expensiveWeekday = [...weekdayTotals.entries()].sort((a, b) => b[1] - a[1])[0]
    const weekdayNames = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const projectedExpense = (totals.expense / elapsedDays) * daysInMonth
    const projectedSavings = totals.income - projectedExpense
    const sevenDaysAgo = new Date(now); sevenDaysAgo.setDate(now.getDate() - 6)
    const recentSeven = transactions.filter(t => new Date(`${t.transaction_date}T12:00:00`) >= sevenDaysAgo)
    const sevenDayCashFlow = recentSeven.reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
    const averageDailyExpense = totals.expense / elapsedDays
    const lastIncome = transactions.find(t => t.kind === 'income')

    return {
      previousComparableExpense, expenseChange, topCategory,
      expensiveDay: expensiveWeekday ? { name: weekdayNames[expensiveWeekday[0]], amount: expensiveWeekday[1] } : null,
      projectedSavings, sevenDayCashFlow, averageDailyExpense, lastIncome,
    }
  }, [transactions, monthTransactions, categoryMap, totals.expense, totals.income])


  const averageMonthlySavings = useMemo(() => {
    const monthly = new Map<string, { income: number; expense: number }>()
    for (const transaction of transactions) {
      const key = transaction.transaction_date.slice(0, 7)
      const row = monthly.get(key) || { income: 0, expense: 0 }
      if (transaction.kind === 'income') row.income += Number(transaction.amount)
      else row.expense += Number(transaction.amount)
      monthly.set(key, row)
    }
    const completed = [...monthly.entries()]
      .filter(([key]) => key !== currentMonth)
      .map(([, row]) => row.income - row.expense)
      .filter(value => value > 0)
      .slice(-6)
    if (completed.length) return completed.reduce((sum, value) => sum + value, 0) / completed.length
    return Math.max(0, financeStory.projectedSavings)
  }, [transactions, currentMonth, financeStory.projectedSavings])

  const expenseLanes = useMemo(() => {
    const rows = new Map<string, { id: string; name: string; icon: string; amount: number }>()
    for (const t of monthTransactions.filter(t => t.kind === 'expense')) {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const key = category?.id || 'uncategorized'
      const current = rows.get(key) || { id: key, name: category?.name || 'Senza categoria', icon: category?.icon || '•', amount: 0 }
      current.amount += Number(t.amount)
      rows.set(key, current)
    }
    const sorted = [...rows.values()].sort((a, b) => b.amount - a.amount)
    const max = sorted[0]?.amount || 1
    return sorted.slice(0, 5).map(row => ({ ...row, share: (row.amount / Math.max(totals.expense, 1)) * 100, width: (row.amount / max) * 100 }))
  }, [monthTransactions, categoryMap, totals.expense])

  const globalSearchResults = useMemo<GlobalSearchResult[]>(() => {
    const query = search.trim().toLocaleLowerCase('it-IT')
    if (!query) return []
    const includes = (...values: Array<string | number | undefined | null>) => values.some(value => String(value ?? '').toLocaleLowerCase('it-IT').includes(query))

    const navigationItems = [
      { id: 'Panoramica', title: 'Panoramica', subtitle: 'Apri la dashboard principale', keywords: 'home dashboard riepilogo patrimonio' },
      { id: 'Conti', title: 'Conti', subtitle: 'Gestisci conti e saldi', keywords: 'banche carte saldo account' },
      { id: 'Movimenti', title: 'Movimenti', subtitle: 'Cerca, filtra e registra entrate e uscite', keywords: 'transazioni spese entrate uscite' },
      { id: 'Ricorrenti', title: 'Ricorrenti', subtitle: 'Gestisci pagamenti pianificati e rilevati automaticamente', keywords: 'abbonamenti ricorrenze rinnovi spotify netflix rate stipendio' },
      { id: 'Calendario', title: 'Calendario', subtitle: 'Apri il calendario finanziario', keywords: 'date scadenze eventi' },
      { id: 'Importa', title: 'Importa', subtitle: 'Importa estratti conto CSV, PDF o immagini', keywords: 'csv pdf ocr estratto conto caricamento' },
      { id: 'Esporta', title: 'Esporta dati', subtitle: 'Scarica movimenti e report', keywords: 'csv excel xlsx pdf report download backup' },
      { id: 'Categorie', title: 'Categorie', subtitle: 'Crea e gestisci categorie personalizzate', keywords: 'categorie personalizzate icone colori spese entrate' },
      { id: 'Budget', title: 'Budget', subtitle: 'Gestisci i limiti di spesa', keywords: 'limiti categorie spese mensili' },
      { id: 'Investimenti', title: 'Investimenti', subtitle: 'Apri il portafoglio investimenti', keywords: 'azioni etf crypto portafoglio titoli' },
      { id: 'Obiettivi', title: 'Obiettivi', subtitle: 'Gestisci gli obiettivi di risparmio', keywords: 'risparmio target traguardi' },
      { id: 'Statistiche', title: 'Statistiche', subtitle: 'Analizza entrate e spese', keywords: 'grafici analisi andamento report' },
      { id: 'Impostazioni', title: 'Impostazioni', subtitle: 'Configura le preferenze dell’app', keywords: 'preferenze account notifiche pagina iniziale' },
      { id: 'Profilo', title: 'Profilo e sicurezza', subtitle: 'Gestisci dati personali e password', keywords: 'utente nome cognome password sicurezza account' },
    ]
    const navigationResults: GlobalSearchResult[] = navigationItems
      .filter(item => isLaunchSectionEnabled(item.id))
      .filter(item => includes(item.title, item.subtitle, item.keywords))
      .slice(0, 5)
      .map(item => ({ id: item.id, type: 'navigation', title: item.title, subtitle: item.subtitle }))

    const movementResults: GlobalSearchResult[] = transactions
      .filter(transaction => {
        const category = transaction.category_id ? categoryMap[transaction.category_id] : undefined
        const account = accountMap[transaction.account_id]
        return includes(transaction.description, category?.name, account?.name, transaction.amount, transaction.transaction_date)
      })
      .slice(0, 6)
      .map(transaction => {
        const category = transaction.category_id ? categoryMap[transaction.category_id] : undefined
        const account = accountMap[transaction.account_id]
        return {
          id: transaction.id,
          type: 'transaction',
          title: transaction.description || category?.name || 'Movimento',
          subtitle: `${category?.name || 'Senza categoria'} · ${account?.name || 'Conto'} · ${dateFormatter.format(new Date(`${transaction.transaction_date}T12:00:00`))}`,
          meta: `${transaction.kind === 'income' ? '+' : '−'}${euro.format(Number(transaction.amount))}`,
          kind: transaction.kind,
        }
      })

    const accountResults: GlobalSearchResult[] = accounts
      .filter(account => includes(account.name, accountTypeLabels[account.type]))
      .slice(0, 4)
      .map(account => ({
        id: account.id, type: 'account', title: account.name,
        subtitle: accountTypeLabels[account.type],
        meta: euro.format(accountBalances.find(item => item.id === account.id)?.computedBalance || Number(account.opening_balance)),
      }))

    const categoryResults: GlobalSearchResult[] = categories
      .filter(category => includes(category.name, category.kind === 'income' ? 'entrata' : 'uscita'))
      .slice(0, 4)
      .map(category => ({
        id: category.id, type: 'category', title: `${category.icon || '•'} ${category.name}`,
        subtitle: category.kind === 'income' ? 'Categoria di entrata' : 'Categoria di uscita',
        meta: `${transactions.filter(transaction => transaction.category_id === category.id).length} mov.`,
      }))

    const goalResults: GlobalSearchResult[] = goals
      .filter(goal => includes(goal.name, goal.target, goal.saved))
      .slice(0, 3)
      .map(goal => ({ id: goal.id, type: 'goal', title: `${goal.emoji} ${goal.name}`, subtitle: `${euro.format(goal.saved)} risparmiati su ${euro.format(goal.target)}`, meta: `${Math.min(100, Math.round(goal.saved / Math.max(goal.target, 1) * 100))}%` }))

    const investmentResults: GlobalSearchResult[] = investments
      .filter(asset => includes(asset.name, asset.symbol, asset.type))
      .slice(0, 3)
      .map(asset => ({ id: asset.id, type: 'investment', title: asset.name, subtitle: `${asset.symbol || 'Senza ticker'} · ${asset.type.toUpperCase()}`, meta: euro.format(asset.quantity * asset.currentPrice) }))

    return [...navigationResults, ...movementResults, ...accountResults, ...categoryResults, ...(FEATURES.goals ? goalResults : []), ...(FEATURES.investments ? investmentResults : [])].slice(0, 18)
  }, [search, transactions, accounts, categories, goals, investments, categoryMap, accountMap, accountBalances])

  function openGlobalSearchResult(result: GlobalSearchResult) {
    setError('')
    if (result.type === 'navigation') { setSearch(''); setActive(isLaunchSectionEnabled(result.id) ? result.id : 'Panoramica'); return }
    if (result.type === 'transaction') {
      const transaction = transactions.find(item => item.id === result.id)
      setPeriod('all'); setKindFilter('all'); setAccountFilter('all'); setCategoryFilter('all')
      setSearch(transaction?.description || '')
      setActive('Movimenti')
      return
    }
    setSearch('')
    if (result.type === 'account') { setActive('Conti'); return }
    if (result.type === 'category') {
      setPeriod('all'); setKindFilter('all'); setAccountFilter('all'); setCategoryFilter(result.id); setActive('Movimenti'); return
    }
    if (result.type === 'goal') { setActive(FEATURES.goals ? 'Obiettivi' : 'Panoramica'); return }
    setActive(FEATURES.investments ? 'Investimenti' : 'Panoramica')
  }

  const filteredTransactions = useMemo(() => {
    const normalized = search.trim().toLowerCase()
    const now = new Date(); const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6)
    return transactions.filter(t => {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const account = accountMap[t.account_id]
      const matchesSearch = !normalized || [t.description, category?.name, account?.name].some(v => v?.toLowerCase().includes(normalized))
      const date = new Date(`${t.transaction_date}T12:00:00`)
      const matchesPeriod = period === 'all' || (period === 'today' && t.transaction_date === today()) || (period === 'week' && date >= weekStart) || (period === 'month' && t.transaction_date.startsWith(currentMonth))
      return matchesSearch && matchesPeriod && (kindFilter === 'all' || t.kind === kindFilter) && (accountFilter === 'all' || t.account_id === accountFilter) && (categoryFilter === 'all' || (categoryFilter === 'uncategorized' ? !t.category_id : t.category_id === categoryFilter))
    })
  }, [transactions, search, period, kindFilter, accountFilter, categoryFilter, categoryMap, accountMap, currentMonth])

  const trend = useMemo(() => {
    const days = 30
    const opening = totals.balance - transactions.reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
    let running = opening
    const byDate = new Map<string, number>()
    for (const t of [...transactions].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date))) {
      running += t.kind === 'income' ? Number(t.amount) : -Number(t.amount)
      byDate.set(t.transaction_date, running)
    }
    let last = opening
    const points = Array.from({ length: days }, (_, index) => {
      const d = new Date(); d.setDate(d.getDate() - (days - 1 - index)); const key = d.toISOString().slice(0, 10)
      if (byDate.has(key)) last = byDate.get(key)!
      return { key, value: last }
    })
    const values = points.map(p => p.value); const min = Math.min(...values); const max = Math.max(...values); const range = Math.max(1, max - min)
    return points.map((p, i) => ({ x: (i / (days - 1)) * 100, y: 86 - ((p.value - min) / range) * 68 }))
  }, [transactions, totals.balance])

  const trendPath = trend.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const visibleCategories = categories.filter(c => c.kind === draft.kind)
  const greeting = new Date().getHours() < 13 ? 'Buongiorno' : new Date().getHours() < 19 ? 'Buon pomeriggio' : 'Buonasera'

  return <AppShell isAdmin={isAdmin} onOpenAdmin={() => { window.location.href = '/admin' }} userEmail={user.email} userName={[profile.first_name, profile.last_name].filter(Boolean).join(' ')} initials={([profile.first_name?.[0], profile.last_name?.[0]].filter(Boolean).join('') || user.email?.slice(0, 2) || 'FO').toUpperCase()} avatarUrl={avatarUrl} onOpenProfile={() => setActive('Profilo')} onOpenSettings={() => setActive('Impostazioni')} onOpenPrivacy={() => setActive('Privacy e dati')} onOpenSupport={() => setActive('Supporto')} onOpenAbout={() => setActive('Informazioni')} showNotifications={preferences.showNotifications} notifications={notifications} readNotificationIds={readNotificationIds} onMarkNotificationRead={markNotificationRead} onMarkAllNotificationsRead={markAllNotificationsRead} onSignOut={() => supabase.auth.signOut()} search={search} onSearchChange={setSearch} searchResults={globalSearchResults} onSearchResultSelect={openGlobalSearchResult} active={active} onNavigate={setActive}>
    <div className="mx-auto min-w-0 max-w-[1480px] animate-page-enter">
      {error && <div role="alert" className="relative z-20 mb-5 flex items-center justify-between gap-4 rounded-2xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm font-medium text-rose-300"><span className="min-w-0 flex-1">{error}</span><button type="button" aria-label="Chiudi messaggio di errore" title="Chiudi" onClick={() => setError('')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-rose-300 transition hover:bg-rose-400/15 hover:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-300/50"><X size={17} /></button></div>}
      {message && <div className="fixed bottom-6 right-6 z-[80] rounded-2xl border border-blue-300/20 bg-[#111b30] px-4 py-3 text-sm text-blue-100 shadow-2xl">{message}</div>}

      {accountLimitOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAccountLimitOpen(false) }}>
        <div role="dialog" aria-modal="true" aria-labelledby="account-limit-title" aria-describedby="account-limit-description" className="account-limit-dialog w-full max-w-md rounded-[28px] border p-6 shadow-2xl sm:p-7">
          <div className="account-limit-icon flex h-12 w-12 items-center justify-center rounded-2xl"><Landmark size={23} /></div>
          <h2 id="account-limit-title" className="account-limit-title mt-5 text-xl font-semibold tracking-[-0.025em]">Non è possibile creare altri conti.</h2>
          <p id="account-limit-description" className="account-limit-description mt-2 text-sm leading-6">Hai raggiunto il numero massimo consentito.</p>
          <button type="button" autoFocus onClick={() => setAccountLimitOpen(false)} className="account-limit-button mt-6 w-full rounded-2xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-300/60">OK</button>
        </div>
      </div>}

      {active === 'Panoramica' ? <>
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300"><Sparkles size={14} />Velior v2.18.5</p>
            <h1 className="text-3xl font-semibold tracking-[-0.045em] text-white md:text-4xl">{greeting}{profile.first_name ? `, ${profile.first_name}` : ''}</h1>
            <p className="mt-2 text-sm text-slate-500">La tua situazione finanziaria, organizzata come vuoi tu.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FEATURES.dashboardCustomization && <button onClick={() => setWidgetSettingsOpen(true)} className="flex items-center gap-2 rounded-2xl border border-blue-300/15 bg-blue-400/10 px-3.5 py-2.5 text-xs font-medium text-blue-200 transition hover:bg-blue-400/15"><Settings2 size={15} />Personalizza Home</button>}
            <div className="flex items-center gap-2 rounded-2xl border border-white/[0.065] bg-white/[0.025] px-3.5 py-2.5 text-xs text-slate-400"><CalendarDays size={15} />{new Date().toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {widgetOrder.map(widgetId => {
            if (hiddenWidgets.includes(widgetId) || (!FEATURES.goals && widgetId === 'goals')) return null

            if (widgetId === 'feed') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="finance-feed rounded-[30px] p-5 sm:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="section-kicker flex items-center gap-2"><Sparkles size={13} className="text-blue-300" />Finance Feed</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-3xl">{totals.savings >= 0 ? `Questo mese hai tenuto da parte ${baseMoney(totals.savings)}.` : `Questo mese stai spendendo ${shortEuro.format(Math.abs(totals.savings))} oltre le entrate.`}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{financeStory.expenseChange === null ? 'Servono i dati del mese precedente per creare un confronto preciso.' : financeStory.expenseChange <= 0 ? `Hai speso il ${Math.abs(Math.round(financeStory.expenseChange))}% in meno rispetto allo stesso periodo del mese scorso.` : `Hai speso il ${Math.round(financeStory.expenseChange)}% in più rispetto allo stesso periodo del mese scorso.`}</p>
                </div>
                <div className={`rounded-2xl border px-4 py-3 ${financeStory.projectedSavings >= 0 ? 'border-emerald-300/15 bg-emerald-400/[0.07]' : 'border-rose-300/15 bg-rose-400/[0.07]'}`}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Previsione fine mese</p>
                  <p className={`mt-1 text-xl font-semibold ${financeStory.projectedSavings >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{financeStory.projectedSavings >= 0 ? '+' : '-'}{shortEuro.format(Math.abs(financeStory.projectedSavings))}</p>
                </div>
              </div>
              <div className="mt-6 grid gap-3 md:grid-cols-3">
                <StoryCard icon={<Utensils size={17} />} label="Categoria principale" value={financeStory.topCategory ? `${financeStory.topCategory.icon} ${financeStory.topCategory.name}` : 'Nessun dato'} detail={financeStory.topCategory ? baseMoney(financeStory.topCategory.amount) : 'Registra un’uscita'} />
                <StoryCard icon={<Gauge size={17} />} label="Giorno più costoso" value={financeStory.expensiveDay?.name || 'Nessun dato'} detail={financeStory.expensiveDay ? baseMoney(financeStory.expensiveDay.amount) : 'Ancora nessuna spesa'} />
                <StoryCard icon={<Lightbulb size={17} />} label="Lettura rapida" value={totals.savingsRate >= 20 ? 'Ritmo solido' : totals.savingsRate >= 0 ? 'Margine ridotto' : 'Da riequilibrare'} detail={totals.income > 0 ? `${Math.round(totals.savingsRate)}% di risparmio` : 'Aggiungi un’entrata'} />
              </div>
            </Card></WidgetFrame>

            if (widgetId === 'goals') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[30px] p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="section-kicker flex items-center gap-2"><Target size={14} className="text-blue-300" />Obiettivi intelligenti</p><h2 className="mt-1 text-xl font-semibold text-white">I tuoi prossimi traguardi</h2><p className="mt-2 text-sm text-slate-500">La previsione usa il tuo risparmio medio mensile reale.</p></div>
                {goals.length > 0 && <button onClick={() => { setGoalDraft(emptyGoalDraft()); setGoalEditorOpen(true) }} className="secondary-button !w-auto max-w-full self-start flex shrink-0 items-center justify-center gap-2 whitespace-nowrap sm:self-auto"><Plus size={16} />Nuovo obiettivo</button>}
              </div>
              {goals.length ? <div className="mt-5 grid gap-3 md:grid-cols-2">
                {goals.map(goal => {
                  const progress = Math.min(100, Math.max(0, (goal.saved / goal.target) * 100))
                  const remaining = Math.max(0, goal.target - goal.saved)
                  const months = averageMonthlySavings > 0 ? Math.ceil(remaining / averageMonthlySavings) : null
                  const eta = months !== null ? new Date(new Date().getFullYear(), new Date().getMonth() + months, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) : null
                  return <div key={goal.id} className="rounded-[24px] border border-white/[0.06] bg-white/[0.025] p-4">
                    <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-xl">{goal.emoji}</div><div className="min-w-0"><p className="truncate font-semibold text-white">{goal.name}</p><p className="mt-1 text-xs text-slate-500">{shortEuro.format(goal.saved)} di {shortEuro.format(goal.target)}</p></div></div><div className="flex shrink-0 gap-1"><button onClick={() => editGoal(goal)} className="icon-button" title="Modifica obiettivo"><Pencil size={15} /></button><button onClick={() => deleteGoal(goal.id)} className="icon-button hover:text-rose-300" title="Elimina obiettivo"><Trash2 size={15} /></button></div></div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.055]"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 transition-all duration-500" style={{ width: `${progress}%` }} /></div>
                    <div className="mt-3 flex items-end justify-between gap-4"><div><p className="text-2xl font-semibold tracking-tight text-white">{Math.round(progress)}%</p><p className="mt-1 text-xs text-slate-500">Mancano {shortEuro.format(remaining)}</p></div><div className="text-right"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">Data stimata</p><p className="mt-1 text-sm font-medium text-blue-200">{remaining === 0 ? 'Raggiunto' : eta || 'Dati insufficienti'}</p></div></div>
                  </div>
                })}
              </div> : <div className="mt-5 overflow-hidden rounded-[24px] border border-dashed border-blue-300/15 bg-blue-400/[0.025] p-7 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Target size={22} /></div><p className="mt-3 font-medium text-slate-200">Nessun obiettivo ancora</p><p className="mt-1 text-sm text-slate-600">Crea il primo traguardo e Velior calcolerà quando potrai raggiungerlo.</p><button onClick={() => { setGoalDraft(emptyGoalDraft()); setGoalEditorOpen(true) }} className="secondary-button !w-auto mx-auto mt-5 inline-flex max-w-full items-center justify-center gap-2 whitespace-nowrap"><Plus size={16} />Crea il primo obiettivo</button></div>}
            </Card></WidgetFrame>

            if (widgetId === 'patrimony') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><section className="hero-panel relative overflow-hidden rounded-[30px] border border-blue-300/[0.12] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.23)] sm:p-7 lg:p-8">
              <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
              <div className="relative grid gap-7 lg:grid-cols-[0.78fr_1.22fr] lg:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Patrimonio</p>
                  <p className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-white sm:text-5xl xl:text-6xl">{baseMoney(totals.balance)}</p>
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.065] bg-white/[0.035] px-3 py-1.5 text-xs text-slate-300">
                    {totals.savings >= 0 ? <TrendingUp size={14} className="text-emerald-300" /> : <TrendingDown size={14} className="text-rose-300" />}
                    {totals.savings >= 0 ? `${baseMoney(totals.savings)} risparmiati questo mese` : `${shortEuro.format(Math.abs(totals.savings))} oltre le entrate`}
                  </div>
                  <p className="mt-5 max-w-sm text-sm leading-6 text-slate-500">Il patrimonio comprende il saldo iniziale dei conti e tutti i movimenti registrati.</p>
                </div>
                <div className="relative min-h-[220px] rounded-[24px] border border-white/[0.05] bg-black/10 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-medium text-slate-500">Andamento</p><p className="mt-1 text-sm font-semibold text-slate-200">Ultimi 30 giorni</p></div><span className="rounded-full bg-blue-400/10 px-2.5 py-1 text-[11px] font-medium text-blue-300">30G</span></div>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-[145px] w-full overflow-visible" aria-label="Andamento del patrimonio">
                    <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#60a5fa" stopOpacity="0.30" /><stop offset="100%" stopColor="#60a5fa" stopOpacity="0" /></linearGradient></defs>
                    {[25, 50, 75].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgba(255,255,255,.055)" strokeWidth="0.5" />)}
                    <path d={`${trendPath} L 100 100 L 0 100 Z`} fill="url(#area)" />
                    <path d={trendPath} fill="none" stroke="#60a5fa" strokeWidth="1.9" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" className="trend-line" />
                  </svg>
                  <div className="mt-1 flex justify-between text-[10px] uppercase tracking-[0.12em] text-slate-700"><span>30 giorni fa</span><span>Oggi</span></div>
                </div>
              </div>
            </section></WidgetFrame>

            if (widgetId === 'summary') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <QuickStat label="Entrate" value={baseMoney(totals.income)} note="Nel mese corrente" icon={<ArrowDownLeft size={18} />} tone="positive" />
              <QuickStat label="Uscite" value={baseMoney(totals.expense)} note="Nel mese corrente" icon={<ArrowUpRight size={18} />} tone="negative" />
              <QuickStat label="Risparmio" value={baseMoney(totals.savings)} note={`${Math.round(totals.savingsRate)}% delle entrate`} icon={<TrendingUp size={18} />} tone={totals.savings >= 0 ? 'positive' : 'negative'} />
              <QuickStat label="Conti" value={String(accounts.length)} note="Disponibilità collegate" icon={<WalletCards size={18} />} tone="accent" />
            </div></WidgetFrame>

            if (widgetId === 'metrics') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <QuickStat label="Cash flow" value={`${financeStory.sevenDayCashFlow >= 0 ? '+' : '-'}${shortEuro.format(Math.abs(financeStory.sevenDayCashFlow))}`} note="Ultimi 7 giorni" icon={<PiggyBank size={18} />} tone={financeStory.sevenDayCashFlow >= 0 ? 'positive' : 'negative'} />
              <QuickStat label="Spesa media" value={`${baseMoney(financeStory.averageDailyExpense)}/g`} note="Nel mese corrente" icon={<Gauge size={18} />} tone="accent" />
              <QuickStat label="Giorno più costoso" value={financeStory.expensiveDay?.name || '—'} note={financeStory.expensiveDay ? baseMoney(financeStory.expensiveDay.amount) : 'Nessuna uscita'} icon={<CalendarDays size={18} />} tone="negative" />
              <QuickStat label="Ultima entrata" value={financeStory.lastIncome ? `+${shortEuro.format(Number(financeStory.lastIncome.amount))}` : '—'} note={financeStory.lastIncome?.description || 'Nessuna entrata'} icon={<ArrowDownLeft size={18} />} tone="positive" />
            </div></WidgetFrame>

            if (widgetId === 'lanes') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[28px] p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div><p className="section-kicker">Le corsie</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Spese per categoria</h2></div><button onClick={() => setActive('Movimenti')} className="flex items-center gap-1 text-xs font-medium text-blue-300 transition hover:text-blue-200">Tutti i movimenti <ChevronRight size={15} /></button></div>
              <div className="space-y-3">
                {expenseLanes.length ? expenseLanes.map(lane => <FinanceLane key={lane.name} label={lane.name} icon={lane.icon} amount={shortEuro.format(lane.amount)} share={lane.width} detail={`${lane.share.toFixed(0)}% delle uscite del mese`} onClick={() => { setCategoryFilter(lane.id); setActive('Movimenti') }} />) : <EmptyState title="Nessuna uscita questo mese" description="Registra il primo movimento per vedere come si distribuiscono le spese nelle Corsie." />}
              </div>
            </Card></WidgetFrame>

            if (widgetId === 'insights') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[28px] p-5 sm:p-6">
              <p className="section-kicker">Le tue finanze</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">In sintesi</h2>
              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                <Insight positive={totals.savings >= 0} text={totals.income === 0 ? 'Non risultano ancora entrate nel mese corrente.' : totals.savings >= 0 ? `Hai mantenuto ${baseMoney(totals.savings)} delle entrate di questo mese.` : `Le uscite superano le entrate di ${shortEuro.format(Math.abs(totals.savings))}.`} />
                <Insight positive={accounts.length > 0} text={accounts.length > 0 ? `Hai ${accounts.length} ${accounts.length === 1 ? 'conto collegato' : 'conti collegati'} alla panoramica.` : 'Aggiungi un conto per iniziare a calcolare il patrimonio.'} />
                <Insight positive={totals.savingsRate >= 20} text={totals.income > 0 ? `Il tasso di risparmio del mese è ${Math.round(totals.savingsRate)}%.` : 'Il tasso di risparmio apparirà dopo la prima entrata.'} />
              </div>
            </Card></WidgetFrame>

            if (widgetId === 'upcoming') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[28px] p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="section-kicker">Pianificazione</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Prossime scadenze</h2><p className="mt-2 text-sm text-slate-500">{upcomingOccurrences.length ? `${upcomingOccurrences.length} ${upcomingOccurrences.length === 1 ? 'scadenza' : 'scadenze'} nei prossimi ${upcomingHorizon} giorni` : `Nessuna scadenza nei prossimi ${upcomingHorizon} giorni`}</p></div><div className="flex items-center gap-2"><select className="filter-field !w-auto" value={upcomingHorizon} onChange={event => setUpcomingHorizon(Number(event.target.value) as 7 | 15 | 30 | 90)} aria-label="Orizzonte prossime scadenze"><option value={7}>7 giorni</option><option value={15}>15 giorni</option><option value={30}>30 giorni</option><option value={90}>90 giorni</option></select><button onClick={() => setActive('Calendario')} className="flex items-center gap-1 text-xs font-medium text-blue-300">Calendario <ChevronRight size={15} /></button></div></div>
              <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_300px]"><div className="space-y-2">{upcomingOccurrences.slice(0, 7).map(item => { const days = daysBetween(today(), item.transaction_date); const label = days === 0 ? 'Oggi' : days === 1 ? 'Domani' : dateFormatter.format(new Date(`${item.transaction_date}T12:00:00`)); return <button key={item.id} onClick={() => { setCalendarMonth(new Date(`${item.transaction_date.slice(0, 7)}-01T12:00:00`)); setSelectedCalendarDate(item.transaction_date); setActive('Calendario') }} className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.055] bg-white/[0.022] p-3 text-left transition hover:border-blue-300/20 hover:bg-blue-400/[0.055]"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${days <= 1 ? 'bg-amber-400/10 text-amber-300' : item.kind === 'income' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-blue-400/10 text-blue-300'}`}><CalendarDays size={17} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{item.description?.replace(' · previsto', '') || 'Movimento ricorrente'}</p><p className="mt-1 truncate text-xs text-slate-600">{label} · {accountMap[item.account_id]?.name || 'Conto'} · previsto</p></div><p className={`shrink-0 text-sm font-semibold ${item.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{item.kind === 'income' ? '+' : '−'}{euro.format(Number(item.amount))}</p></button> })}{!upcomingOccurrences.length && <EmptyState title="Nessuna scadenza imminente" description="Le ricorrenze attive compariranno qui automaticamente." />}</div><div className="rounded-[24px] border border-white/[0.055] bg-black/10 p-4"><p className="text-xs font-medium text-slate-500">Saldo previsto</p><div className="mt-5 space-y-4"><div><p className="text-[10px] uppercase tracking-[0.12em] text-slate-600">Oggi</p><p className="mt-1 text-2xl font-semibold text-white">{baseMoney(totals.balance)}</p></div><div className="h-px bg-white/[0.055]" /><div><p className="text-[10px] uppercase tracking-[0.12em] text-slate-600">Tra {upcomingHorizon} giorni</p><p className={`mt-1 text-2xl font-semibold ${projectedBalance >= totals.balance ? 'text-emerald-300' : 'text-rose-300'}`}>{baseMoney(projectedBalance)}</p><p className="mt-2 text-xs text-slate-600">Include solo le ricorrenze già programmate.</p></div></div></div></div>
            </Card></WidgetFrame>

            if (widgetId === 'accounts') return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[28px] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div><p className="section-kicker">Conti</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Disponibilità</h2></div><Landmark size={18} className="text-slate-600" /></div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {accountBalances.slice(0, 4).map(a => <div key={a.id} className="flex items-center justify-between rounded-2xl bg-white/[0.025] px-3.5 py-3"><div><p className="text-sm font-medium text-slate-200">{a.name}</p><p className="mt-0.5 text-[11px] text-slate-600">{accountTypeLabels[a.type]}</p></div><p className="text-sm font-semibold text-white">{shortEuro.format(a.computedBalance)}</p></div>)}
                {!accountBalances.length && <p className="py-4 text-center text-xs text-slate-600">Nessun conto disponibile.</p>}
              </div>
            </Card></WidgetFrame>

            return <WidgetFrame key={widgetId} widgetId={widgetId} size={widgetSizes[widgetId]} onRemove={() => removeWidget(widgetId)} draggedWidget={draggedWidget} setDraggedWidget={setDraggedWidget} onReorder={reorderWidget}><Card className="rounded-[28px] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div><p className="section-kicker">Attività recente</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Ultimi movimenti</h2></div><button onClick={() => setActive('Movimenti')} className="flex items-center gap-1 text-xs font-medium text-blue-300">Mostra tutti <ChevronRight size={15} /></button></div>
              <div className="divide-y divide-white/[0.045]">
                {transactions.slice(0, 6).map(t => {
                  const category = t.category_id ? categoryMap[t.category_id] : undefined
                  return <TransactionItem key={t.id} icon={category?.icon || (t.kind === 'income' ? '↓' : '↑')} title={t.description || category?.name || 'Movimento'} category={category?.name || 'Senza categoria'} account={accountMap[t.account_id]?.name || 'Conto'} date={dateFormatter.format(new Date(`${t.transaction_date}T12:00:00`))} amount={formatMoney(Number(t.amount), accountMap[t.account_id]?.currency || 'EUR')} kind={t.kind} onEdit={() => setEditing({ id: t.id, account_id: t.account_id, currency: accountMap[t.account_id]?.currency || 'EUR', kind: t.kind, amount: String(t.amount), category_id: t.category_id || '', description: t.description || '', transaction_date: t.transaction_date, recurrence: 'none', recurrence_end: '' })} onDelete={() => void deleteTransaction(t.id)} />
                })}
                {!transactions.length && <EmptyState title="Benvenuto in Velior" description="Aggiungi un conto e registra il primo movimento. Bastano pochi secondi per iniziare." />}
              </div>
            </Card></WidgetFrame>
          })}
        </div>

        {FEATURES.dashboardCustomization && hiddenWidgets.length > 0 && <button onClick={() => setWidgetSettingsOpen(true)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-[22px] border border-dashed border-white/[0.09] px-4 py-4 text-xs text-slate-500 transition hover:border-blue-300/20 hover:text-blue-200"><EyeOff size={15} />{hiddenWidgets.length} {hiddenWidgets.length === 1 ? 'widget nascosto' : 'widget nascosti'} · Personalizza la Home</button>}
      </> : active === 'Conti' ? <AccountsView accounts={accountBalances} transactions={transactions} baseCurrency={preferences.baseCurrency} exchangeRates={preferences.exchangeRates} accountLimit={PLAN_LIMITS.maxAccounts} onLimitReached={() => setAccountLimitOpen(true)} saving={saving} accountName={accountName} setAccountName={setAccountName} accountType={accountType} setAccountType={setAccountType} accountCurrency={accountCurrency} setAccountCurrency={setAccountCurrency} openingBalance={openingBalance} setOpeningBalance={setOpeningBalance} onAdd={() => void addAccount()} onUpdate={(id, values) => void updateAccount(id, values)} onDelete={id => void deleteAccount(id)} onOpenMovements={id => { setAccountFilter(id); setPeriod('all'); setKindFilter('all'); setCategoryFilter('all'); setActive('Movimenti') }} /> : active === 'Ricorrenti' ? <RecurringCenterView transactions={transactions} recurringTransactions={recurringTransactions} accountMap={accountMap} categoryMap={categoryMap} userId={user.id} onCreatePlanned={() => { setDraft({ ...emptyDraft(), account_id: accounts[0]?.id || '', recurrence: 'monthly' }); setEditing(null); setActive('Movimenti') }} onOpenMovements={(merchant) => { setSearch(merchant); setPeriod('all'); setKindFilter('expense'); setAccountFilter('all'); setCategoryFilter('all'); setActive('Movimenti') }} onDeleteRecurring={async (id: string) => { if (!window.confirm('Disattivare questa ricorrenza? I movimenti già creati resteranno invariati.')) return; await supabase.from('recurring_transactions').update({ is_active: false }).eq('id', id); notify('Ricorrenza disattivata'); await load() }} /> : active === 'Calendario' ? <CalendarView month={calendarMonth} setMonth={setCalendarMonth} selectedDate={selectedCalendarDate} setSelectedDate={setSelectedCalendarDate} transactions={transactions} recurringTransactions={recurringTransactions} accountMap={accountMap} categoryMap={categoryMap} onShowAll={() => { setPeriod('all'); setKindFilter('all'); setAccountFilter('all'); setCategoryFilter('all'); setActive('Movimenti') }} onAddMovement={(date) => { setDraft({ ...emptyDraft(), account_id: accounts[0]?.id || '', transaction_date: date }); setEditing(null); setPeriod('all'); setKindFilter('all'); setAccountFilter('all'); setCategoryFilter('all'); setActive('Movimenti') }} onDeleteItem={(item) => void deleteCalendarItem(item)} /> : active === 'Importa' ? <ImportView accounts={accounts} categories={categories} transactions={transactions} userId={user.id} rules={categorizationRules} saving={saving} onImport={importTransactions} /> : active === 'Esporta' ? <ExportView transactions={transactions} accounts={accounts} categories={categories} /> : active === 'Categorie' ? <CategoriesView categories={categories} transactions={transactions} recurringTransactions={recurringTransactions} saving={saving} onCreate={openNewCategory} onEdit={openEditCategory} onDelete={(category) => void deleteCategory(category)} /> : active === 'Budget' ? <BudgetView categories={categories} transactions={monthTransactions} budgets={budgets} setBudgets={setBudgets} notify={notify} /> : active === 'Investimenti' ? <InvestmentsView assets={investments} setAssets={setInvestments} notify={notify} /> : active === 'Obiettivi' ? <GoalsView goals={goals} averageMonthlySavings={averageMonthlySavings} onCreate={() => { setGoalDraft(emptyGoalDraft()); setGoalEditorOpen(true) }} onEdit={editGoal} onDelete={deleteGoal} /> : active === 'Statistiche' ? <StatisticsView transactions={transactions} categories={categories} categoryMap={categoryMap} /> : active === 'Profilo' ? <ProfileView userEmail={user.email || ''} userId={user.id} createdAt={user.created_at} lastSignInAt={user.last_sign_in_at} profile={profile} setProfile={setProfile} saving={profileSaving} onSave={() => void saveProfile()} onChangePassword={(currentPassword, newPassword) => changePassword(currentPassword, newPassword)} onDeleteAccount={() => deleteUserAccount()} avatarUrl={avatarUrl} onAvatarChange={setAvatarUrl} /> : active === 'Privacy e dati' ? <PrivacyDataView user={user} onOpenExport={() => setActive('Esporta')} /> : active === 'Supporto' ? <SupportView userEmail={user.email || ''} /> : active === 'Informazioni' ? <AboutView /> : active === 'Impostazioni' ? <SettingsView preferences={preferences} setPreferences={setPreferences} onOpenProfile={() => setActive('Profilo')} exchangeRatesUpdating={exchangeRatesUpdating} exchangeRatesError={exchangeRatesError} onUpdateExchangeRates={() => void updateExchangeRates()} /> : <MovementsView search={search} setSearch={setSearch} transactions={filteredTransactions} accounts={accounts} categories={categories} accountMap={accountMap} categoryMap={categoryMap} period={period} setPeriod={setPeriod} kindFilter={kindFilter} setKindFilter={setKindFilter} accountFilter={accountFilter} setAccountFilter={setAccountFilter} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} accountName={accountName} setAccountName={setAccountName} accountType={accountType} setAccountType={setAccountType} accountCurrency={accountCurrency} setAccountCurrency={setAccountCurrency} openingBalance={openingBalance} setOpeningBalance={setOpeningBalance} addAccount={addAccount} draft={draft} setDraft={setDraft} saveTransaction={saveTransaction} saving={saving} setEditing={setEditing} deleteTransaction={deleteTransaction} onOpenRules={() => setRulesEditorOpen(true)} />}

      {categoryEditorOpen && <div className="fixed inset-0 z-[75] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-xl rounded-[28px]"><div className="flex items-center justify-between"><div><p className="section-kicker">{categoryDraft.id ? 'Modifica' : 'Nuova categoria'}</p><h2 className="mt-1 text-xl font-semibold text-white">Categoria personalizzata</h2></div><button className="icon-button" onClick={() => setCategoryEditorOpen(false)}><X size={20} /></button></div><CategoryFields value={categoryDraft} onChange={setCategoryDraft} lockKind={Boolean(categoryDraft.id && transactions.some(transaction => transaction.category_id === categoryDraft.id))} /><div className="mt-5 flex justify-end gap-2"><button className="secondary-button !w-auto px-4" onClick={() => setCategoryEditorOpen(false)}>Annulla</button><button disabled={saving} className="primary-button !w-auto px-5" onClick={() => void saveCategory()}>{saving ? 'Salvataggio…' : categoryDraft.id ? 'Salva modifiche' : 'Crea categoria'}</button></div></Card></div>}
      {editing && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-2xl rounded-[28px]"><div className="flex items-center justify-between"><div><p className="section-kicker">Modifica</p><h2 className="mt-1 text-xl font-semibold text-white">Movimento</h2></div><button className="icon-button" onClick={() => setEditing(null)}><X size={20} /></button></div><TransactionFields value={editing} accounts={accounts} categories={categories.filter(c => c.kind === editing.kind)} onChange={setEditing} /><button disabled={saving} onClick={() => void saveTransaction(editing, true)} className="primary-button mt-4">Salva modifiche</button></Card></div>}
      {goalEditorOpen && <div className="fixed inset-0 z-[76] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-lg rounded-[30px] p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="section-kicker">Obiettivo</p><h2 className="mt-1 text-2xl font-semibold text-white">{goalDraft.id ? 'Modifica obiettivo' : 'Nuovo obiettivo'}</h2></div><button className="icon-button" onClick={() => { setGoalEditorOpen(false); setGoalDraft(emptyGoalDraft()) }}><X size={20} /></button></div><div className="mt-5 grid grid-cols-[88px_1fr] gap-3"><input className="field text-center text-xl" maxLength={4} value={goalDraft.emoji} onChange={e => setGoalDraft({ ...goalDraft, emoji: e.target.value })} aria-label="Emoji obiettivo" /><input className="field" placeholder="Nome, es. BMW GS" value={goalDraft.name} onChange={e => setGoalDraft({ ...goalDraft, name: e.target.value })} /></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><input className="field" inputMode="decimal" placeholder="Costo obiettivo" value={goalDraft.target} onChange={e => setGoalDraft({ ...goalDraft, target: e.target.value })} /><input className="field" inputMode="decimal" placeholder="Già risparmiato" value={goalDraft.saved} onChange={e => setGoalDraft({ ...goalDraft, saved: e.target.value })} /></div><p className="mt-3 text-xs leading-5 text-slate-600">La data prevista viene calcolata usando la media dei mesi in cui hai avuto un risparmio positivo. Se non ci sono mesi completi, viene usata la previsione del mese corrente.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => { setGoalEditorOpen(false); setGoalDraft(emptyGoalDraft()) }} className="secondary-button">Annulla</button><button onClick={saveGoal} className="primary-button flex items-center justify-center gap-2"><Check size={16} />Salva obiettivo</button></div></Card></div>}

      {widgetSettingsOpen && <div className="fixed inset-0 z-[75] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
        <Card className="w-full max-w-2xl rounded-[30px] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="section-kicker">Configurazione</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">Personalizza la Home</h2><p className="mt-2 text-sm leading-6 text-slate-500">Scegli cosa vedere, trascina i widget per cambiarne l'ordine e imposta la loro larghezza. Le preferenze restano salvate su questo dispositivo.</p></div>
            <button className="icon-button shrink-0" onClick={() => setWidgetSettingsOpen(false)}><X size={20} /></button>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-600">Widget nella Home</p>
            <div className="space-y-2">
              {widgetOrder.filter(id => !hiddenWidgets.includes(id)).map((id, index, visibleOrder) => {
                const widget = dashboardWidgetDefinitions.find(item => item.id === id)!
                return <div key={id} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3 transition">
                  <button onClick={() => removeWidget(id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-400/10 text-rose-300 transition hover:bg-rose-400/15" title="Rimuovi dalla Home"><X size={17} /></button>
                  <div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-200">{widget.label}</p><p className="mt-1 text-xs leading-5 text-slate-600">{widget.description}</p>
                    {resizableWidgets.includes(id) && <div className="mt-2 flex w-fit rounded-xl border border-white/[0.07] bg-[#090f1b] p-1">
                      <button onClick={() => setWidgetSize(id, 'half')} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] transition ${widgetSizes[id] === 'half' ? 'bg-blue-400/15 text-blue-200' : 'text-slate-600 hover:text-slate-300'}`}><Columns2 size={13} />Metà</button>
                      <button onClick={() => setWidgetSize(id, 'full')} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] transition ${widgetSizes[id] === 'full' ? 'bg-blue-400/15 text-blue-200' : 'text-slate-600 hover:text-slate-300'}`}><Maximize2 size={13} />Intera</button>
                    </div>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button disabled={index === 0} onClick={() => moveWidget(id, -1)} className="icon-button disabled:cursor-not-allowed disabled:opacity-20" title="Sposta sopra"><ChevronUp size={18} /></button>
                    <button disabled={index === visibleOrder.length - 1} onClick={() => moveWidget(id, 1)} className="icon-button disabled:cursor-not-allowed disabled:opacity-20" title="Sposta sotto"><ChevronDown size={18} /></button>
                  </div>
                </div>
              })}
              {hiddenWidgets.length === dashboardWidgetDefinitions.length && <div className="rounded-2xl border border-dashed border-white/[0.08] p-5 text-center text-sm text-slate-600">La Home è vuota. Aggiungi un widget dalla raccolta qui sotto.</div>}
            </div>

            {hiddenWidgets.length > 0 && <>
              <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-[0.15em] text-slate-600">Widget disponibili</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {widgetOrder.filter(id => hiddenWidgets.includes(id)).map(id => {
                  const widget = dashboardWidgetDefinitions.find(item => item.id === id)!
                  return <button key={id} onClick={() => restoreWidget(id)} className="flex items-center gap-3 rounded-2xl border border-dashed border-blue-300/15 bg-blue-400/[0.035] p-3 text-left transition hover:border-blue-300/30 hover:bg-blue-400/[0.07]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-400/10 text-blue-300"><Plus size={17} /></span>
                    <span className="min-w-0"><span className="block text-sm font-medium text-slate-200">{widget.label}</span><span className="mt-1 block text-xs leading-5 text-slate-600">Aggiungi alla Home</span></span>
                  </button>
                })}
              </div>
            </>}
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <button onClick={resetDashboardPreferences} className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.07] px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"><RotateCcw size={16} />Ripristina Home</button>
            <button onClick={() => setWidgetSettingsOpen(false)} className="rounded-2xl bg-blue-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-blue-300">Fine</button>
          </div>
        </Card>
      </div>}
      {rulesEditorOpen && <div className="fixed inset-0 z-[150] grid place-items-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={event => { if (event.target === event.currentTarget) setRulesEditorOpen(false) }}>
        <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[30px] border border-white/[0.08] bg-[#0b1220] shadow-[0_28px_100px_rgba(0,0,0,0.65)]">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.06] bg-[#0b1220]/95 px-5 py-4 backdrop-blur sm:px-7">
            <div><p className="section-kicker">Movimenti</p><h2 className="mt-1 text-xl font-semibold text-white">Regole automatiche</h2></div>
            <button type="button" className="icon-button" onClick={() => setRulesEditorOpen(false)} aria-label="Chiudi regole automatiche"><X size={18}/></button>
          </div>
          <div className="p-4 sm:p-7"><CategorizationRulesView rules={categorizationRules} categories={categories} userId={user.id} onChange={setCategorizationRules} notify={notify} embedded /></div>
        </div>
      </div>}
    </div>
  </AppShell>
}



type AccountWithBalance = Account & { computedBalance: number }

function AccountsView({ accounts, transactions, baseCurrency, exchangeRates, accountLimit, onLimitReached, saving, accountName, setAccountName, accountType, setAccountType, accountCurrency, setAccountCurrency, openingBalance, setOpeningBalance, onAdd, onUpdate, onDelete, onOpenMovements }: {
  accounts: AccountWithBalance[]
  transactions: Transaction[]
  baseCurrency: CurrencyCode
  exchangeRates: Record<string, number>
  accountLimit: number
  onLimitReached: () => void
  saving: boolean
  accountName: string
  setAccountName: (value: string) => void
  accountType: AccountType
  setAccountType: (value: AccountType) => void
  accountCurrency: CurrencyCode
  setAccountCurrency: (value: CurrencyCode) => void
  openingBalance: string
  setOpeningBalance: (value: string) => void
  onAdd: () => void
  onUpdate: (id: string, values: { name: string; type: AccountType; currency: string; openingBalance: number }) => void
  onDelete: (id: string) => void
  onOpenMovements: (id: string) => void
}) {
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editType, setEditType] = useState<AccountType>('bank')
  const [editOpening, setEditOpening] = useState('')
  const [editCurrency, setEditCurrency] = useState<CurrencyCode>('EUR')

  const convert = (amount: number, currency: string) => amount * (exchangeRates[currency] || 1) / (exchangeRates[baseCurrency] || 1)
  const totalBalance = accounts.reduce((sum, account) => sum + convert(account.computedBalance, account.currency), 0)
  const totalOpening = accounts.reduce((sum, account) => sum + convert(Number(account.opening_balance), account.currency), 0)
  const totalMovements = transactions.length

  function startEdit(account: AccountWithBalance) {
    setEditingId(account.id)
    setEditName(account.name)
    setEditType(account.type)
    setEditOpening(String(account.opening_balance))
    setEditCurrency((account.currency || 'EUR') as CurrencyCode)
  }

  function submitEdit() {
    if (!editingId) return
    const value = Number(editOpening.replace(',', '.'))
    onUpdate(editingId, { name: editName, type: editType, currency: editCurrency, openingBalance: value })
    setEditingId(null)
  }

  const accountLimitReached = Number.isFinite(accountLimit) && accounts.length >= accountLimit

  function requestCreate() {
    if (accountLimitReached) return onLimitReached()
    setCreating(true)
  }

  function submitCreate() {
    if (accountLimitReached) return onLimitReached()
    onAdd()
    setCreating(false)
  }

  return <div className="mx-auto max-w-[1280px]">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="section-kicker">Patrimonio</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Conti</h1><p className="mt-2 text-sm text-slate-500">Gestisci le disponibilità che alimentano il patrimonio e tutti i movimenti.</p></div>
      {accounts.length > 0 && <button onClick={requestCreate} className="primary-button !w-auto flex items-center justify-center gap-2 self-start sm:self-auto"><Plus size={16} />Nuovo conto</button>}
    </div>

    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      <QuickStat label="Disponibilità totale" value={formatMoney(totalBalance, baseCurrency)} note={`${accounts.length} ${accounts.length === 1 ? 'conto attivo' : 'conti attivi'}`} icon={<WalletCards size={18} />} tone={totalBalance >= 0 ? 'positive' : 'negative'} />
      <QuickStat label="Saldo iniziale" value={formatMoney(totalOpening, baseCurrency)} note="Somma dei saldi di apertura" icon={<Landmark size={18} />} tone="accent" />
      <QuickStat label="Movimenti collegati" value={String(totalMovements)} note="Su tutti i conti" icon={<ArrowUpRight size={18} />} tone="accent" />
    </div>

    {accounts.length === 0 ? <Card className="mt-4 rounded-[28px] p-5 sm:p-6">
      {!creating ? <div className="grid min-h-[260px] place-items-center rounded-[24px] border border-dashed border-white/[0.09] bg-white/[0.015] px-4 text-center">
        <div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><WalletCards size={22} /></div><h2 className="mt-4 text-base font-semibold text-white">Nessun conto ancora</h2><p className="mt-2 text-sm text-slate-600">Crea il primo conto per iniziare a calcolare patrimonio e disponibilità.</p><button onClick={requestCreate} className="primary-button !w-auto mx-auto mt-5 flex items-center justify-center gap-2"><Plus size={16} />Crea il primo conto</button></div>
      </div> : <AccountCreateForm accountName={accountName} setAccountName={setAccountName} accountType={accountType} setAccountType={setAccountType} accountCurrency={accountCurrency} setAccountCurrency={setAccountCurrency} openingBalance={openingBalance} setOpeningBalance={setOpeningBalance} saving={saving} onCancel={() => setCreating(false)} onSubmit={submitCreate} />}
    </Card> : <>
      {creating && <Card className="mt-4 rounded-[28px] p-5 sm:p-6"><AccountCreateForm accountName={accountName} setAccountName={setAccountName} accountType={accountType} setAccountType={setAccountType} accountCurrency={accountCurrency} setAccountCurrency={setAccountCurrency} openingBalance={openingBalance} setOpeningBalance={setOpeningBalance} saving={saving} onCancel={() => setCreating(false)} onSubmit={submitCreate} /></Card>}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {accounts.map(account => {
          const accountTransactions = transactions.filter(transaction => transaction.account_id === account.id)
          const income = accountTransactions.filter(transaction => transaction.kind === 'income').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
          const expense = accountTransactions.filter(transaction => transaction.kind === 'expense').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
          const isEditing = editingId === account.id
          return <Card key={account.id} className="rounded-[28px] p-5 sm:p-6">
            {isEditing ? <div>
              <div className="flex items-center justify-between"><div><p className="section-kicker">Modifica conto</p><h2 className="mt-1 text-xl font-semibold text-white">{account.name}</h2></div><button className="icon-button" onClick={() => setEditingId(null)}><X size={18} /></button></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-4"><input className="field" value={editName} onChange={event => setEditName(event.target.value)} placeholder="Nome del conto" /><select className="field" value={editType} onChange={event => setEditType(event.target.value as AccountType)}>{Object.entries(accountTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select className="field" value={editCurrency} onChange={event => setEditCurrency(event.target.value as CurrencyCode)}>{supportedCurrencies.map(code => <option key={code} value={code}>{code}</option>)}</select></div>
              <input className="field mt-3" inputMode="decimal" value={editOpening} onChange={event => setEditOpening(event.target.value)} placeholder="Saldo iniziale" />
              <div className="mt-4 flex justify-end gap-2"><button className="secondary-button" onClick={() => setEditingId(null)}>Annulla</button><button disabled={saving} className="primary-button !w-auto flex items-center gap-2" onClick={submitEdit}><Check size={16} />Salva</button></div>
            </div> : <>
              <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Landmark size={20} /></div><div className="min-w-0"><h2 className="truncate text-lg font-semibold text-white">{account.name}</h2><p className="mt-1 text-xs text-slate-600">{accountTypeLabels[account.type]}</p></div></div><div className="flex gap-1"><button className="icon-button" title="Modifica conto" onClick={() => startEdit(account)}><Pencil size={16} /></button><button className="icon-button text-rose-300" title={accountTransactions.length ? 'Il conto contiene movimenti' : 'Elimina conto'} onClick={() => onDelete(account.id)}><Trash2 size={16} /></button></div></div>
              <p className={`mt-6 text-3xl font-semibold tracking-[-0.04em] ${account.computedBalance >= 0 ? 'text-white' : 'text-rose-300'}`}>{euro.format(account.computedBalance)}</p><p className="mt-1 text-xs text-slate-600">Saldo disponibile</p>
              <div className="mt-5 grid grid-cols-3 gap-2"><div className="rounded-2xl bg-white/[0.025] p-3"><p className="text-[10px] uppercase tracking-[0.13em] text-slate-600">Entrate</p><p className="mt-1 text-sm font-semibold text-emerald-300">+{formatMoney(income, account.currency, true)}</p></div><div className="rounded-2xl bg-white/[0.025] p-3"><p className="text-[10px] uppercase tracking-[0.13em] text-slate-600">Uscite</p><p className="mt-1 text-sm font-semibold text-rose-300">-{formatMoney(expense, account.currency, true)}</p></div><div className="rounded-2xl bg-white/[0.025] p-3"><p className="text-[10px] uppercase tracking-[0.13em] text-slate-600">Movimenti</p><p className="mt-1 text-sm font-semibold text-white">{accountTransactions.length}</p></div></div>
              <button onClick={() => onOpenMovements(account.id)} className="secondary-button mt-4 flex w-full items-center justify-center gap-2">Mostra movimenti <ChevronRight size={16} /></button>
            </>}
          </Card>
        })}
      </div>
    </>}
  </div>
}

function AccountCreateForm({ accountName, setAccountName, accountType, setAccountType, accountCurrency, setAccountCurrency, openingBalance, setOpeningBalance, saving, onCancel, onSubmit }: { accountName: string; setAccountName: (value: string) => void; accountType: AccountType; setAccountType: (value: AccountType) => void; accountCurrency: CurrencyCode; setAccountCurrency: (value: CurrencyCode) => void; openingBalance: string; setOpeningBalance: (value: string) => void; saving: boolean; onCancel: () => void; onSubmit: () => void }) {
  return <div><div><p className="section-kicker">Nuova disponibilità</p><h2 className="mt-1 text-xl font-semibold text-white">Aggiungi conto</h2><p className="mt-2 text-sm text-slate-600">Inserisci il saldo reale alla data di creazione. I movimenti successivi aggiorneranno automaticamente la disponibilità.</p></div><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><input className="field" placeholder="Nome del conto" value={accountName} onChange={event => setAccountName(event.target.value)} /><select className="field" value={accountType} onChange={event => setAccountType(event.target.value as AccountType)}>{Object.entries(accountTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select className="field" value={accountCurrency} onChange={event => setAccountCurrency(event.target.value as CurrencyCode)}>{supportedCurrencies.map(code => <option key={code} value={code}>{code} · {currencyLabels[code]}</option>)}</select><input className="field" inputMode="decimal" placeholder="Saldo iniziale" value={openingBalance} onChange={event => setOpeningBalance(event.target.value)} /></div><div className="mt-4 flex justify-end gap-2"><button className="secondary-button" onClick={onCancel}>Annulla</button><button disabled={saving} className="primary-button !w-auto flex items-center gap-2" onClick={onSubmit}><Plus size={16} />Crea conto</button></div></div>
}

function GoalsView({ goals, averageMonthlySavings, onCreate, onEdit, onDelete }: { goals: FinancialGoal[]; averageMonthlySavings: number; onCreate: () => void; onEdit: (goal: FinancialGoal) => void; onDelete: (id: string) => void }) {
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const totalRemaining = Math.max(0, totalTarget - totalSaved)
  const overallProgress = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0

  return <div className="mx-auto max-w-[1280px]">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="section-kicker">Pianificazione</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">Obiettivi</h1><p className="mt-2 text-sm text-slate-500">Organizza i tuoi traguardi e controlla quando potrai raggiungerli.</p></div>
      {goals.length > 0 && <button onClick={onCreate} className="primary-button !w-auto flex items-center justify-center gap-2 self-start sm:self-auto"><Plus size={16} />Nuovo obiettivo</button>}
    </div>

    {goals.length > 0 && <div className="mt-6 grid gap-3 md:grid-cols-3">
      <Card className="rounded-[26px] p-5"><p className="section-kicker">Risparmiato</p><p className="mt-3 text-2xl font-semibold text-white">{shortEuro.format(totalSaved)}</p><p className="mt-1 text-xs text-slate-600">su {shortEuro.format(totalTarget)} complessivi</p></Card>
      <Card className="rounded-[26px] p-5"><p className="section-kicker">Da raggiungere</p><p className="mt-3 text-2xl font-semibold text-white">{shortEuro.format(totalRemaining)}</p><p className="mt-1 text-xs text-slate-600">distribuiti su {goals.length} {goals.length === 1 ? 'obiettivo' : 'obiettivi'}</p></Card>
      <Card className="rounded-[26px] p-5"><p className="section-kicker">Avanzamento</p><p className="mt-3 text-2xl font-semibold text-white">{Math.round(overallProgress)}%</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.055]"><div className="h-full rounded-full bg-blue-400 transition-all" style={{ width: `${overallProgress}%` }} /></div></Card>
    </div>}

    <Card className="mt-5 rounded-[30px] p-5 sm:p-6">
      {goals.length ? <div className="grid gap-4 md:grid-cols-2">
        {goals.map(goal => {
          const progress = Math.min(100, Math.max(0, (goal.saved / goal.target) * 100))
          const remaining = Math.max(0, goal.target - goal.saved)
          const months = averageMonthlySavings > 0 ? Math.ceil(remaining / averageMonthlySavings) : null
          const targetDate = months !== null ? new Date(new Date().getFullYear(), new Date().getMonth() + months, 1) : null
          return <div key={goal.id} className="rounded-[26px] border border-white/[0.065] bg-white/[0.025] p-5">
            <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-2xl">{goal.emoji}</div><div className="min-w-0"><h2 className="truncate text-lg font-semibold text-white">{goal.name}</h2><p className="mt-1 text-xs text-slate-500">{shortEuro.format(goal.saved)} di {shortEuro.format(goal.target)}</p></div></div><div className="flex shrink-0 gap-1"><button onClick={() => onEdit(goal)} className="icon-button" title="Modifica obiettivo"><Pencil size={15} /></button><button onClick={() => onDelete(goal.id)} className="icon-button hover:text-rose-300" title="Elimina obiettivo"><Trash2 size={15} /></button></div></div>
            <div className="mt-5 flex items-end justify-between gap-3"><div><p className="text-xs text-slate-600">Mancano</p><p className="mt-1 font-semibold text-slate-200">{shortEuro.format(remaining)}</p></div><p className="text-2xl font-semibold text-blue-200">{Math.round(progress)}%</p></div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.055]"><div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-cyan-300 transition-all" style={{ width: `${progress}%` }} /></div>
            <div className="mt-4 rounded-2xl bg-[#080d18] px-4 py-3"><p className="text-xs text-slate-600">Data stimata</p><p className="mt-1 text-sm font-medium text-slate-300">{remaining <= 0 ? 'Obiettivo raggiunto' : targetDate ? targetDate.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) : 'Serve un risparmio mensile positivo'}</p></div>
          </div>
        })}
      </div> : <div className="rounded-[26px] border border-dashed border-blue-300/15 bg-blue-400/[0.025] px-5 py-12 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Target size={25} /></div><h2 className="mt-4 text-lg font-semibold text-white">Nessun obiettivo ancora</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Crea il tuo primo traguardo. Velior userà il tuo risparmio medio per stimare quando potrai raggiungerlo.</p><button onClick={onCreate} className="primary-button !w-auto mx-auto mt-6 inline-flex items-center justify-center gap-2"><Plus size={16} />Crea il primo obiettivo</button></div>}
    </Card>
  </div>
}


function SettingsView({ preferences, setPreferences, onOpenProfile, exchangeRatesUpdating, exchangeRatesError, onUpdateExchangeRates }: { preferences: AppPreferences; setPreferences: (value: AppPreferences) => void; onOpenProfile: () => void; exchangeRatesUpdating: boolean; exchangeRatesError: string; onUpdateExchangeRates: () => void }) {
  const themes: { id: AppTheme; label: string; description: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Chiaro', description: 'Interfaccia luminosa', icon: Sun },
    { id: 'dark', label: 'Scuro', description: 'Riduce la luminosità', icon: Moon },
    { id: 'system', label: 'Sistema', description: 'Segue il dispositivo', icon: Monitor },
  ]
  return <section className="mx-auto w-full max-w-4xl px-3 sm:px-6">
    <div className="mb-7">
      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/70">Preferenze</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">Impostazioni app</h1>
      <p className="mt-2 text-sm text-slate-500">Personalizza il comportamento e l’aspetto di Velior su questo dispositivo.</p>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6 lg:col-span-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Aspetto</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Tema dell’interfaccia</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">La modifica viene applicata subito e salvata sul dispositivo.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {themes.map(({ id, label, description, icon: Icon }) => {
            const selected = preferences.theme === id
            return <button key={id} type="button" aria-pressed={selected} onClick={() => setPreferences({ ...preferences, theme: id })} className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${selected ? 'border-blue-400/45 bg-blue-400/10 ring-2 ring-blue-400/10' : 'border-white/[0.075] bg-white/[0.025] hover:bg-white/[0.05]'}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${selected ? 'bg-blue-400 text-slate-950' : 'bg-white/[0.05] text-slate-400'}`}><Icon size={19} /></span>
              <span><span className="block text-sm font-semibold text-white">{label}</span><span className="mt-0.5 block text-xs text-slate-500">{description}</span></span>
              {selected && <Check size={16} className="ml-auto text-blue-300" />}
            </button>
          })}
        </div>
      </Card>
      <Card className="p-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Avvio</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Pagina iniziale</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">Scegli quale sezione mostrare quando apri l’app.</p>
        <select className="field mt-5" value={preferences.startPage} onChange={e => setPreferences({ ...preferences, startPage: e.target.value as AppPreferences['startPage'] })}>
          <option value="Panoramica">Panoramica</option><option value="Conti">Conti</option><option value="Movimenti">Movimenti</option>
        </select>
      </Card>
      <Card className="p-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Interfaccia</p>
        <div className="mt-2 flex items-start justify-between gap-5">
          <div><h2 className="text-lg font-semibold text-white">Pulsante notifiche</h2><p className="mt-1 text-xs leading-5 text-slate-500">Mostra o nasconde la campanella nella barra superiore.</p></div>
          <button type="button" role="switch" aria-checked={preferences.showNotifications} onClick={() => setPreferences({ ...preferences, showNotifications: !preferences.showNotifications })} className={`relative mt-1 h-7 w-12 rounded-full border transition ${preferences.showNotifications ? 'border-blue-300/40 bg-blue-400/30' : 'border-white/10 bg-white/[0.04]'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${preferences.showNotifications ? 'left-6' : 'left-1'}`} /></button>
        </div>
      </Card>
      <Card className="p-6 lg:col-span-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Valute</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Valuta principale e tassi di cambio</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">I totali della dashboard vengono convertiti nella valuta principale. Velior aggiorna automaticamente i cambi una volta al giorno usando tassi di riferimento istituzionali.</p>
        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
          <div className="flex items-start gap-3">
            <button type="button" role="switch" aria-checked={preferences.autoUpdateExchangeRates} onClick={() => setPreferences({ ...preferences, autoUpdateExchangeRates: !preferences.autoUpdateExchangeRates })} className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border transition ${preferences.autoUpdateExchangeRates ? 'border-blue-300/40 bg-blue-400/30' : 'border-white/10 bg-white/[0.04]'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${preferences.autoUpdateExchangeRates ? 'left-6' : 'left-1'}`} /></button>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Aggiornamento automatico</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Controllo giornaliero all’apertura di Velior. Gli ultimi tassi salvati restano disponibili anche senza connessione.</p>
              {preferences.exchangeRatesUpdatedAt && <p className="mt-1 text-[11px] leading-5 text-blue-300/70">Ultimo aggiornamento: {new Date(preferences.exchangeRatesUpdatedAt).toLocaleString('it-IT')} · tassi del {preferences.exchangeRatesDate ? new Date(`${preferences.exchangeRatesDate}T12:00:00`).toLocaleDateString('it-IT') : 'giorno disponibile'}</p>}
              {exchangeRatesError && <p className="mt-1 text-[11px] leading-5 text-rose-300">{exchangeRatesError}. Verranno usati gli ultimi tassi salvati.</p>}
            </div>
          </div>
          <button type="button" onClick={onUpdateExchangeRates} disabled={exchangeRatesUpdating} className="secondary-button mt-4 flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto sm:w-auto"><RotateCcw size={15} className={exchangeRatesUpdating ? 'animate-spin' : ''} />{exchangeRatesUpdating ? 'Aggiornamento…' : 'Aggiorna ora'}</button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label><span className="text-xs text-slate-500">Valuta principale</span><select className="field mt-2" value={preferences.baseCurrency} onChange={e => setPreferences({ ...preferences, baseCurrency: e.target.value as CurrencyCode })}>{supportedCurrencies.map(code => <option key={code} value={code}>{code} · {currencyLabels[code]}</option>)}</select></label>{supportedCurrencies.filter(code => code !== 'EUR').map(code => <label key={code}><span className="text-xs text-slate-500">1 {code} in EUR</span><input className="field mt-2" inputMode="decimal" value={Number(preferences.exchangeRates[code] ?? 0).toFixed(code === 'JPY' ? 6 : 4)} readOnly={preferences.autoUpdateExchangeRates} onChange={e => { const value = Number(e.target.value.replace(',', '.')); setPreferences({ ...preferences, exchangeRates: { ...preferences.exchangeRates, [code]: Number.isFinite(value) && value > 0 ? value : preferences.exchangeRates[code] } }) }} /></label>)}</div>
        <p className="mt-3 text-[11px] leading-5 text-slate-600">Disattiva l’aggiornamento automatico soltanto per inserire manualmente i cambi. Le quotazioni sono indicative e possono differire da quelle applicate dalla banca.</p>
      </Card>
      <Card className="p-6 lg:col-span-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Account</p>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-semibold text-white">Dati personali e sicurezza</h2><p className="mt-1 text-xs leading-5 text-slate-500">Nome, cognome, anno di nascita e modifica della password.</p></div>
          <button type="button" onClick={onOpenProfile} className="rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.07]">Apri profilo</button>
        </div>
      </Card>
      <Card className="p-6 lg:col-span-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">Informazioni legali</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Privacy, termini e assistenza</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">Velior è uno strumento informativo e non offre consulenza finanziaria, fiscale, legale o bancaria.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a href="/privacy" target="_blank" rel="noreferrer" className="secondary-button justify-center">Privacy <ExternalLink size={14} /></a>
          <a href="/terms" target="_blank" rel="noreferrer" className="secondary-button justify-center">Termini <ExternalLink size={14} /></a>
          <a href="/gdpr" target="_blank" rel="noreferrer" className="secondary-button justify-center">Diritti GDPR <ExternalLink size={14} /></a>
          <a href="/security" target="_blank" rel="noreferrer" className="secondary-button justify-center">Sicurezza <ExternalLink size={14} /></a>
          <a href="/cookies" target="_blank" rel="noreferrer" className="secondary-button justify-center">Cookie <ExternalLink size={14} /></a>
          <a href="/contacts" target="_blank" rel="noreferrer" className="secondary-button justify-center">Contatti <ExternalLink size={14} /></a>
          <a href="/about" target="_blank" rel="noreferrer" className="secondary-button justify-center">Chi siamo <ExternalLink size={14} /></a>
          <a href="/licenses" target="_blank" rel="noreferrer" className="secondary-button justify-center">Licenze <ExternalLink size={14} /></a>
        </div>
        <p className="mt-5 border-t border-white/[0.06] pt-4 text-xs text-slate-600">Versione {APP_INFO.version} · {APP_INFO.buildLabel}</p>
      </Card>
    </div>
  </section>
}


function PrivacyDataView({ user, onOpenExport }: { user: User; onOpenExport: () => void }) {
  type ConsentRecord = { id: string; consent_type: string; granted: boolean; policy_version: string; created_at: string }
  type PrivacyRequest = { id: string; request_type: string; status: string; created_at: string }
  const consentKey = `velior-marketing-consent-${user.id}`
  const [marketingConsent, setMarketingConsent] = useState(() => localStorage.getItem(consentKey) === 'true' || user.user_metadata?.marketing_consent === true)
  const [consents, setConsents] = useState<ConsentRecord[]>([])
  const [requests, setRequests] = useState<PrivacyRequest[]>([])
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState<string | null>(null)
  const policyVersion = '2026-07-22'

  useEffect(() => { void loadPrivacyData() }, [])

  async function loadPrivacyData() {
    setLoading(true)
    const [consentResult, requestResult] = await Promise.all([
      supabase.from('privacy_consents').select('id,consent_type,granted,policy_version,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('privacy_requests').select('id,request_type,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    ])
    if (!consentResult.error) setConsents(consentResult.data || [])
    if (!requestResult.error) setRequests(requestResult.data || [])
    setLoading(false)
  }

  async function recordConsent(consentType: string, granted: boolean) {
    await supabase.from('privacy_consents').insert({
      user_id: user.id,
      consent_type: consentType,
      granted,
      policy_version: policyVersion,
      source: 'privacy_center',
    })
  }

  async function updateConsent(value: boolean) {
    setMarketingConsent(value)
    localStorage.setItem(consentKey, String(value))
    setSaving(true)
    const updatedAt = new Date().toISOString()
    const result = await supabase.auth.updateUser({ data: { marketing_consent: value, marketing_consent_updated_at: updatedAt } })
    if (result.error) {
      setMarketingConsent(!value)
      localStorage.setItem(consentKey, String(!value))
      window.alert('Non è stato possibile aggiornare il consenso. Riprova.')
    } else {
      await recordConsent('marketing', value)
      await loadPrivacyData()
    }
    setSaving(false)
  }

  async function createPrivacyRequest(requestType: 'access' | 'portability' | 'rectification' | 'restriction' | 'deletion') {
    const labels: Record<string, string> = { access: 'accesso ai dati', portability: 'portabilità dei dati', rectification: 'rettifica dei dati', restriction: 'limitazione del trattamento', deletion: 'cancellazione dei dati' }
    if (!window.confirm(`Inviare una richiesta di ${labels[requestType]}?`)) return
    setRequesting(requestType)
    const result = await supabase.from('privacy_requests').insert({ user_id: user.id, request_type: requestType, status: 'submitted' })
    if (result.error) window.alert('Impossibile registrare la richiesta. Verifica di aver eseguito gli script SQL richiesti dal modulo GDPR.')
    else { window.alert('Richiesta registrata. La troverai nella cronologia qui sotto.'); await loadPrivacyData() }
    setRequesting(null)
  }

  const consentLabels: Record<string, string> = { terms: 'Termini di servizio', privacy: 'Informativa privacy', marketing: 'Comunicazioni marketing', cookies: 'Preferenze cookie' }
  const requestLabels: Record<string, string> = { access: 'Accesso ai dati', portability: 'Portabilità', rectification: 'Rettifica', restriction: 'Limitazione', deletion: 'Cancellazione' }
  const statusLabels: Record<string, string> = { submitted: 'Inviata', processing: 'In lavorazione', completed: 'Completata', rejected: 'Respinta' }

  return <section className="mx-auto w-full max-w-5xl px-3 sm:px-6">
    <div className="mb-7"><p className="section-kicker">Centro privacy</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">Privacy e dati</h1><p className="mt-2 text-sm text-slate-500">Gestisci consensi, portabilità e richieste relative ai tuoi dati personali.</p></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-6 lg:col-span-2"><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Shield size={20}/></div><div><h2 className="text-lg font-semibold text-white">Come Velior tratta i documenti</h2><p className="mt-2 text-sm leading-6 text-slate-500">Gli estratti conto vengono elaborati sul dispositivo. Il file originale non viene conservato; vengono salvati solo i movimenti che scegli di importare. I dati finanziari restano associati al tuo account e protetti dalle regole di accesso di Supabase.</p></div></div></Card>

      <Card className="p-6"><p className="section-kicker">Consensi</p><div className="mt-3 flex items-start justify-between gap-5"><div><h2 className="text-lg font-semibold text-white">Aggiornamenti Velior</h2><p className="mt-1 text-xs leading-5 text-slate-500">Comunicazioni facoltative su novità e funzionalità. La scelta non condiziona l’uso dell’app.</p></div><button type="button" role="switch" aria-checked={marketingConsent} disabled={saving} onClick={() => void updateConsent(!marketingConsent)} className={`relative mt-1 h-7 w-12 shrink-0 rounded-full border transition ${marketingConsent ? 'border-blue-300/40 bg-blue-400/30' : 'border-white/10 bg-white/[0.04]'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${marketingConsent ? 'left-6' : 'left-1'}`}/></button></div><p className="mt-5 border-t border-white/[0.06] pt-4 text-[11px] text-slate-600">Versione informative: {policyVersion}</p></Card>

      <Card className="p-6"><p className="section-kicker">Portabilità</p><h2 className="mt-2 text-lg font-semibold text-white">Esporta i tuoi dati</h2><p className="mt-1 text-xs leading-5 text-slate-500">Scarica conti, categorie e movimenti. Per una richiesta formale GDPR puoi usare il pulsante dedicato.</p><div className="mt-5 grid gap-2"><button type="button" onClick={onOpenExport} className="secondary-button w-full justify-center"><Download size={15}/>Apri esportazione</button><button type="button" disabled={requesting === 'portability'} onClick={() => void createPrivacyRequest('portability')} className="secondary-button w-full justify-center"><FileText size={15}/>{requesting === 'portability' ? 'Invio…' : 'Richiedi esportazione GDPR'}</button></div></Card>

      <Card className="p-6 lg:col-span-2"><p className="section-kicker">I tuoi diritti</p><h2 className="mt-2 text-lg font-semibold text-white">Richieste privacy</h2><p className="mt-1 text-xs leading-5 text-slate-500">Puoi esercitare i diritti di accesso, rettifica, limitazione e cancellazione. La cancellazione dell’account resta disponibile anche nella pagina Profilo.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><button disabled={!!requesting} onClick={() => void createPrivacyRequest('access')} className="secondary-button justify-center">Accesso ai dati</button><button disabled={!!requesting} onClick={() => void createPrivacyRequest('rectification')} className="secondary-button justify-center">Rettifica</button><button disabled={!!requesting} onClick={() => void createPrivacyRequest('restriction')} className="secondary-button justify-center">Limitazione</button><button disabled={!!requesting} onClick={() => void createPrivacyRequest('deletion')} className="secondary-button justify-center border-rose-400/20 text-rose-200">Cancellazione</button></div></Card>

      <Card className="p-6"><p className="section-kicker">Cronologia consensi</p><h2 className="mt-2 text-lg font-semibold text-white">Scelte registrate</h2><div className="mt-4 space-y-3">{loading ? <p className="text-xs text-slate-500">Caricamento…</p> : consents.length ? consents.map(item => <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3"><div><p className="text-sm text-slate-200">{consentLabels[item.consent_type] || item.consent_type}</p><p className="mt-1 text-[11px] text-slate-600">{new Date(item.created_at).toLocaleString('it-IT')} · v. {item.policy_version}</p></div><span className={item.granted ? 'text-xs text-emerald-300' : 'text-xs text-slate-500'}>{item.granted ? 'Accettato' : 'Revocato'}</span></div>) : <p className="text-xs leading-5 text-slate-500">Le nuove modifiche ai consensi compariranno qui.</p>}</div></Card>

      <Card className="p-6"><p className="section-kicker">Cronologia richieste</p><h2 className="mt-2 text-lg font-semibold text-white">Stato delle richieste</h2><div className="mt-4 space-y-3">{loading ? <p className="text-xs text-slate-500">Caricamento…</p> : requests.length ? requests.map(item => <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3"><div><p className="text-sm text-slate-200">{requestLabels[item.request_type] || item.request_type}</p><p className="mt-1 text-[11px] text-slate-600">{new Date(item.created_at).toLocaleString('it-IT')}</p></div><span className="text-xs text-blue-300">{statusLabels[item.status] || item.status}</span></div>) : <p className="text-xs leading-5 text-slate-500">Non hai ancora inviato richieste privacy.</p>}</div></Card>

      <Card className="p-6 lg:col-span-2"><p className="section-kicker">Conservazione</p><h2 className="mt-2 text-lg font-semibold text-white">Tempi di conservazione</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white/[0.025] p-4"><p className="text-sm font-medium text-slate-200">Account e dati finanziari</p><p className="mt-2 text-xs leading-5 text-slate-500">Conservati finché l’account resta attivo o fino alla richiesta di cancellazione.</p></div><div className="rounded-2xl bg-white/[0.025] p-4"><p className="text-sm font-medium text-slate-200">Ticket di assistenza</p><p className="mt-2 text-xs leading-5 text-slate-500">Conservati per il tempo necessario alla gestione e alla tutela del servizio.</p></div><div className="rounded-2xl bg-white/[0.025] p-4"><p className="text-sm font-medium text-slate-200">Consensi e richieste</p><p className="mt-2 text-xs leading-5 text-slate-500">Conservati come prova delle scelte e dell’adempimento degli obblighi.</p></div></div></Card>

      <Card className="p-6 lg:col-span-2"><p className="section-kicker">Documentazione</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><a href="/privacy" target="_blank" rel="noreferrer" className="secondary-button justify-center">Privacy<ExternalLink size={14}/></a><a href="/terms" target="_blank" rel="noreferrer" className="secondary-button justify-center">Termini<ExternalLink size={14}/></a><a href="/cookies" target="_blank" rel="noreferrer" className="secondary-button justify-center">Cookie<ExternalLink size={14}/></a><a href="/licenses" target="_blank" rel="noreferrer" className="secondary-button justify-center">Licenze<ExternalLink size={14}/></a></div></Card>
    </div>
  </section>
}

function SupportView({ userEmail }: { userEmail: string }) {
  type TicketKind = 'support' | 'bug' | 'feedback'
  const [section, setSection] = useState<'home' | 'faq' | 'contact' | 'bug' | 'feedback'>('home')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [pageUrl, setPageUrl] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [sentTicket, setSentTicket] = useState<number | null>(null)
  const faqs = [
    ['Come importo un estratto conto?', 'Apri Importa, seleziona il conto di destinazione e carica il documento. Controlla l’anteprima prima di confermare i movimenti.'],
    ['Quali banche sono supportate?', 'Velior supporta il parser dedicato Revolut e UniCredit, oltre al riconoscimento generico. Aggiungeremo altre banche quando avremo estratti conto reali e anonimizzati per testare i formati.'],
    ['Il PDF viene conservato?', 'No. Il file originale viene elaborato sul dispositivo e non viene archiviato da Velior.'],
    ['Posso modificare un movimento importato?', 'Sì. Puoi correggere descrizione, importo e categoria sia nell’anteprima sia dopo l’importazione.'],
    ['Come esporto i miei dati?', 'Apri la voce Esporta dal menu laterale oppure Privacy e dati dal menu del profilo.'],
    ['Come elimino il mio account?', 'Apri Profilo e sicurezza e usa la sezione Elimina account. L’operazione è definitiva.'],
  ]

  async function submitTicket(kind: TicketKind) {
    if (!subject.trim() || !message.trim()) return window.alert('Compila oggetto e messaggio.')
    setSending(true)
    setSentTicket(null)
    try {
      const { data: authData } = await supabase.auth.getUser()
      const currentUser = authData.user
      if (!currentUser) throw new Error('Sessione scaduta. Accedi di nuovo.')
      let attachmentUrl: string | null = null
      if (attachment) {
        if (attachment.size > 5 * 1024 * 1024) throw new Error('Lo screenshot non può superare 5 MB.')
        const extension = attachment.name.split('.').pop()?.toLowerCase() || 'png'
        const path = `${currentUser.id}/${crypto.randomUUID()}.${extension}`
        const upload = await supabase.storage.from('ticket-attachments').upload(path, attachment, { upsert: false })
        if (upload.error) throw upload.error
        attachmentUrl = path
      }
      const technical = {
        app_version: '2.16.1',
        user_agent: navigator.userAgent,
        platform: navigator.platform || 'Non disponibile',
        screen: `${window.screen.width}x${window.screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        page_url: pageUrl.trim() || window.location.href,
      }
      const result = await supabase.from('support_tickets').insert({
        user_id: currentUser.id,
        user_email: userEmail,
        kind,
        subject: subject.trim(),
        message: message.trim(),
        priority: kind === 'bug' ? priority : 'medium',
        status: 'open',
        attachment_path: attachmentUrl,
        technical_info: technical,
      }).select('ticket_number').single()
      if (result.error) throw result.error
      setSentTicket(Number(result.data.ticket_number))
      setSubject(''); setMessage(''); setPageUrl(''); setAttachment(null); setPriority('medium')
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Impossibile inviare la richiesta.')
    } finally { setSending(false) }
  }

  if (section === 'faq') return <section className="mx-auto w-full max-w-3xl px-3 sm:px-6"><button onClick={() => setSection('home')} className="secondary-button mb-6 !w-auto"><ChevronLeft size={15}/>Indietro</button><div className="text-center"><p className="section-kicker">Centro assistenza</p><h1 className="mt-2 text-3xl font-semibold text-white">Domande frequenti</h1></div><div className="mt-7 space-y-3">{faqs.map(([q,a]) => <details key={q} className="w-full rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5"><summary className="cursor-pointer font-semibold text-white">{q}</summary><p className="mt-3 text-sm leading-6 text-slate-500">{a}</p></details>)}</div></section>

  const kind: TicketKind | null = section === 'contact' ? 'support' : section === 'bug' ? 'bug' : section === 'feedback' ? 'feedback' : null
  if (kind) return <section className="mx-auto w-full max-w-3xl px-3 sm:px-6"><button onClick={() => { setSection('home'); setSentTicket(null) }} className="secondary-button mb-5 !w-auto"><ChevronLeft size={15}/>Indietro</button><p className="section-kicker">{kind === 'bug' ? 'Segnalazione tecnica' : kind === 'feedback' ? 'Aiutaci a migliorare' : 'Assistenza'}</p><h1 className="mt-2 text-3xl font-semibold text-white">{kind === 'bug' ? 'Segnala un bug' : kind === 'feedback' ? 'Invia un suggerimento' : 'Contatta il supporto'}</h1>{sentTicket ? <Card className="mt-6 p-7 text-center"><CheckCircle2 className="mx-auto h-11 w-11 text-emerald-300"/><h2 className="mt-4 text-xl font-semibold text-white">Richiesta inviata</h2><p className="mt-2 text-sm text-slate-500">Il ticket <strong className="text-slate-200">#{sentTicket}</strong> è stato salvato. Potrai ricevere assistenza all’indirizzo {userEmail}.</p><button className="secondary-button mt-5 !w-auto" onClick={() => setSentTicket(null)}>Invia un’altra richiesta</button></Card> : <Card className="mt-6 p-6"><label className="text-xs text-slate-500">Oggetto<input className="field mt-2" value={subject} onChange={e=>setSubject(e.target.value)} placeholder={kind === 'bug' ? 'Descrivi brevemente il problema' : kind === 'feedback' ? 'Quale funzione vorresti?' : 'Come possiamo aiutarti?'} /></label><label className="mt-4 block text-xs text-slate-500">Messaggio<textarea className="field mt-2 min-h-40 resize-y" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Scrivi tutti i dettagli utili…" /></label>{kind === 'bug' && <><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs text-slate-500">Priorità<select className="field mt-2" value={priority} onChange={e=>setPriority(e.target.value as 'low'|'medium'|'high')}><option value="low">Bassa</option><option value="medium">Media</option><option value="high">Alta</option></select></label><label className="text-xs text-slate-500">Pagina in cui è successo<input className="field mt-2" value={pageUrl} onChange={e=>setPageUrl(e.target.value)} placeholder="Es. Importa estratto conto" /></label></div><label className="mt-4 block text-xs text-slate-500">Screenshot facoltativo<input type="file" accept="image/png,image/jpeg,image/webp" className="field mt-2 file:mr-3 file:rounded-xl file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-slate-200" onChange={e=>setAttachment(e.target.files?.[0] || null)} /></label></>}<p className="mt-3 text-xs leading-5 text-slate-600">La richiesta viene salvata in Velior insieme a versione dell’app e informazioni tecniche del dispositivo. Non vengono inclusi saldi o movimenti finanziari.</p><button disabled={sending} onClick={() => void submitTicket(kind)} className="primary-button mt-5 w-full justify-center"><LifeBuoy size={16}/>{sending ? 'Invio in corso…' : 'Invia richiesta'}</button></Card>}</section>

  return <section className="mx-auto w-full max-w-5xl px-3 sm:px-6"><div className="mb-7"><p className="section-kicker">Siamo qui per aiutarti</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">Supporto</h1><p className="mt-2 text-sm text-slate-500">Trova una risposta oppure apri una richiesta tracciabile.</p></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"><button onClick={()=>setSection('faq')} className="text-left"><Card className="h-full p-6 transition hover:border-blue-300/25"><HelpCircle className="text-blue-300"/><h2 className="mt-5 text-lg font-semibold text-white">FAQ</h2><p className="mt-2 text-sm leading-6 text-slate-500">Risposte rapide alle domande frequenti.</p></Card></button><button onClick={()=>setSection('contact')} className="text-left"><Card className="h-full p-6 transition hover:border-blue-300/25"><Mail className="text-cyan-300"/><h2 className="mt-5 text-lg font-semibold text-white">Supporto</h2><p className="mt-2 text-sm leading-6 text-slate-500">Apri un ticket di assistenza.</p></Card></button><button onClick={()=>setSection('bug')} className="text-left"><Card className="h-full p-6 transition hover:border-blue-300/25"><Bug className="text-rose-300"/><h2 className="mt-5 text-lg font-semibold text-white">Segnala bug</h2><p className="mt-2 text-sm leading-6 text-slate-500">Invia dettagli e screenshot facoltativo.</p></Card></button><button onClick={()=>setSection('feedback')} className="text-left"><Card className="h-full p-6 transition hover:border-blue-300/25"><Lightbulb className="text-amber-300"/><h2 className="mt-5 text-lg font-semibold text-white">Suggerimento</h2><p className="mt-2 text-sm leading-6 text-slate-500">Proponi una funzione o un miglioramento.</p></Card></button></div><Card className="mt-5 p-5"><div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between"><span className="text-slate-500">Versione applicazione</span><span className="font-medium text-slate-200">Velior {APP_INFO.version} · {APP_INFO.buildLabel}</span></div></Card></section>
}
function AboutView() {
  const links = [
    ['/about', 'Chi siamo'], ['/privacy', 'Privacy Policy'], ['/terms', 'Termini e Condizioni'], ['/gdpr', 'Diritti GDPR'],
    ['/security', 'Sicurezza'], ['/contacts', 'Contatti'], ['/cookies', 'Cookie'], ['/licenses', 'Licenze Open Source'],
  ] as const
  return <section className="mx-auto max-w-3xl"><Card className="overflow-hidden p-0"><div className="bg-gradient-to-br from-blue-400/15 to-cyan-300/5 px-6 py-10 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-blue-400 text-slate-950 shadow-xl shadow-blue-500/15"><Gauge size={31}/></div><h1 className="mt-5 text-3xl font-semibold text-white">{APP_INFO.name}</h1><p className="mt-2 text-sm text-slate-500">Il tuo patrimonio personale, in un unico posto.</p></div><div className="space-y-4 p-6"><div className="flex justify-between gap-4 border-b border-white/[0.06] pb-4"><span className="text-slate-500">Versione</span><span className="text-slate-200">{APP_INFO.version}</span></div><div className="flex justify-between gap-4 border-b border-white/[0.06] pb-4"><span className="text-slate-500">Build</span><span className="text-right text-slate-200">{APP_INFO.buildLabel}</span></div><div className="flex justify-between gap-4"><span className="text-slate-500">Origine</span><span className="text-slate-200">Creato in Italia</span></div><div className="grid gap-3 pt-3 sm:grid-cols-2">{links.map(([href,label]) => <a key={href} href={href} target="_blank" rel="noreferrer" className="secondary-button justify-center">{label}</a>)}</div><p className="pt-3 text-center text-xs text-slate-600">© 2026 Velior. Tutti i diritti riservati.</p></div></Card></section>
}

function ProfileView({ userEmail, userId, createdAt, lastSignInAt, profile, setProfile, saving, onSave, onChangePassword, onDeleteAccount, avatarUrl, onAvatarChange }: { userEmail: string; userId: string; createdAt?: string; lastSignInAt?: string; profile: UserProfile; setProfile: (value: UserProfile) => void; saving: boolean; onSave: () => void; onChangePassword: (currentPassword: string, newPassword: string) => Promise<boolean>; onDeleteAccount: () => Promise<boolean>; avatarUrl: string; onAvatarChange: (value: string) => void }) {
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [copied, setCopied] = useState(false)
  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Il tuo profilo'
  const initials = ([profile.first_name?.[0], profile.last_name?.[0]].filter(Boolean).join('') || userEmail.slice(0, 2) || 'FO').toUpperCase()

  async function submitPassword() {
    if (!currentPassword) return window.alert('Inserisci la password attuale.')
    if (newPassword !== confirmPassword) return window.alert('Le password non coincidono.')
    const updated = await onChangePassword(currentPassword, newPassword)
    if (updated) {
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setPasswordModalOpen(false)
    }
  }

  function handleAvatar(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) return window.alert('Seleziona un file immagine.')
    if (file.size > 2_000_000) return window.alert('L’immagine deve pesare meno di 2 MB.')
    const reader = new FileReader()
    reader.onload = () => onAvatarChange(String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  async function copyUserId() {
    await navigator.clipboard.writeText(userId)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return <div>
    <div className="mb-7">
      <p className="section-kicker">Account</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">Profilo e sicurezza</h1>
      <p className="mt-2 text-sm text-slate-500">Gestisci dati personali, immagine e credenziali di accesso.</p>
    </div>

    <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <Card className="rounded-[30px] p-5 sm:p-7">
        <div className="flex flex-col gap-5 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center">
          <label className="group relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[24px] bg-gradient-to-br from-blue-300 to-cyan-400 shadow-lg shadow-blue-500/10">
            {avatarUrl ? <img src={avatarUrl} alt="Foto profilo" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-2xl font-bold text-slate-950">{initials}</span>}
            <span className="absolute inset-0 grid place-items-center bg-black/55 text-white opacity-0 transition group-hover:opacity-100"><Camera size={20} /></span>
            <input type="file" accept="image/*" className="hidden" onChange={e => handleAvatar(e.target.files?.[0])} />
          </label>
          <div className="min-w-0 flex-1"><h2 className="truncate text-xl font-semibold text-white">{fullName}</h2><p className="mt-1 truncate text-sm text-slate-500">{userEmail}</p><p className="mt-2 text-xs text-slate-600">Clicca sull’avatar per scegliere una foto.</p></div>
          {avatarUrl && <button type="button" onClick={() => onAvatarChange('')} className="text-xs font-medium text-rose-300 hover:text-rose-200">Rimuovi foto</button>}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-slate-500">Nome<input className="field mt-2" value={profile.first_name} onChange={e => setProfile({ ...profile, first_name: e.target.value })} placeholder="Nome" /></label>
          <label className="text-xs text-slate-500">Cognome<input className="field mt-2" value={profile.last_name} onChange={e => setProfile({ ...profile, last_name: e.target.value })} placeholder="Cognome" /></label>
          <label className="text-xs text-slate-500">Anno di nascita<input className="field mt-2" type="number" min="1900" max={new Date().getFullYear()} value={profile.birth_year} onChange={e => setProfile({ ...profile, birth_year: e.target.value })} placeholder="2000" /></label>
          <label className="text-xs text-slate-500">Email<input className="field mt-2 opacity-70" value={userEmail} disabled /></label><label className="text-xs text-slate-500">Telefono facoltativo<input className="field mt-2" type="tel" autoComplete="tel" value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="+39 333 123 4567" /></label>
        </div>
        <div className="mt-6 flex justify-end"><button className="primary-button" disabled={saving} onClick={onSave}>{saving ? 'Salvataggio…' : 'Salva profilo'}</button></div>
      </Card>

      <div className="space-y-5">
        <Card className="rounded-[30px] p-5 sm:p-6">
          <div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><LockKeyhole size={20} /></div><div className="flex-1"><p className="section-kicker">Sicurezza</p><h2 className="mt-1 text-xl font-semibold text-white">Password</h2><p className="mt-2 text-xs leading-5 text-slate-500">Per cambiarla dovrai confermare prima quella attuale.</p></div></div>
          <button type="button" onClick={() => setPasswordModalOpen(true)} className="secondary-button mt-5 w-full">Cambia password</button>
        </Card>
        <Card className="rounded-[30px] p-5 sm:p-6">
          <p className="section-kicker">Informazioni account</p>
          <div className="mt-4 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4"><span className="text-slate-500">Email verificata</span><span className="inline-flex items-center gap-1.5 text-emerald-300"><CheckCircle2 size={14} />Verificata</span></div>
            <div className="flex items-center justify-between gap-4"><span className="text-slate-500">Iscritto dal</span><span className="text-slate-300">{createdAt ? new Date(createdAt).toLocaleDateString('it-IT') : '—'}</span></div>
            <div className="flex items-center justify-between gap-4"><span className="text-slate-500">Ultimo accesso</span><span className="text-right text-slate-300">{lastSignInAt ? new Date(lastSignInAt).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</span></div>
            <div className="border-t border-white/[0.06] pt-4"><p className="text-xs text-slate-600">ID utente</p><button type="button" onClick={() => void copyUserId()} className="mt-2 flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-left text-xs text-slate-500 hover:text-slate-300"><span className="truncate font-mono">{userId}</span>{copied ? <Check size={15} className="shrink-0 text-emerald-300" /> : <Copy size={15} className="shrink-0" />}</button></div>
          </div>
        </Card>
        <Card className="rounded-[30px] border-rose-400/20 p-5 sm:p-6">
          <div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-400/10 text-rose-300"><AlertTriangle size={20} /></div><div><p className="section-kicker text-rose-300/70">Zona pericolosa</p><h2 className="mt-1 text-xl font-semibold text-white">Elimina account</h2><p className="mt-2 text-xs leading-5 text-slate-500">Elimina definitivamente account, conti, movimenti, categorie e dati associati. L’operazione non può essere annullata.</p></div></div>
          <button type="button" disabled={saving} onClick={() => void onDeleteAccount()} className="mt-5 w-full rounded-xl border border-red-700 bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-red-300 disabled:bg-red-200 disabled:text-red-800 disabled:opacity-100">Elimina definitivamente l’account</button>
        </Card>
      </div>
    </div>

    {passwordModalOpen && <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) setPasswordModalOpen(false) }}>
      <div className="w-full max-w-md rounded-[28px] border border-white/[0.09] bg-[#0d1322] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><div><p className="section-kicker">Sicurezza</p><h2 className="mt-2 text-2xl font-semibold text-white">Cambia password</h2><p className="mt-2 text-sm leading-6 text-slate-500">Inserisci la password attuale e scegli una nuova password di almeno 8 caratteri.</p></div><button type="button" onClick={() => setPasswordModalOpen(false)} className="icon-button"><X size={17} /></button></div>
        <div className="mt-6 space-y-3"><input className="field" type="password" autoComplete="current-password" placeholder="Password attuale" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /><input className="field" type="password" autoComplete="new-password" placeholder="Nuova password" value={newPassword} onChange={e => setNewPassword(e.target.value)} /><input className="field" type="password" autoComplete="new-password" placeholder="Conferma nuova password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></div>
        <div className="mt-6 flex gap-3"><button type="button" onClick={() => setPasswordModalOpen(false)} className="secondary-button flex-1">Annulla</button><button type="button" onClick={() => void submitPassword()} disabled={saving || !currentPassword || !newPassword || !confirmPassword} className="primary-button flex-1">Aggiorna</button></div>
      </div>
    </div>}
  </div>
}

function WidgetFrame({ children, onRemove, size = 'full', widgetId, draggedWidget, setDraggedWidget, onReorder }: { children: React.ReactNode; onRemove: () => void; size?: DashboardWidgetSize; widgetId: DashboardWidgetId; draggedWidget: DashboardWidgetId | null; setDraggedWidget: (id: DashboardWidgetId | null) => void; onReorder: (sourceId: DashboardWidgetId, targetId: DashboardWidgetId) => void }) {
  const isDragging = draggedWidget === widgetId
  return <div
    className={`group/widget relative min-w-0 transition-all duration-200 ${size === 'full' ? 'xl:col-span-2' : 'xl:col-span-1'} ${isDragging ? 'scale-[0.985] opacity-45' : ''} ${draggedWidget && !isDragging ? 'hover:ring-2 hover:ring-blue-400/25 hover:ring-offset-2 hover:ring-offset-[#070c16]' : ''}`}
    onDragOver={event => event.preventDefault()}
    onDrop={event => { event.preventDefault(); if (draggedWidget) onReorder(draggedWidget, widgetId); setDraggedWidget(null) }}
  >
    <button draggable onDragStart={event => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', widgetId); setDraggedWidget(widgetId) }} onDragEnd={() => setDraggedWidget(null)} className="absolute right-12 top-3 z-20 grid h-8 w-8 cursor-grab place-items-center rounded-xl border border-white/[0.07] bg-[#0b1220]/85 text-slate-500 opacity-100 shadow-lg backdrop-blur transition active:cursor-grabbing sm:opacity-0 hover:border-blue-300/20 hover:bg-blue-400/10 hover:text-blue-200 group-hover/widget:opacity-100 focus:opacity-100" title="Trascina per riordinare" aria-label="Trascina per riordinare"><GripVertical size={15} /></button>
    <button onClick={onRemove} className="absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-xl border border-white/[0.07] bg-[#0b1220]/85 text-slate-500 opacity-100 shadow-lg backdrop-blur transition sm:opacity-0 hover:border-rose-300/20 hover:bg-rose-400/10 hover:text-rose-300 group-hover/widget:opacity-100 focus:opacity-100" title="Rimuovi widget dalla Home" aria-label="Rimuovi widget dalla Home"><X size={15} /></button>
    {children}
  </div>
}

function StoryCard({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <div className="rounded-2xl border border-white/[0.055] bg-black/10 p-4"><div className="flex items-center gap-2 text-blue-300">{icon}<span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">{label}</span></div><p className="mt-3 truncate text-base font-semibold text-slate-100">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>
}

function Insight({ positive, text }: { positive: boolean; text: string }) {
  return <div className="flex gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.022] p-3.5"><div className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${positive ? 'bg-emerald-300' : 'bg-amber-300'}`} /><p className="text-sm leading-6 text-slate-400">{text}</p></div>
}


function CalendarView({ month, setMonth, selectedDate, setSelectedDate, transactions, recurringTransactions, accountMap, categoryMap, onShowAll, onAddMovement, onDeleteItem }: { month: Date; setMonth: (date: Date) => void; selectedDate: string; setSelectedDate: (date: string) => void; transactions: Transaction[]; recurringTransactions: RecurringTransaction[]; accountMap: Record<string, Account>; categoryMap: Record<string, Category>; onShowAll: () => void; onAddMovement: (date: string) => void; onDeleteItem: (item: Transaction) => void }) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const leading = (firstDay.getDay() + 6) % 7
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
  const projected = projectRecurringForMonth(recurringTransactions, monthKey)
  const monthTransactions = [...transactions.filter(t => t.transaction_date.startsWith(monthKey)), ...projected]
  const income = monthTransactions.filter(t => t.kind === 'income').reduce((sum, t) => sum + Number(t.amount), 0)
  const expense = monthTransactions.filter(t => t.kind === 'expense').reduce((sum, t) => sum + Number(t.amount), 0)
  const byDate = new Map<string, Transaction[]>()
  for (const transaction of monthTransactions) {
    const items = byDate.get(transaction.transaction_date) || []
    items.push(transaction)
    byDate.set(transaction.transaction_date, items)
  }
  const cells: Array<{ key: string; day?: number; date?: string }> = []
  for (let i = 0; i < leading; i++) cells.push({ key: `empty-${i}` })
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${monthKey}-${String(day).padStart(2, '0')}`
    cells.push({ key: date, day, date })
  }
  while (cells.length % 7) cells.push({ key: `tail-${cells.length}` })
  const selectedTransactions = byDate.get(selectedDate) || []
  const selectedIncome = selectedTransactions.filter(t => t.kind === 'income').reduce((sum, t) => sum + Number(t.amount), 0)
  const selectedExpense = selectedTransactions.filter(t => t.kind === 'expense').reduce((sum, t) => sum + Number(t.amount), 0)
  const changeMonth = (delta: number) => {
    const next = new Date(year, monthIndex + delta, 1)
    setMonth(next)
    setSelectedDate(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`)
  }
  const isToday = (date?: string) => date === today()
  return <>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="section-kicker">Analisi temporale</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Calendario finanziario</h1><p className="mt-2 text-sm text-slate-500">Guarda entrate e uscite nel giorno in cui sono avvenute.</p></div>
      <button onClick={onShowAll} className="secondary-button !w-auto self-start sm:self-auto">Tutti i movimenti</button>
    </div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <QuickStat label="Entrate del mese" value={shortEuro.format(income)} note={month.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })} icon={<ArrowDownLeft size={18} />} tone="positive" />
      <QuickStat label="Uscite del mese" value={shortEuro.format(expense)} note={`${monthTransactions.length} movimenti`} icon={<ArrowUpRight size={18} />} tone="negative" />
      <QuickStat label="Saldo del mese" value={shortEuro.format(income - expense)} note={income - expense >= 0 ? 'Mese in positivo' : 'Mese in negativo'} icon={<CalendarDays size={18} />} tone={income - expense >= 0 ? 'accent' : 'negative'} />
    </div>
    <div className="grid gap-5 xl:grid-cols-[1fr_390px]">
      <Card className="rounded-[30px] p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <button onClick={() => changeMonth(-1)} className="icon-button" aria-label="Mese precedente"><ChevronLeft size={19} /></button>
          <div className="text-center"><p className="text-xl font-semibold capitalize text-white">{month.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</p><p className="mt-1 text-xs text-slate-600">Seleziona un giorno per vedere il dettaglio</p></div>
          <button onClick={() => changeMonth(1)} className="icon-button" aria-label="Mese successivo"><ChevronRight size={19} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">{['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(day => <div key={day} className="py-2">{day}</div>)}</div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map(cell => {
            if (!cell.date) return <div key={cell.key} className="min-h-24 rounded-2xl bg-white/[0.01] sm:min-h-28" />
            const dayTransactions = byDate.get(cell.date) || []
            const dayIncome = dayTransactions.filter(t => t.kind === 'income').reduce((sum, t) => sum + Number(t.amount), 0)
            const dayExpense = dayTransactions.filter(t => t.kind === 'expense').reduce((sum, t) => sum + Number(t.amount), 0)
            const selected = selectedDate === cell.date
            return <button key={cell.key} onClick={() => setSelectedDate(cell.date!)} className={`min-h-24 overflow-hidden rounded-2xl border p-2 text-left transition sm:min-h-28 ${selected ? 'border-blue-300/35 bg-blue-400/[0.09]' : 'border-white/[0.055] bg-white/[0.018] hover:border-blue-300/18 hover:bg-white/[0.035]'}`}>
              <div className="flex items-center justify-between"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-medium ${isToday(cell.date) ? 'bg-blue-400 text-slate-950' : 'text-slate-400'}`}>{cell.day}</span>{dayTransactions.length > 0 && <span className="text-[9px] text-slate-600">{dayTransactions.filter(t => t.id.startsWith('forecast-')).length ? `${dayTransactions.length} · ⏳` : dayTransactions.length}</span>}</div>
              <div className="mt-2 space-y-1">{dayIncome > 0 && <p className="truncate text-[10px] font-semibold text-emerald-300 sm:text-xs">+{shortEuro.format(dayIncome)}</p>}{dayExpense > 0 && <p className="truncate text-[10px] font-semibold text-rose-300 sm:text-xs">−{shortEuro.format(dayExpense)}</p>}</div>
              <div className="mt-2 hidden gap-1 sm:flex">{dayTransactions.slice(0, 3).map(t => <span key={t.id} title={categoryMap[t.category_id || '']?.name || 'Senza categoria'} className={`grid h-6 w-6 place-items-center rounded-lg text-[11px] ${t.id.startsWith('forecast-') ? 'border border-dashed border-blue-300/25 bg-blue-400/10' : 'bg-white/[0.04]'}`}>{categoryMap[t.category_id || '']?.icon || (t.kind === 'income' ? '↓' : '↑')}</span>)}</div>
            </button>
          })}
        </div>
      </Card>
      <Card className="h-fit rounded-[30px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><p className="section-kicker">Giorno selezionato</p><h2 className="mt-1 text-xl font-semibold capitalize text-white">{new Date(`${selectedDate}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div><button type="button" onClick={() => onAddMovement(selectedDate)} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-blue-300/20 bg-blue-400/10 px-3 py-2 text-xs font-semibold text-blue-200 transition hover:bg-blue-400/20 focus:outline-none focus:ring-2 focus:ring-blue-400/40" aria-label={`Aggiungi un movimento per il ${selectedDate}`}><Plus size={15} />Aggiungi</button></div>
        <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-2xl bg-emerald-400/[0.06] p-3"><p className="text-[10px] uppercase tracking-[0.12em] text-slate-600">Entrate</p><p className="mt-1 font-semibold text-emerald-300">+{shortEuro.format(selectedIncome)}</p></div><div className="rounded-2xl bg-rose-400/[0.06] p-3"><p className="text-[10px] uppercase tracking-[0.12em] text-slate-600">Uscite</p><p className="mt-1 font-semibold text-rose-300">−{shortEuro.format(selectedExpense)}</p></div></div>
        <div className="mt-4 divide-y divide-white/[0.045]">
          {selectedTransactions.map(t => { const category = t.category_id ? categoryMap[t.category_id] : undefined; const isForecast = Boolean(t.recurring_transaction_id) || t.id.startsWith('forecast-'); return <div key={t.id} className="flex items-center gap-3 py-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/[0.035]">{category?.icon || (t.kind === 'income' ? '↓' : '↑')}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{t.description?.replace(' · previsto', '') || category?.name || 'Movimento'}</p><p className="mt-1 truncate text-xs text-slate-600">{category?.name || 'Senza categoria'} · {accountMap[t.account_id]?.name || 'Conto'} · {isForecast ? '⏳ Previsto' : '✓ Registrato'}</p></div><p className={`shrink-0 text-sm font-semibold ${t.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{t.kind === 'income' ? '+' : '−'}{euro.format(Number(t.amount))}</p><button type="button" onClick={() => onDeleteItem(t)} className="icon-button shrink-0 text-rose-400 hover:text-rose-300" title={isForecast ? 'Elimina ricorrenza futura' : 'Elimina movimento'} aria-label={isForecast ? 'Elimina ricorrenza futura' : 'Elimina movimento'}><Trash2 size={15} /></button></div> })}
          {!selectedTransactions.length && <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onAddMovement(selectedDate) }} className="mt-1 block w-full cursor-pointer rounded-[24px] text-left transition hover:bg-white/[0.035] focus:outline-none focus:ring-2 focus:ring-blue-400/40" aria-label={`Aggiungi un movimento per il ${selectedDate}`}><EmptyState title="Nessun movimento" description="Premi il + oppure il pulsante Aggiungi per registrare un movimento in questa data." /></button>}
        </div>
      </Card>
    </div>
  </>
}


function parseCsvDate(value: string) {
  const clean = value.trim().replace(/^"|"$/g, '')
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean
  const match = clean.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/)
  if (!match) return ''
  const year = match[3].length === 2 ? `20${match[3]}` : match[3]
  return `${year}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

function parseCsvAmount(value: string) {
  let clean = value.trim().replace(/[€$£\s]/g, '').replace(/^"|"$/g, '')
  if (clean.includes(',') && clean.includes('.')) clean = clean.lastIndexOf(',') > clean.lastIndexOf('.') ? clean.replace(/\./g, '').replace(',', '.') : clean.replace(/,/g, '')
  else if (clean.includes(',')) clean = clean.replace(',', '.')
  return Number(clean)
}

function splitCsvLine(line: string, delimiter: string) {
  const cells: string[] = []; let current = ''; let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (char === '"') { if (quoted && line[i + 1] === '"') { current += '"'; i += 1 } else quoted = !quoted }
    else if (char === delimiter && !quoted) { cells.push(current.trim()); current = '' }
    else current += char
  }
  cells.push(current.trim())
  return cells
}

function normalizeCategoryText(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

function suggestCategory(description: string, kind: TransactionKind, categories: Category[]) {
  const text = normalizeCategoryText(description)
  const rules: { keywords: string[]; categoryNames: string[]; kind?: TransactionKind }[] = [
    { keywords: ['stipendio', 'salary', 'paga mensile', 'emolumenti'], categoryNames: ['Stipendio', 'Entrate', 'Reddito'], kind: 'income' },
    { keywords: ['rimborso', 'refund', 'storno', 'cashback'], categoryNames: ['Rimborsi', 'Rimborso', 'Entrate'], kind: 'income' },
    { keywords: ['bonifico ricevuto', 'accredito bonifico', 'versamento'], categoryNames: ['Bonifici', 'Entrate', 'Altro'], kind: 'income' },
    { keywords: ['supermercato', 'alimentari', 'conad', 'coop', 'carrefour', 'lidl', 'esselunga', 'eurospin', 'pam ', 'todis', 'md spa'], categoryNames: ['Spesa', 'Alimentari', 'Cibo'], kind: 'expense' },
    { keywords: ['ristorante', 'trattoria', 'pizzeria', 'bar ', 'caffe', 'coffee', 'deliveroo', 'glovo', 'just eat', 'mcdonald', 'burger king', 'kfc', 'sushi'], categoryNames: ['Ristoranti', 'Ristorazione', 'Cibo'], kind: 'expense' },
    { keywords: ['benzina', 'carburante', 'eni ', 'q8', 'tamoil', 'ip ', 'esso', 'trenitalia', 'italo', 'atac', 'uber', 'taxi', 'parcheggio', 'telepass', 'autostrade'], categoryNames: ['Trasporti', 'Auto', 'Mobilità'], kind: 'expense' },
    { keywords: ['affitto', 'condominio', 'enel', 'energia', 'luce', 'gas', 'acea', 'internet', 'tim ', 'vodafone', 'fastweb', 'iliad', 'telefono'], categoryNames: ['Casa', 'Bollette', 'Utenze'], kind: 'expense' },
    { keywords: ['palestra', 'gym', 'fitness', 'sport', 'decathlon'], categoryNames: ['Sport', 'Fitness', 'Salute'], kind: 'expense' },
    { keywords: ['amazon', 'zalando', 'negozio', 'store', 'ikea', 'zara', 'h&m', 'mediaworld', 'unieuro', 'apple com'], categoryNames: ['Shopping', 'Acquisti'], kind: 'expense' },
    { keywords: ['farmacia', 'medico', 'dentista', 'clinica', 'ospedale', 'salute', 'sanitaria'], categoryNames: ['Salute', 'Medico'], kind: 'expense' },
    { keywords: ['hotel', 'booking', 'airbnb', 'ryanair', 'easyjet', 'wizz', 'volo', 'aeroporto'], categoryNames: ['Viaggi', 'Vacanze'], kind: 'expense' },
    { keywords: ['netflix', 'spotify', 'disney', 'prime video', 'youtube premium', 'abbonamento'], categoryNames: ['Abbonamenti', 'Intrattenimento'], kind: 'expense' },
    { keywords: ['commissione', 'canone', 'imposta di bollo', 'interessi passivi'], categoryNames: ['Commissioni', 'Banca', 'Altro'], kind: 'expense' },
  ]
  const rule = rules.find(candidate => (!candidate.kind || candidate.kind === kind) && candidate.keywords.some(keyword => text.includes(normalizeCategoryText(keyword))))
  if (!rule) return ''
  const available = categories.filter(category => category.kind === kind)
  for (const name of rule.categoryNames) {
    const normalizedName = normalizeCategoryText(name)
    const exact = available.find(category => normalizeCategoryText(category.name) === normalizedName)
    if (exact) return exact.id
  }
  for (const name of rule.categoryNames) {
    const normalizedName = normalizeCategoryText(name)
    const partial = available.find(category => normalizeCategoryText(category.name).includes(normalizedName) || normalizedName.includes(normalizeCategoryText(category.name)))
    if (partial) return partial.id
  }
  return ''
}

function detectPdfBank(text: string) {
  const value = text.toLowerCase()
  const banks: [string, string[]][] = [
    ['UniCredit', ['unicredit']], ['Intesa Sanpaolo', ['intesa sanpaolo']], ['Fineco', ['fineco']],
    ['Revolut', ['revolut']], ['BBVA', ['bbva']], ['ING', ['ing bank', 'conto arancio']],
    ['Crédit Agricole', ['crédit agricole', 'credit agricole']], ['BPER', ['bper']],
    ['Banco BPM', ['banco bpm']], ['Poste Italiane', ['poste italiane', 'bancoposta']],
  ]
  return banks.find(([, aliases]) => aliases.some(alias => value.includes(alias)))?.[0] || 'PDF bancario'
}

function parsePdfDate(value: string) {
  const match = value.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
  if (!match) return ''
  const year = match[3].length === 2 ? `20${match[3]}` : match[3]
  const date = `${year}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  const parsed = new Date(`${date}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? '' : date
}

function parsePdfAmountToken(value: string) {
  const negative = /(^|\s)[−–-]/.test(value) || /^\(.*\)$/.test(value)
  const positive = /(^|\s)\+/.test(value)
  const number = parseCsvAmount(value.replace(/[()]/g, ''))
  if (!Number.isFinite(number)) return null
  return { raw: value, value: Math.abs(number), signed: negative ? -Math.abs(number) : positive ? Math.abs(number) : number }
}

function inferPdfKind(line: string, signed: number): TransactionKind {
  if (signed < 0) return 'expense'
  if (signed > 0 && /[+]/.test(line)) return 'income'
  const text = line.toLowerCase()
  const incomeWords = ['accredito', 'stipendio', 'rimborso', 'bonifico ricevuto', 'entrata', 'versamento', 'cashback', 'interessi']
  const expenseWords = ['addebito', 'pagamento', 'prelievo', 'commissione', 'bonifico disposto', 'uscita', 'acquisto', 'pos ']
  if (incomeWords.some(word => text.includes(word))) return 'income'
  if (expenseWords.some(word => text.includes(word))) return 'expense'
  return signed >= 0 ? 'income' : 'expense'
}

function cleanPdfDescription(line: string) {
  return line
    .replace(/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/g, ' ')
    .replace(/[+−–-]?\s*€?\s*\d{1,3}(?:[.\s]\d{3})*(?:,\d{2})\s*€?/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[|;,:\s-]+|[|;,:\s-]+$/g, '')
    .trim()
}

type PdfExtractedLine = {
  page: number
  y: number
  text: string
  parts: { x: number; text: string }[]
}

async function extractPdfLines(file: File): Promise<PdfExtractedLine[]> {
  const buffer = await file.arrayBuffer()
  const pdf = await getDocument({ data: buffer }).promise
  const lines: PdfExtractedLine[] = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const items = content.items
      .filter((item): item is any => 'str' in item && Boolean(item.str?.trim()))
      .map((item: any) => ({ text: String(item.str).trim(), x: Number(item.transform?.[4] || 0), y: Number(item.transform?.[5] || 0) }))
      .sort((a, b) => Math.abs(b.y - a.y) > 2.2 ? b.y - a.y : a.x - b.x)
    const rows: { y: number; parts: { x: number; text: string }[] }[] = []
    for (const item of items) {
      const row = rows.find(candidate => Math.abs(candidate.y - item.y) <= 2.2)
      if (row) row.parts.push({ x: item.x, text: item.text })
      else rows.push({ y: item.y, parts: [{ x: item.x, text: item.text }] })
    }
    rows.sort((a, b) => b.y - a.y).forEach(row => {
      const parts = row.parts.sort((a, b) => a.x - b.x)
      const text = parts.map(part => part.text).join(' ').replace(/\s+/g, ' ').trim()
      if (text) lines.push({ page: pageNumber, y: row.y, text, parts })
    })
  }
  return lines
}

function parsePdfRows(lines: string[], categories: Category[]) {
  const amountRegex = /(?:[+−–-]\s*)?(?:€\s*)?\d{1,3}(?:[.\s]\d{3})*(?:,\d{2})(?:\s*€)?/g
  const parsed: ImportRow[] = []
  lines.forEach((line, index) => {
    const date = parsePdfDate(line)
    if (!date) return
    const tokens = [...line.matchAll(amountRegex)].map(match => parsePdfAmountToken(match[0])).filter(Boolean) as { raw: string; value: number; signed: number }[]
    if (!tokens.length) return
    const amountToken = tokens.length >= 2 ? tokens[tokens.length - 2] : tokens[tokens.length - 1]
    if (!amountToken || !Number.isFinite(amountToken.value) || amountToken.value === 0) return
    const kind = inferPdfKind(line, amountToken.signed)
    const description = cleanPdfDescription(line) || 'Movimento importato da PDF'
    parsed.push({
      id: `pdf-${index}-${date}-${amountToken.value}`,
      date,
      description,
      amount: amountToken.value,
      kind,
      category_id: suggestCategory(description, kind, categories),
      selected: true,
    })
  })
  return parsed
}

function pdfColumnText(line: PdfExtractedLine, minX: number, maxX: number) {
  return line.parts.filter(part => part.x >= minX && part.x < maxX).map(part => part.text).join(' ').replace(/\s+/g, ' ').trim()
}

function pdfColumnAmount(line: PdfExtractedLine, minX: number, maxX: number) {
  const text = pdfColumnText(line, minX, maxX)
  const matches = text.match(/\d{1,3}(?:[.\s]\d{3})*,\d{2}/g)
  if (!matches?.length) return null
  const value = parseCsvAmount(matches[matches.length - 1])
  return Number.isFinite(value) ? Math.abs(value) : null
}

function cleanUniCreditDescription(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(/^(?:Data|Valuta|Descrizione|Uscite|Entrate)\s+/i, '')
    .replace(/\s+(?:UniCredit SpA|LCC0EC).*$/i, '')
    .trim()
}

function parseUniCreditPdfRows(lines: PdfExtractedLine[], categories: Category[]) {
  const datePattern = /^\d{2}\.\d{2}\.\d{2}$/
  const candidates = lines
    .map((line, index) => ({ line, index, dateText: line.parts.find(part => part.x < 85 && datePattern.test(part.text))?.text || '' }))
    .filter(candidate => candidate.dateText)
  const parsed: ImportRow[] = []

  candidates.forEach((candidate, transactionIndex) => {
    const { line, index, dateText } = candidate
    const next = candidates[transactionIndex + 1]
    const nextIndex = next?.index ?? lines.length
    const previous = lines[index - 1]
    const descriptionLines: string[] = []

    // Nei PDF UniCredit la prima riga della causale è spesso 4 px sopra la riga con data e importo.
    if (previous && previous.page === line.page && Math.abs(previous.y - line.y) <= 6.5) {
      const previousDescription = pdfColumnText(previous, 120, 455)
      if (previousDescription && !/^(Data|Valuta|Descrizione|Uscite|Entrate)$/i.test(previousDescription)) descriptionLines.push(previousDescription)
    }

    const sameRowDescription = pdfColumnText(line, 120, 455)
    if (sameRowDescription) descriptionLines.push(sameRowDescription)

    const continuationEnd = next ? Math.max(index + 1, nextIndex - 1) : nextIndex
    for (let cursor = index + 1; cursor < continuationEnd; cursor += 1) {
      const continuation = lines[cursor]
      if (continuation.page !== line.page) break
      const text = pdfColumnText(continuation, 120, 455)
      if (!text) continue
      if (/^(Data|Valuta|Descrizione|Uscite|Entrate)$/i.test(text)) continue
      descriptionLines.push(text)
    }

    const description = cleanUniCreditDescription(descriptionLines.join(' '))
    if (!description) return
    if (/SALDO (?:INIZIALE|FINALE)|COMPETENZE \(INTERESSI\/ONERI\)|ELEMENTI PER IL CONTEGGIO|TOTALE SPESE/i.test(description)) return

    const expenseAmount = pdfColumnAmount(line, 455, 515)
    const incomeAmount = pdfColumnAmount(line, 515, 590)
    const amount = incomeAmount ?? expenseAmount
    if (!amount || amount <= 0) return
    const kind: TransactionKind = incomeAmount != null ? 'income' : 'expense'
    const date = parsePdfDate(dateText)
    if (!date) return

    parsed.push({
      id: `unicredit-${line.page}-${transactionIndex}-${date}-${amount}`,
      date,
      description,
      amount,
      kind,
      category_id: suggestCategory(description, kind, categories),
      selected: true,
    })
  })

  return parsed
}


function parseRevolutDate(value: string) {
  const months: Record<string, string> = {
    gen: '01', feb: '02', mar: '03', apr: '04', mag: '05', giu: '06',
    lug: '07', ago: '08', set: '09', ott: '10', nov: '11', dic: '12',
  }
  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim()
  const match = normalized.match(/\b(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)\s+(\d{4})\b/)
  if (!match) return ''
  const month = months[match[2]]
  if (!month) return ''
  const date = `${match[3]}-${month}-${match[1].padStart(2, '0')}`
  return Number.isNaN(new Date(`${date}T12:00:00`).getTime()) ? '' : date
}

function parseRevolutAmount(value: string) {
  const match = value.match(/-?\d{1,3}(?:[.\s]\d{3})*(?:,\d{2})/)
  if (!match) return null
  const parsed = Number(match[0].replace(/[.\s]/g, '').replace(',', '.'))
  return Number.isFinite(parsed) ? Math.abs(parsed) : null
}

function cleanRevolutDescription(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(/^(?:Data|Descrizione|Denaro in uscita|Denaro in entrata|Saldo)\s*/i, '')
    .trim()
}

function parseRevolutPdfRows(lines: PdfExtractedLine[], categories: Category[]) {
  const parsed: ImportRow[] = []

  lines.forEach((line, index) => {
    const dateText = pdfColumnText(line, 35, 105)
    const date = parseRevolutDate(dateText)
    if (!date) return

    const description = cleanRevolutDescription(pdfColumnText(line, 105, 330))
    if (!description) return

    const expenseAmount = parseRevolutAmount(pdfColumnText(line, 330, 410))
    let incomeAmount = parseRevolutAmount(pdfColumnText(line, 410, 505))

    // Revolut mostra alcune conversioni come importo netto sulla riga principale e,
    // subito sotto, costo e importo lordo. Separiamo la commissione per far tornare
    // i totali dell'estratto conto senza includere saldo o controvalore estero.
    let conversionFee: number | null = null
    if (/^conversione\b/i.test(description) && incomeAmount != null) {
      const detailLines = lines.slice(index + 1, index + 4).filter(detail => detail.page === line.page)
      const costLine = detailLines.find(detail => /^Costo:/i.test(pdfColumnText(detail, 105, 330)))
      if (costLine) {
        conversionFee = parseRevolutAmount(pdfColumnText(costLine, 105, 330))
        const grossIncome = parseRevolutAmount(pdfColumnText(costLine, 410, 505))
        if (grossIncome != null && grossIncome > incomeAmount) incomeAmount = grossIncome
      }
    }

    const amount = incomeAmount ?? expenseAmount
    if (!amount || amount <= 0) return

    const kind: TransactionKind = incomeAmount != null ? 'income' : 'expense'

    parsed.push({
      id: `revolut-${line.page}-${index}-${date}-${amount}`,
      date,
      description,
      amount,
      kind,
      category_id: suggestCategory(description, kind, categories),
      selected: true,
    })

    if (conversionFee && conversionFee > 0) {
      const feeDescription = `Commissione ${description}`
      parsed.push({
        id: `revolut-fee-${line.page}-${index}-${date}-${conversionFee}`,
        date,
        description: feeDescription,
        amount: conversionFee,
        kind: 'expense',
        category_id: suggestCategory(feeDescription, 'expense', categories),
        selected: true,
      })
    }
  })

  return parsed
}

function normalizeOcrLines(text: string) {
  const raw = text.split(/\r?\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const result: string[] = []
  for (let index = 0; index < raw.length; index += 1) {
    let line = raw[index]
    const hasDate = /\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/.test(line)
    const hasAmount = /\d{1,3}(?:[.\s]\d{3})*,\d{2}/.test(line)
    if (hasDate && !hasAmount) {
      for (let offset = 1; offset <= 2 && index + offset < raw.length; offset += 1) {
        line += ` ${raw[index + offset]}`
        if (/\d{1,3}(?:[.\s]\d{3})*,\d{2}/.test(line)) { index += offset; break }
      }
    }
    result.push(line)
  }
  return result
}

async function extractOcrLines(file: File, onProgress: (progress: number, status: string) => void) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('ita+eng', undefined, {
    logger: message => {
      if (message.status === 'recognizing text') onProgress(Math.round((message.progress || 0) * 100), 'Riconoscimento del testo')
      else if (message.status) onProgress(0, message.status)
    },
  })
  try {
    const texts: string[] = []
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (isPdf) {
      const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
      const pages = Math.min(pdf.numPages, 15)
      for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
        onProgress(Math.round(((pageNumber - 1) / pages) * 100), `OCR pagina ${pageNumber} di ${pages}`)
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) throw new Error('Il browser non riesce a preparare la pagina per l’OCR.')
        await page.render({ canvasContext: context, viewport }).promise
        const result = await worker.recognize(canvas)
        texts.push(result.data.text)
        canvas.width = 1; canvas.height = 1
      }
    } else {
      onProgress(0, 'Preparazione immagine')
      const result = await worker.recognize(file)
      texts.push(result.data.text)
    }
    onProgress(100, 'Analisi completata')
    return normalizeOcrLines(texts.join('\n'))
  } finally {
    await worker.terminate()
  }
}


type CategoryMemory = Record<string, string>

function normalizeMerchant(description: string) {
  return description
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(?:pagamento|carta|pos|contactless|bonifico|addebito|accredito|operazione|sepa|visa|mastercard|del|presso|da|a)\b/g, ' ')
    .replace(/\b\d{2,}\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(token => token.length > 2)
    .slice(0, 4)
    .join(' ')
}

function transactionFingerprint(date: string, kind: TransactionKind, amount: number, description: string) {
  return `${date}|${kind}|${Math.round(Math.abs(amount) * 100)}|${normalizeMerchant(description)}`
}

function applyImportIntelligence(rows: ImportRow[], accountId: string, existing: Transaction[], memory: CategoryMemory, rules: CategorizationRule[] = []) {
  const fingerprints = new Set(existing
    .filter(transaction => transaction.account_id === accountId)
    .map(transaction => transactionFingerprint(transaction.transaction_date, transaction.kind, Number(transaction.amount), transaction.description || '')))
  return rows.map(row => {
    const merchant = normalizeMerchant(row.description)
    const databaseRule = findCategorizationRule(row.description, row.kind, rules)
    const rememberedCategory = databaseRule?.category_id || (merchant ? memory[`${row.kind}:${merchant}`] : undefined)
    const duplicate = fingerprints.has(transactionFingerprint(row.date, row.kind, row.amount, row.description))
    return {
      ...row,
      description: databaseRule?.display_name || row.description,
      category_id: rememberedCategory || row.category_id,
      learned: Boolean(rememberedCategory),
      duplicate,
      selected: duplicate ? false : row.selected,
    }
  })
}


function extractMerchantKey(description: string) {
  const known = merchantAliases.find(item => item.aliases.some(alias => normalizeCategoryText(description).includes(normalizeCategoryText(alias))))
  if (known) return known.name
  return normalizeMerchant(description).split(' ').slice(0, 3).join(' ')
}

function cleanMerchantDisplayName(description: string) {
  const known = merchantAliases.find(item => item.aliases.some(alias => normalizeCategoryText(description).includes(normalizeCategoryText(alias))))
  if (known) return known.name
  const key = extractMerchantKey(description)
  return key ? key.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') : description.trim()
}

const merchantAliases = [
  { name: 'Uber', aliases: ['uber bv','uber trip','uber eats'] }, { name: 'Amazon', aliases: ['amazon eu','amazon marketplace','amzn'] },
  { name: 'Apple', aliases: ['apple com bill','apple services'] }, { name: 'Netflix', aliases: ['netflix'] },
  { name: 'Spotify', aliases: ['spotify'] }, { name: 'Disney+', aliases: ['disney plus','disneyplus'] },
  { name: 'Esselunga', aliases: ['esselunga'] }, { name: 'Carrefour', aliases: ['carrefour'] }, { name: 'Conad', aliases: ['conad'] },
  { name: 'Lidl', aliases: ['lidl'] }, { name: 'Coop', aliases: ['coop'] }, { name: 'Nike', aliases: ['nike'] },
  { name: 'Rip Curl', aliases: ['rip curl'] }, { name: 'Booking.com', aliases: ['booking com'] }, { name: 'Airbnb', aliases: ['airbnb'] },
  { name: 'Ryanair', aliases: ['ryanair'] }, { name: 'Trenitalia', aliases: ['trenitalia'] }, { name: 'Telepass', aliases: ['telepass'] },
  { name: 'Eni', aliases: ['eni station','eni spa'] }, { name: 'Q8', aliases: ['q8'] }, { name: 'BP', aliases: ['bp service','bp connect'] },
  { name: 'Ampol', aliases: ['ampol'] }, { name: 'Translink', aliases: ['translink'] }, { name: 'McDonald’s', aliases: ['mcdonald'] },
]

function findCategorizationRule(description: string, kind: TransactionKind, rules: CategorizationRule[]) {
  const normalized = normalizeCategoryText(description)
  return [...rules].filter(rule => rule.is_active && rule.kind === kind).sort((a,b) => b.priority-a.priority).find(rule => normalized.includes(normalizeCategoryText(rule.match_text)))
}

function CategorizationRulesView({ rules, categories, userId, onChange, notify, embedded = false }: { rules: CategorizationRule[]; categories: Category[]; userId: string; onChange: (rules: CategorizationRule[]) => void; notify: (message: string) => void; embedded?: boolean }) {
  const [matchText, setMatchText] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [kind, setKind] = useState<TransactionKind>('expense')
  const available = categories.filter(category => category.kind === kind)
  const [categoryId, setCategoryId] = useState('')
  useEffect(() => { if (!available.some(category => category.id === categoryId)) setCategoryId(available[0]?.id || '') }, [kind, categories])
  async function createRule() {
    if (!matchText.trim() || !categoryId) return
    const { data, error } = await supabase.from('categorization_rules').insert({ user_id: userId, match_text: matchText.trim(), display_name: displayName.trim() || null, category_id: categoryId, kind, is_active: true, priority: 100 }).select('*').single()
    if (error) return window.alert(error.message)
    onChange([data as CategorizationRule, ...rules]); setMatchText(''); setDisplayName(''); notify('Regola automatica creata')
  }
  async function toggle(rule: CategorizationRule) { const { data, error } = await supabase.from('categorization_rules').update({ is_active: !rule.is_active }).eq('id', rule.id).select('*').single(); if (!error) onChange(rules.map(item => item.id === rule.id ? data as CategorizationRule : item)) }
  async function remove(rule: CategorizationRule) { if (!window.confirm(`Eliminare la regola “${rule.match_text}”?`)) return; const { error } = await supabase.from('categorization_rules').delete().eq('id', rule.id); if (!error) onChange(rules.filter(item => item.id !== rule.id)) }
  return <section className={embedded ? 'w-full' : 'mx-auto w-full max-w-5xl px-3 sm:px-6'}>{!embedded && <div className="mb-7"><p className="section-kicker">Automazioni</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">Regole automatiche</h1><p className="mt-2 text-sm text-slate-500">Le correzioni effettuate durante l’importazione vengono ricordate per i movimenti futuri.</p></div>}<Card className="p-6"><div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5"><input className="field" placeholder="Testo da riconoscere" value={matchText} onChange={e=>setMatchText(e.target.value)}/><input className="field" placeholder="Nome pulito (facoltativo)" value={displayName} onChange={e=>setDisplayName(e.target.value)}/><select className="field" value={kind} onChange={e=>setKind(e.target.value as TransactionKind)}><option value="expense">Uscita</option><option value="income">Entrata</option></select><select className="field" value={categoryId} onChange={e=>setCategoryId(e.target.value)}>{available.map(category=><option key={category.id} value={category.id}>{category.icon} {category.name}</option>)}</select><button className="primary-button" onClick={()=>void createRule()}><Plus size={16}/>Crea regola</button></div></Card><div className="mt-5 space-y-3">{rules.length ? rules.map(rule=>{const category=categories.find(item=>item.id===rule.category_id); return <Card key={rule.id} className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${rule.is_active?'':'opacity-55'}`}><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-xl">{category?.icon||'🏷️'}</div><div className="min-w-0 flex-1"><p className="font-semibold text-white">Contiene “{rule.match_text}”</p><p className="mt-1 text-xs text-slate-500">{rule.kind==='expense'?'Uscita':'Entrata'} → {category?.name||'Categoria rimossa'}{rule.display_name?` · mostra “${rule.display_name}”`:''}</p></div><button className="icon-button" title={rule.is_active?'Disattiva':'Attiva'} onClick={()=>void toggle(rule)}><Power size={16}/></button><button className="icon-button text-rose-300" title="Elimina" onClick={()=>void remove(rule)}><Trash2 size={16}/></button></Card>}) : <EmptyState title="Nessuna regola personale" description="Velior creerà regole quando assegni una categoria a un movimento importato, oppure puoi crearne una manualmente qui." />}</div></section>
}

function ImportView({ accounts, categories, transactions, userId, rules, saving, onImport }: { accounts: Account[]; categories: Category[]; transactions: Transaction[]; userId: string; rules: CategorizationRule[]; saving: boolean; onImport: (rows: ImportRow[], accountId: string) => Promise<void> }) {
  const [rows, setRows] = useState<ImportRow[]>([])
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [fileName, setFileName] = useState('')
  const [fileType, setFileType] = useState<'csv' | 'pdf' | 'ocr' | ''>('')
  const [detectedBank, setDetectedBank] = useState('')
  const [parseError, setParseError] = useState('')
  const [parsing, setParsing] = useState(false)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [ocrStatus, setOcrStatus] = useState('')
  const memoryKey = `finance-os-category-memory-${userId}`
  const [categoryMemory, setCategoryMemory] = useState<CategoryMemory>(() => {
    try { return JSON.parse(localStorage.getItem(memoryKey) || '{}') as CategoryMemory } catch { return {} }
  })

  function rememberCategory(row: ImportRow, categoryId: string) {
    const merchant = normalizeMerchant(row.description)
    if (!merchant) return
    const key = `${row.kind}:${merchant}`
    const next = { ...categoryMemory }
    if (categoryId) next[key] = categoryId
    else delete next[key]
    setCategoryMemory(next)
    localStorage.setItem(memoryKey, JSON.stringify(next))
  }

  function updateCategory(row: ImportRow, categoryId: string) {
    rememberCategory(row, categoryId)
    setRows(current => current.map(item => item.id === row.id ? { ...item, category_id: categoryId, learned: Boolean(categoryId) } : item))
  }

  function updateDescription(row: ImportRow, description: string) {
    setRows(current => current.map(item => {
      if (item.id !== row.id) return item
      const merchant = normalizeMerchant(description)
      const databaseRule = findCategorizationRule(description, item.kind, rules)
      const rememberedCategory = databaseRule?.category_id || (merchant ? categoryMemory[`${item.kind}:${merchant}`] : undefined)
      const suggestedCategory = rememberedCategory || suggestCategory(description, item.kind, categories)
      return { ...item, description, category_id: suggestedCategory, learned: Boolean(rememberedCategory), duplicate: false }
    }))
  }

  function updateAmount(row: ImportRow, rawValue: string) {
    const parsed = parseCsvAmount(rawValue)
    if (!Number.isFinite(parsed)) return
    const kind: TransactionKind = parsed < 0 ? 'expense' : row.kind
    const amount = Math.abs(parsed)
    setRows(current => current.map(item => {
      if (item.id !== row.id) return item
      const categoryStillCompatible = categories.some(category => category.id === item.category_id && category.kind === kind)
      const categoryId = categoryStillCompatible ? item.category_id : suggestCategory(item.description, kind, categories)
      return { ...item, amount, kind, category_id: categoryId, duplicate: false }
    }))
  }

  async function readCsv(file: File) {
    const text = await file.text()
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim())
    if (lines.length < 2) throw new Error('Il CSV non contiene righe da importare.')
    const delimiter = (lines[0].match(/;/g)?.length || 0) >= (lines[0].match(/,/g)?.length || 0) ? ';' : ','
    const header = splitCsvLine(lines[0], delimiter).map(value => value.toLowerCase().trim())
    const findColumn = (names: string[]) => header.findIndex(value => names.some(name => value.includes(name)))
    const dateIndex = findColumn(['data','date']); const descriptionIndex = findColumn(['descrizione','description','causale','dettagli','operazione'])
    const amountIndex = findColumn(['importo','amount','valore']); const debitIndex = findColumn(['addebito','dare','debit','uscita']); const creditIndex = findColumn(['accredito','avere','credit','entrata'])
    if (dateIndex < 0 || (amountIndex < 0 && debitIndex < 0 && creditIndex < 0)) throw new Error('Non riconosco le colonne. Servono almeno Data e Importo, oppure Data, Entrate e Uscite.')
    return lines.slice(1).map((line, index) => {
      const cells = splitCsvLine(line, delimiter)
      const date = parseCsvDate(cells[dateIndex] || '')
      const description = cells[descriptionIndex] || 'Movimento importato'
      let signed = amountIndex >= 0 ? parseCsvAmount(cells[amountIndex] || '') : 0
      if (amountIndex < 0) { const debit = parseCsvAmount(cells[debitIndex] || '') || 0; const credit = parseCsvAmount(cells[creditIndex] || '') || 0; signed = credit > 0 ? credit : -Math.abs(debit) }
      if (!date || !Number.isFinite(signed) || signed === 0) return null
      const kind: TransactionKind = signed >= 0 ? 'income' : 'expense'
      return { id: `${index}-${date}-${Math.abs(signed)}`, date, description, amount: Math.abs(signed), kind, category_id: suggestCategory(description, kind, categories), selected: true }
    }).filter(Boolean) as ImportRow[]
  }

  async function readFile(file: File) {
    setParseError(''); setRows([]); setFileName(file.name); setDetectedBank(''); setParsing(true); setOcrProgress(0); setOcrStatus('')
    try {
      const lowerName = file.name.toLowerCase()
      const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf')
      const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(lowerName)
      let parsed: ImportRow[] = []
      if (isImage) {
        setFileType('ocr')
        const lines = await extractOcrLines(file, (progress, status) => { setOcrProgress(progress); setOcrStatus(status) })
        setDetectedBank(detectPdfBank(lines.join(' ')))
        parsed = parsePdfRows(lines, categories)
      } else if (isPdf) {
        const lines = await extractPdfLines(file)
        const allText = lines.map(line => line.text).join(' ')
        if (allText.trim() && lines.length > 3) {
          setFileType('pdf')
          const bank = detectPdfBank(allText)
          setDetectedBank(bank)
          parsed = bank === 'UniCredit'
            ? parseUniCreditPdfRows(lines, categories)
            : bank === 'Revolut'
              ? parseRevolutPdfRows(lines, categories)
              : parsePdfRows(lines.map(line => line.text), categories)
        }
        if (!parsed.length) {
          setFileType('ocr')
          const ocrLines = await extractOcrLines(file, (progress, status) => { setOcrProgress(progress); setOcrStatus(status) })
          setDetectedBank(detectPdfBank(ocrLines.join(' ')))
          parsed = parsePdfRows(ocrLines, categories)
        }
      } else {
        setFileType('csv')
        parsed = await readCsv(file)
      }
      if (!parsed.length) throw new Error('Non sono riuscito a riconoscere movimenti nel file. Prova un’immagine più nitida oppure controlla che data e importo siano visibili.')
      setRows(applyImportIntelligence(parsed, accountId, transactions, categoryMemory, rules))
    } catch (error) {
      setParseError(error instanceof Error ? error.message : 'Impossibile leggere il file.')
    } finally {
      setParsing(false)
    }
  }

  const selectedCount = rows.filter(row => row.selected).length
  const duplicateCount = rows.filter(row => row.duplicate).length
  const learnedCount = rows.filter(row => row.learned && !row.duplicate).length
  const income = rows.filter(row => row.selected && row.kind === 'income').reduce((sum, row) => sum + row.amount, 0)
  const expense = rows.filter(row => row.selected && row.kind === 'expense').reduce((sum, row) => sum + row.amount, 0)
  return <>
    <div className="mb-6"><p className="section-kicker">Importazione</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Importa estratto conto</h1><p className="mt-2 text-sm text-slate-500">Carica PDF, CSV, screenshot o foto, controlla i movimenti riconosciuti e conferma solo quelli corretti.</p></div>
    {!accounts.length ? <Card className="rounded-[30px] p-8"><EmptyState title="Prima crea un conto" description="L'importazione ha bisogno di un conto di destinazione. Crealo dalla pagina Movimenti e poi torna qui." /></Card> : <div className="space-y-5">
      <Card className="rounded-[30px] p-5 sm:p-6"><div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-center"><label className="group flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-[24px] border border-dashed border-blue-300/20 bg-blue-400/[0.025] p-6 text-center transition hover:border-blue-300/40 hover:bg-blue-400/[0.05]"><div className="flex items-center gap-2 text-blue-300"><FileText size={28} /><FileSpreadsheet size={24} /><ImageIcon size={24} /></div><p className="mt-3 font-medium text-white">{parsing ? 'Analisi del file…' : fileName || 'Scegli PDF, CSV o immagine'}</p><p className="mt-1 text-xs text-slate-500">PDF digitali o scansionati, CSV, PNG e JPG</p><input type="file" accept=".pdf,.csv,.png,.jpg,.jpeg,.webp,application/pdf,text/csv,image/*" className="hidden" disabled={parsing} onChange={event => { const file = event.target.files?.[0]; if (file) void readFile(file); event.currentTarget.value = '' }} /></label><div><label className="text-xs font-medium text-slate-500">Conto di destinazione</label><select className="field mt-2" value={accountId} onChange={event => { const nextAccountId = event.target.value; setAccountId(nextAccountId); setRows(current => applyImportIntelligence(current.map(row => ({ ...row, selected: row.duplicate ? true : row.selected })), nextAccountId, transactions, categoryMemory, rules)) }}>{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select><div className="mt-4 rounded-2xl bg-white/[0.025] p-4 text-xs leading-5 text-slate-500">{fileType === 'ocr' ? <ScanLine size={17} className="mb-2 text-blue-300" /> : fileType === 'pdf' ? <FileText size={17} className="mb-2 text-blue-300" /> : <FileSpreadsheet size={17} className="mb-2 text-blue-300" />}{detectedBank && <p className="mb-1 font-medium text-slate-300">Banca rilevata: {detectedBank}</p>}Le categorie vengono proposte automaticamente, ma puoi correggerle prima dell'importazione.</div></div></div><div className="mt-4 rounded-2xl border border-blue-300/10 bg-blue-400/[0.035] px-4 py-4"><p className="text-sm font-medium text-slate-200">Privacy del documento</p><p className="mt-1.5 text-xs leading-5 text-slate-500">Il file originale viene utilizzato esclusivamente per estrarre i movimenti e non viene archiviato da Velior. Dopo la conferma vengono salvati soltanto i movimenti selezionati, necessari per gestire il tuo patrimonio.</p></div>{parseError && <p className="mt-4 rounded-2xl border border-rose-300/15 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">{parseError}</p>}{parsing && fileType === 'ocr' && <div className="mt-4 rounded-2xl border border-blue-300/10 bg-blue-400/[0.04] p-4"><div className="flex items-center justify-between text-xs"><span className="text-blue-200">{ocrStatus || 'OCR in corso…'}</span><span className="text-slate-500">{ocrProgress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-blue-400 transition-all" style={{ width: `${ocrProgress}%` }} /></div></div>}<p className="mt-4 text-[11px] leading-5 text-slate-600">L’OCR viene eseguito nel browser: il documento non viene inviato a servizi esterni. Per risultati migliori usa immagini dritte, nitide e ben illuminate.</p></Card>
      {rows.length > 0 && <Card className="rounded-[30px] p-5 sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="section-kicker">Anteprima {fileType.toUpperCase()}</p><h2 className="mt-1 text-xl font-semibold text-white">{rows.length} movimenti riconosciuti</h2><div className="mt-2 flex flex-wrap gap-2 text-[11px]">{duplicateCount > 0 && <span className="rounded-lg bg-amber-400/[0.08] px-2.5 py-1 text-amber-200">{duplicateCount} duplicati esclusi</span>}{learnedCount > 0 && <span className="rounded-lg bg-blue-400/[0.08] px-2.5 py-1 text-blue-200">{learnedCount} categorie ricordate</span>}</div></div><div className="flex flex-wrap gap-2 text-xs"><span className="rounded-xl bg-emerald-400/[0.07] px-3 py-2 text-emerald-300">+{euro.format(income)}</span><span className="rounded-xl bg-rose-400/[0.07] px-3 py-2 text-rose-300">−{euro.format(expense)}</span></div></div><div className="mt-5 overflow-x-auto"><div className="min-w-[880px]"><div className="grid grid-cols-[44px_120px_1fr_130px_180px_44px] gap-3 border-b border-white/[0.06] px-2 pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600"><span></span><span>Data</span><span>Descrizione</span><span>Importo</span><span>Categoria</span><span></span></div>{rows.map(row => <div key={row.id} className={`grid grid-cols-[44px_120px_1fr_130px_180px_44px] items-center gap-3 border-b border-white/[0.045] px-2 py-3 ${row.duplicate ? 'opacity-55' : ''}`}><input type="checkbox" checked={row.selected} onChange={event => setRows(current => current.map(item => item.id === row.id ? { ...item, selected: event.target.checked } : item))} /><input type="date" className="filter-field" value={row.date} onChange={event => setRows(current => current.map(item => item.id === row.id ? { ...item, date: event.target.value } : item))} /><div><input className="filter-field" value={row.description} onChange={event => updateDescription(row, event.target.value)} />{row.duplicate && <span className="mt-1 block text-[10px] font-medium text-amber-300">Già presente sul conto</span>}{row.learned && !row.duplicate && <span className="mt-1 block text-[10px] font-medium text-blue-300">Categoria ricordata</span>}</div><div><input type="text" inputMode="decimal" aria-label={`Importo ${row.description}`} className={`filter-field font-semibold ${row.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`} value={`${row.kind === 'income' ? '' : '-'}${row.amount.toFixed(2).replace('.', ',')}`} onChange={event => updateAmount(row, event.target.value)} /><span className="mt-1 block text-[10px] text-slate-600">Usa il segno − per un’uscita</span></div><select className="filter-field" value={row.category_id} onChange={event => updateCategory(row, event.target.value)}><option value="">Senza categoria</option>{categories.filter(category => category.kind === row.kind).map(category => <option key={category.id} value={category.id}>{category.icon} {category.name}</option>)}</select><button type="button" aria-label={`Rimuovi ${row.description}`} title="Rimuovi movimento" onClick={() => setRows(current => current.filter(item => item.id !== row.id))} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/20 bg-rose-400/[0.06] text-rose-300 transition hover:bg-rose-400/[0.12]"><Trash2 size={17} /></button></div>)}</div></div><div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap items-center gap-3"><p className="text-sm text-slate-500">{selectedCount} righe selezionate</p><button type="button" onClick={() => { setRows([]); setFileName(''); setFileType(''); setDetectedBank(''); setParseError(''); setOcrProgress(0); setOcrStatus('') }} className="inline-flex items-center gap-2 text-sm font-medium text-rose-300 transition hover:text-rose-200"><Trash2 size={15} />Svuota anteprima</button></div><div className="flex flex-col items-stretch gap-2 sm:items-end"><button disabled={saving || selectedCount === 0} onClick={() => void onImport(rows, accountId)} className="primary-button !w-auto inline-flex items-center justify-center gap-2"><CheckCircle2 size={17} />{saving ? 'Importazione…' : `Importa ${selectedCount} movimenti`}</button><p className="max-w-sm text-[11px] leading-4 text-slate-600 sm:text-right">Il file originale non viene conservato. Verranno salvati esclusivamente i movimenti selezionati.</p></div></div></Card>}
    </div>}
  </>
}


function StatisticsView({ transactions, categories, categoryMap }: { transactions: Transaction[]; categories: Category[]; categoryMap: Record<string, Category> }) {
  const [range, setRange] = useState<'3m' | '6m' | '12m' | 'all'>('6m')
  const now = new Date()
  const rangeMonths = range === '3m' ? 3 : range === '6m' ? 6 : range === '12m' ? 12 : 120
  const startDate = new Date(now.getFullYear(), now.getMonth() - rangeMonths + 1, 1)
  const filtered = range === 'all' ? transactions : transactions.filter(transaction => new Date(`${transaction.transaction_date}T12:00:00`) >= startDate)

  const months = useMemo(() => {
    const count = range === 'all' ? Math.max(1, Math.min(24, Math.ceil((now.getTime() - new Date(`${transactions[transactions.length - 1]?.transaction_date || today()}T12:00:00`).getTime()) / (1000 * 60 * 60 * 24 * 30)) + 1)) : rangeMonths
    return Array.from({ length: count }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - count + index + 1, 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const rows = transactions.filter(transaction => transaction.transaction_date.startsWith(key))
      const income = rows.filter(transaction => transaction.kind === 'income').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
      const expense = rows.filter(transaction => transaction.kind === 'expense').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
      return { key, label: date.toLocaleDateString('it-IT', { month: 'short' }), fullLabel: date.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }), income, expense, savings: income - expense }
    })
  }, [transactions, range, rangeMonths])

  const totalIncome = filtered.filter(transaction => transaction.kind === 'income').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  const totalExpense = filtered.filter(transaction => transaction.kind === 'expense').reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  const totalSavings = totalIncome - totalExpense
  const savingsRate = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0
  const activeMonths = Math.max(1, months.filter(month => month.income > 0 || month.expense > 0).length)
  const averageExpense = totalExpense / activeMonths

  const categoryRows = useMemo(() => {
    const map = new Map<string, { id: string; name: string; icon: string; color: string; amount: number }>()
    for (const transaction of filtered.filter(row => row.kind === 'expense')) {
      const category = transaction.category_id ? categoryMap[transaction.category_id] : undefined
      const id = category?.id || 'uncategorized'
      const existing = map.get(id) || { id, name: category?.name || 'Senza categoria', icon: category?.icon || '•', color: category?.color || '#64748b', amount: 0 }
      existing.amount += Number(transaction.amount)
      map.set(id, existing)
    }
    return [...map.values()].sort((a, b) => b.amount - a.amount)
  }, [filtered, categoryMap])

  const weekdayRows = useMemo(() => {
    const names = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']
    const values = names.map((name, index) => ({ name, index, amount: 0, count: 0 }))
    for (const transaction of filtered.filter(row => row.kind === 'expense')) {
      const day = new Date(`${transaction.transaction_date}T12:00:00`).getDay()
      values[day].amount += Number(transaction.amount)
      values[day].count += 1
    }
    return values.sort((a, b) => b.amount - a.amount)
  }, [filtered])

  const maxMonth = Math.max(1, ...months.flatMap(month => [month.income, month.expense]))
  const maxCategory = Math.max(1, categoryRows[0]?.amount || 0)
  const topWeekday = weekdayRows[0]
  const bestMonth = [...months].sort((a, b) => b.savings - a.savings)[0]
  const worstMonth = [...months].sort((a, b) => a.savings - b.savings)[0]

  return <>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="section-kicker">Analisi finanziaria</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Statistiche avanzate</h1><p className="mt-2 text-sm text-slate-500">Confronta periodi, individua le categorie principali e capisci come cambiano le tue abitudini.</p></div>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-1.5">
        {([['3m','3 mesi'],['6m','6 mesi'],['12m','12 mesi'],['all','Tutto']] as const).map(([value, label]) => <button key={value} onClick={() => setRange(value)} className={`rounded-xl px-3 py-2 text-xs font-medium transition ${range === value ? 'bg-blue-400/15 text-blue-200' : 'text-slate-500 hover:text-slate-200'}`}>{label}</button>)}
      </div>
    </div>

    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <QuickStat label="Entrate" value={shortEuro.format(totalIncome)} note={`${activeMonths} mesi analizzati`} icon={<ArrowDownLeft size={18} />} tone="positive" />
      <QuickStat label="Uscite" value={shortEuro.format(totalExpense)} note={`${filtered.filter(row => row.kind === 'expense').length} movimenti`} icon={<ArrowUpRight size={18} />} tone="negative" />
      <QuickStat label="Risparmio" value={shortEuro.format(totalSavings)} note={`${Math.round(savingsRate)}% delle entrate`} icon={<PiggyBank size={18} />} tone={totalSavings >= 0 ? 'positive' : 'negative'} />
      <QuickStat label="Spesa media" value={shortEuro.format(averageExpense)} note="Media mensile" icon={<Gauge size={18} />} tone="accent" />
    </div>

    <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <Card className="rounded-[30px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><p className="section-kicker">Trend mensile</p><h2 className="mt-1 text-xl font-semibold text-white">Entrate e uscite</h2></div><BarChart3 size={20} className="text-blue-300" /></div>
        <div className="mt-7 overflow-x-auto pb-2">
          <div className="flex min-w-[620px] items-end gap-3" style={{ height: 260 }}>
            {months.map(month => <div key={month.key} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${month.fullLabel}: entrate ${euro.format(month.income)}, uscite ${euro.format(month.expense)}`}>
              <div className="flex h-[210px] w-full items-end justify-center gap-1.5">
                <div className="w-[34%] rounded-t-lg bg-emerald-400/75 transition-all hover:bg-emerald-300" style={{ height: `${Math.max(month.income > 0 ? 4 : 0, (month.income / maxMonth) * 100)}%` }} />
                <div className="w-[34%] rounded-t-lg bg-rose-400/75 transition-all hover:bg-rose-300" style={{ height: `${Math.max(month.expense > 0 ? 4 : 0, (month.expense / maxMonth) * 100)}%` }} />
              </div>
              <p className="text-[10px] font-medium uppercase text-slate-600">{month.label}</p>
            </div>)}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 border-t border-white/[0.05] pt-4 text-xs text-slate-500"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/75" />Entrate</span><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400/75" />Uscite</span></div>
      </Card>

      <Card className="rounded-[30px] p-5 sm:p-6">
        <p className="section-kicker">Dove spendi</p><h2 className="mt-1 text-xl font-semibold text-white">Categorie principali</h2>
        <div className="mt-6 space-y-4">
          {categoryRows.length ? categoryRows.slice(0, 6).map(row => <div key={row.id}>
            <div className="mb-2 flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/[0.04]">{row.icon}</span><span className="truncate text-sm font-medium text-slate-300">{row.name}</span></div><span className="text-sm font-semibold text-white">{shortEuro.format(row.amount)}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.045]"><div className="h-full rounded-full bg-blue-400/70" style={{ width: `${(row.amount / maxCategory) * 100}%` }} /></div>
          </div>) : <EmptyState title="Nessuna spesa nel periodo" description="Registra o importa dei movimenti per vedere la distribuzione per categoria." />}
        </div>
      </Card>
    </div>

    <div className="mt-5 grid gap-5 lg:grid-cols-3">
      <Card className="rounded-[28px] p-5"><p className="section-kicker">Mese migliore</p><p className="mt-3 text-2xl font-semibold capitalize text-white">{bestMonth?.fullLabel || '—'}</p><p className={`mt-2 text-sm font-medium ${(bestMonth?.savings || 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{bestMonth ? shortEuro.format(bestMonth.savings) : '—'} di risparmio</p></Card>
      <Card className="rounded-[28px] p-5"><p className="section-kicker">Giorno più costoso</p><p className="mt-3 text-2xl font-semibold text-white">{topWeekday?.amount ? topWeekday.name : '—'}</p><p className="mt-2 text-sm font-medium text-rose-300">{topWeekday?.amount ? shortEuro.format(topWeekday.amount) : 'Nessuna uscita'}{topWeekday?.count ? ` · ${topWeekday.count} movimenti` : ''}</p></Card>
      <Card className="rounded-[28px] p-5"><p className="section-kicker">Mese più debole</p><p className="mt-3 text-2xl font-semibold capitalize text-white">{worstMonth?.fullLabel || '—'}</p><p className={`mt-2 text-sm font-medium ${(worstMonth?.savings || 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{worstMonth ? shortEuro.format(worstMonth.savings) : '—'} di risparmio</p></Card>
    </div>
  </>
}


function ExportView({ transactions, accounts, categories }: { transactions: Transaction[]; accounts: Account[]; categories: Category[] }) {
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [accountId, setAccountId] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [busy, setBusy] = useState<'csv' | 'xlsx' | 'pdf' | ''>('')
  const accountMap = useMemo(() => Object.fromEntries(accounts.map(item => [item.id, item])), [accounts])
  const categoryMap = useMemo(() => Object.fromEntries(categories.map(item => [item.id, item])), [categories])
  const rows = useMemo(() => transactions.filter(item => {
    if (fromDate && item.transaction_date < fromDate) return false
    if (toDate && item.transaction_date > toDate) return false
    if (accountId !== 'all' && item.account_id !== accountId) return false
    if (categoryId !== 'all' && (categoryId === 'uncategorized' ? !!item.category_id : item.category_id !== categoryId)) return false
    return true
  }).sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)), [transactions, fromDate, toDate, accountId, categoryId])
  const income = rows.filter(item => item.kind === 'income').reduce((sum, item) => sum + Number(item.amount), 0)
  const expense = rows.filter(item => item.kind === 'expense').reduce((sum, item) => sum + Number(item.amount), 0)
  const exportRows = rows.map(item => ({
    Data: item.transaction_date, Tipo: item.kind === 'income' ? 'Entrata' : 'Uscita', Descrizione: item.description || '', Categoria: item.category_id ? categoryMap[item.category_id]?.name || '' : 'Senza categoria', Conto: accountMap[item.account_id]?.name || '', Importo: Number(item.amount)
  }))
  const fileBase = `velior-${fromDate || 'inizio'}-${toDate || 'oggi'}`
  function downloadBlob(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url) }
  function exportCsv() {
    setBusy('csv')
    const headers = ['Data','Tipo','Descrizione','Categoria','Conto','Importo']
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const csv = '\ufeff' + [headers.join(';'), ...exportRows.map(row => headers.map(key => escape(row[key as keyof typeof row])).join(';'))].join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${fileBase}.csv`)
    setBusy('')
  }
  async function exportExcel() {
    setBusy('xlsx')
    try {
      const xmlEscape = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      const headers = ['Data','Tipo','Descrizione','Categoria','Conto','Importo']
      const tableRows = [headers, ...exportRows.map(row => [row.Data,row.Tipo,row.Descrizione,row.Categoria,row.Conto,row.Importo])]
      const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Movimenti"><Table>${tableRows.map((row, rowIndex) => `<Row>${row.map((value, columnIndex) => `<Cell><Data ss:Type="${rowIndex > 0 && columnIndex === 5 ? 'Number' : 'String'}">${xmlEscape(value)}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet></Workbook>`
      downloadBlob(new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' }), `${fileBase}.xls`)
    } finally { setBusy('') }
  }
  async function exportPdf() {
    setBusy('pdf')
    try {
      const { jsPDF } = await import('jspdf')
      const autoTable = (await import('jspdf-autotable')).default
      const doc = new jsPDF({ orientation: 'landscape' })
      doc.setFontSize(18); doc.text('Velior - Report movimenti', 14, 16)
      doc.setFontSize(10); doc.text(`Entrate: ${euro.format(income)}   Uscite: ${euro.format(expense)}   Saldo: ${euro.format(income - expense)}   Movimenti: ${rows.length}`, 14, 24)
      autoTable(doc, { startY: 30, head: [['Data','Tipo','Descrizione','Categoria','Conto','Importo']], body: exportRows.map(row => [row.Data,row.Tipo,row.Descrizione,row.Categoria,row.Conto,euro.format(row.Importo)]), styles: { fontSize: 8 }, headStyles: { fillColor: [37, 99, 235] } })
      doc.save(`${fileBase}.pdf`)
    } finally { setBusy('') }
  }
  return <>
    <div className="mb-7"><p className="section-kicker">Dati e report</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Esporta i tuoi dati</h1><p className="mt-2 text-sm text-slate-500">Filtra i movimenti e scaricali in CSV, Excel o PDF.</p></div>
    <Card className="rounded-[30px] p-5 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label className="space-y-1"><span className="block text-[10px] uppercase tracking-[0.12em] text-slate-500">Dal</span><input type="date" className="field" value={fromDate} onChange={e => setFromDate(e.target.value)} /></label><label className="space-y-1"><span className="block text-[10px] uppercase tracking-[0.12em] text-slate-500">Al</span><input type="date" className="field" value={toDate} onChange={e => setToDate(e.target.value)} /></label><label className="space-y-1"><span className="block text-[10px] uppercase tracking-[0.12em] text-slate-500">Conto</span><select className="field" value={accountId} onChange={e => setAccountId(e.target.value)}><option value="all">Tutti i conti</option>{accounts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="space-y-1"><span className="block text-[10px] uppercase tracking-[0.12em] text-slate-500">Categoria</span><select className="field" value={categoryId} onChange={e => setCategoryId(e.target.value)}><option value="all">Tutte le categorie</option><option value="uncategorized">Senza categoria</option>{categories.map(item => <option key={item.id} value={item.id}>{item.icon} {item.name}</option>)}</select></label></div>
    </Card>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><QuickStat label="Movimenti" value={String(rows.length)} note="Nel periodo selezionato" icon={<FileSpreadsheet size={18} />} tone="accent" /><QuickStat label="Entrate" value={shortEuro.format(income)} note="Totale filtrato" icon={<ArrowDownLeft size={18} />} tone="positive" /><QuickStat label="Uscite" value={shortEuro.format(expense)} note="Totale filtrato" icon={<ArrowUpRight size={18} />} tone="negative" /><QuickStat label="Saldo" value={shortEuro.format(income - expense)} note="Entrate meno uscite" icon={<WalletCards size={18} />} tone={income - expense >= 0 ? 'positive' : 'negative'} /></div>
    <Card className="mt-5 rounded-[30px] p-5 sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="section-kicker">Download</p><h2 className="mt-1 text-xl font-semibold text-white">Scegli il formato</h2><p className="mt-2 text-sm text-slate-500">CSV per compatibilità, Excel per analisi, PDF per un report leggibile.</p></div><div className="flex flex-wrap gap-2"><button disabled={!rows.length || !!busy} onClick={exportCsv} className="secondary-button !w-auto px-4"><Download size={16} />{busy === 'csv' ? 'Preparazione…' : 'CSV'}</button><button disabled={!rows.length || !!busy} onClick={() => void exportExcel()} className="secondary-button !w-auto px-4"><FileSpreadsheet size={16} />{busy === 'xlsx' ? 'Preparazione…' : 'Excel'}</button><button disabled={!rows.length || !!busy} onClick={() => void exportPdf()} className="primary-button !w-auto px-4"><FileText size={16} />{busy === 'pdf' ? 'Preparazione…' : 'Report PDF'}</button></div></div>{!rows.length && <div className="mt-5"><EmptyState title="Nessun movimento da esportare" description="Cambia i filtri o registra dei movimenti prima di creare il file." /></div>}</Card>
  </>
}

const categoryIconOptions = ['🏷️', '🍕', '☕', '🐶', '🎓', '🎁', '💻', '📱', '🎮', '🎬', '🎵', '💡', '🧾', '🔧', '🚕', '⛽', '👕', '💇', '🏖️', '💰']
const categoryColorOptions = ['#60a5fa', '#22d3ee', '#2dd4bf', '#34d399', '#a3e635', '#facc15', '#f59e0b', '#fb7185', '#ef4444', '#f472b6', '#c084fc', '#a78bfa', '#94a3b8']

function CategoryFields({ value, onChange, lockKind = false }: { value: CategoryDraft; onChange: (value: CategoryDraft) => void; lockKind?: boolean }) {
  return <div className="mt-5 space-y-5">
    <div className="grid gap-3 sm:grid-cols-[1fr_150px]"><input autoFocus className="field" placeholder="Nome categoria" value={value.name} maxLength={40} onChange={event => onChange({ ...value, name: event.target.value })} /><select disabled={lockKind} className="field disabled:cursor-not-allowed disabled:opacity-50" value={value.kind} onChange={event => onChange({ ...value, kind: event.target.value as TransactionKind })}><option value="expense">Uscita</option><option value="income">Entrata</option></select></div>
    {lockKind && <p className="-mt-3 text-[11px] text-slate-500">Il tipo non può essere cambiato perché la categoria è già usata in alcuni movimenti.</p>}
    <div><div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"><Tags size={14} />Icona</div><div className="flex flex-wrap gap-2">{categoryIconOptions.map(icon => <button type="button" key={icon} onClick={() => onChange({ ...value, icon })} className={`grid h-11 w-11 place-items-center rounded-xl border text-xl transition ${value.icon === icon ? 'border-blue-300/50 bg-blue-400/15' : 'border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.06]'}`}>{icon}</button>)}<input aria-label="Icona personalizzata" title="Puoi incollare un emoji" className="h-11 w-16 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2 text-center text-xl outline-none focus:border-blue-300/40" value={value.icon} maxLength={4} onChange={event => onChange({ ...value, icon: event.target.value })} /></div></div>
    <div><div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"><Palette size={14} />Colore</div><div className="flex flex-wrap gap-2">{categoryColorOptions.map(color => <button type="button" aria-label={`Colore ${color}`} key={color} onClick={() => onChange({ ...value, color })} className={`h-9 w-9 rounded-full border-2 transition ${value.color === color ? 'scale-110 border-white' : 'border-transparent hover:scale-105'}`} style={{ backgroundColor: color }} />)}<input type="color" aria-label="Colore personalizzato" value={value.color} onChange={event => onChange({ ...value, color: event.target.value })} className="h-9 w-11 cursor-pointer rounded-lg border-0 bg-transparent" /></div></div>
    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4"><div className="grid h-12 w-12 place-items-center rounded-2xl text-2xl" style={{ backgroundColor: `${value.color}22`, color: value.color }}>{value.icon || '🏷️'}</div><div><p className="font-semibold text-white">{value.name.trim() || 'Anteprima categoria'}</p><p className="mt-0.5 text-xs text-slate-500">{value.kind === 'income' ? 'Categoria di entrata' : 'Categoria di uscita'}</p></div></div>
  </div>
}

function CategoriesView({ categories, transactions, recurringTransactions, saving, onCreate, onEdit, onDelete }: { categories: Category[]; transactions: Transaction[]; recurringTransactions: RecurringTransaction[]; saving: boolean; onCreate: (kind?: TransactionKind) => void; onEdit: (category: Category) => void; onDelete: (category: Category) => void }) {
  const [tab, setTab] = useState<TransactionKind>('expense')
  const visible = categories.filter(category => category.kind === tab)
  const customCount = categories.filter(category => !category.is_system).length
  return <div>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="section-kicker">Organizzazione</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Categorie</h1><p className="mt-2 text-sm text-slate-500">Crea categorie personali con nome, icona e colore. Compariranno subito nei movimenti, nei budget e nei report.</p></div><button onClick={() => onCreate(tab)} className="primary-button !w-auto inline-flex items-center justify-center gap-2 px-5"><Plus size={17} />Nuova categoria</button></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><QuickStat label="Categorie totali" value={String(categories.length)} note="Entrate e uscite" icon={<Tags size={18} />} tone="accent" /><QuickStat label="Personalizzate" value={String(customCount)} note="Create da te" icon={<Sparkles size={18} />} /><QuickStat label="Categorie usate" value={String(new Set(transactions.map(t => t.category_id).filter(Boolean)).size)} note="Nei movimenti" icon={<CheckCircle2 size={18} />} /></div>
    <div className="mb-4 inline-flex rounded-2xl border border-white/[0.06] bg-white/[0.025] p-1"><button onClick={() => setTab('expense')} className={`category-tab category-tab-expense ${tab === 'expense' ? 'is-active' : ''}`}>Uscite</button><button onClick={() => setTab('income')} className={`category-tab category-tab-income ${tab === 'income' ? 'is-active' : ''}`}>Entrate</button></div>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{visible.map(category => { const movementCount = transactions.filter(t => t.category_id === category.id).length; const recurringCount = recurringTransactions.filter(t => t.category_id === category.id).length; return <Card key={category.id} className="rounded-[24px] p-5"><div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl" style={{ backgroundColor: `${category.color || '#94a3b8'}20`, color: category.color || '#94a3b8' }}>{category.icon || '•'}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="truncate font-semibold text-white">{category.name}</p><p className="mt-1 text-xs text-slate-500">{movementCount} movimenti{recurringCount ? ` · ${recurringCount} ricorrenze` : ''}</p></div><span className={`rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${category.is_system ? 'bg-white/[0.05] text-slate-500' : 'bg-blue-400/10 text-blue-300'}`}>{category.is_system ? 'Predefinita' : 'Personale'}</span></div>{!category.is_system && <div className="mt-4 flex gap-2"><button disabled={saving} onClick={() => onEdit(category)} className="secondary-button !w-auto flex-1 !py-2 text-xs"><Pencil size={14} />Modifica</button><button disabled={saving} onClick={() => onDelete(category)} aria-label={`Elimina ${category.name}`} className="icon-button text-rose-300 hover:bg-rose-400/10"><Trash2 size={16} /></button></div>}</div></div></Card> })}</div>
  </div>
}

function BudgetView({ categories, transactions, budgets, setBudgets, notify }: {
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  setBudgets: React.Dispatch<React.SetStateAction<CategoryBudget[]>>
  notify: (text: string) => void
}) {
  const expenseCategories = categories.filter(category => category.kind === 'expense')
  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const transaction of transactions.filter(item => item.kind === 'expense' && item.category_id)) {
      map.set(transaction.category_id!, (map.get(transaction.category_id!) || 0) + Number(transaction.amount))
    }
    return map
  }, [transactions])
  const configured = budgets.filter(budget => expenseCategories.some(category => category.id === budget.categoryId))
  const totalLimit = configured.reduce((sum, budget) => sum + budget.limit, 0)
  const totalSpent = configured.reduce((sum, budget) => sum + (spentByCategory.get(budget.categoryId) || 0), 0)

  function updateBudget(categoryId: string, raw: string) {
    const limit = Number(raw.replace(',', '.'))
    setBudgets(current => {
      const rest = current.filter(item => item.categoryId !== categoryId)
      if (!Number.isFinite(limit) || limit <= 0) return rest
      return [...rest, { categoryId, limit }]
    })
  }

  function clearBudgets() {
    if (!window.confirm('Eliminare tutti i budget mensili?')) return
    setBudgets([])
    notify('Budget azzerati')
  }

  return <>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="section-kicker">Pianificazione</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Budget intelligenti</h1><p className="mt-2 text-sm text-slate-500">Imposta un limite mensile per categoria e controlla subito quanto ti resta.</p></div>
      {configured.length > 0 && <button onClick={clearBudgets} className="secondary-button !w-auto px-4">Azzera budget</button>}
    </div>
    <div className="grid gap-5 md:grid-cols-3">
      <QuickStat label="Budget totale" value={shortEuro.format(totalLimit)} note={`${configured.length} categorie configurate`} icon={<PiggyBank size={18} />} tone="accent" />
      <QuickStat label="Speso" value={shortEuro.format(totalSpent)} note="Nel mese corrente" icon={<TrendingDown size={18} />} tone={totalSpent > totalLimit && totalLimit > 0 ? 'negative' : 'neutral'} />
      <QuickStat label="Disponibile" value={shortEuro.format(Math.max(0, totalLimit - totalSpent))} note={totalLimit > 0 ? `${Math.round((totalSpent / totalLimit) * 100)}% utilizzato` : 'Imposta il primo limite'} icon={<Gauge size={18} />} tone={totalLimit > 0 && totalSpent <= totalLimit ? 'positive' : 'negative'} />
    </div>
    <Card className="mt-5 rounded-[30px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><p className="section-kicker">Categorie</p><h2 className="mt-1 text-xl font-semibold text-white">Limiti mensili</h2></div><span className="text-xs text-slate-600">Si azzerano nel calcolo a ogni nuovo mese</span></div>
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {expenseCategories.map(category => {
          const budget = budgets.find(item => item.categoryId === category.id)
          const spent = spentByCategory.get(category.id) || 0
          const limit = budget?.limit || 0
          const percentage = limit > 0 ? (spent / limit) * 100 : 0
          const status = percentage >= 100 ? 'superato' : percentage >= 80 ? 'attenzione' : 'ok'
          return <div key={category.id} className="rounded-[22px] border border-white/[0.06] bg-white/[0.022] p-4">
            <div className="flex items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/[0.045] text-lg">{category.icon || '•'}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><div><p className="font-semibold text-white">{category.name}</p><p className="mt-1 text-xs text-slate-500">Speso {euro.format(spent)}</p></div><div className="w-32"><input className="field !py-2 text-right" inputMode="decimal" placeholder="Limite €" value={budget ? String(budget.limit) : ''} onChange={event => updateBudget(category.id, event.target.value)} /></div></div>
            {limit > 0 && <><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.055]"><div className={`h-full rounded-full transition-all ${status === 'superato' ? 'bg-rose-400' : status === 'attenzione' ? 'bg-amber-300' : 'bg-emerald-400'}`} style={{ width: `${Math.min(100, percentage)}%` }} /></div><div className="mt-2 flex justify-between text-[11px]"><span className={status === 'superato' ? 'text-rose-300' : status === 'attenzione' ? 'text-amber-200' : 'text-emerald-300'}>{status === 'superato' ? `Superato di ${euro.format(spent - limit)}` : `${euro.format(limit - spent)} disponibili`}</span><span className="text-slate-600">{Math.round(percentage)}%</span></div></>}
            </div></div>
          </div>
        })}
      </div>
      {!expenseCategories.length && <EmptyState title="Nessuna categoria di spesa" description="Crea o importa categorie di spesa per impostare i tuoi budget mensili." />}
    </Card>
  </>
}


function InvestmentsView({ assets, setAssets, notify }: { assets: InvestmentAsset[]; setAssets: React.Dispatch<React.SetStateAction<InvestmentAsset[]>>; notify: (text: string) => void }) {
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState<InvestmentDraft>(emptyInvestmentDraft())
  const invested = assets.reduce((sum, asset) => sum + asset.quantity * asset.averagePrice, 0)
  const currentValue = assets.reduce((sum, asset) => sum + asset.quantity * asset.currentPrice, 0)
  const gain = currentValue - invested
  const gainPercent = invested > 0 ? (gain / invested) * 100 : 0
  const typeLabels: Record<InvestmentAsset['type'], string> = { stock: 'Azioni', etf: 'ETF', crypto: 'Crypto', bond: 'Obbligazioni', fund: 'Fondi', other: 'Altro' }
  const allocations = assets.map(asset => ({ ...asset, value: asset.quantity * asset.currentPrice })).sort((a, b) => b.value - a.value)

  function saveAsset() {
    const quantity = Number(draft.quantity.replace(',', '.'))
    const averagePrice = Number(draft.averagePrice.replace(',', '.'))
    const currentPrice = Number(draft.currentPrice.replace(',', '.'))
    if (!draft.name.trim() || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(averagePrice) || averagePrice < 0 || !Number.isFinite(currentPrice) || currentPrice < 0) return
    const asset: InvestmentAsset = { id: draft.id || crypto.randomUUID(), name: draft.name.trim(), symbol: draft.symbol.trim().toUpperCase(), type: draft.type, quantity, averagePrice, currentPrice, createdAt: new Date().toISOString() }
    setAssets(current => draft.id ? current.map(item => item.id === draft.id ? { ...asset, createdAt: item.createdAt } : item) : [asset, ...current])
    setDraft(emptyInvestmentDraft()); setEditorOpen(false); notify(draft.id ? 'Investimento aggiornato' : 'Investimento aggiunto')
  }
  function editAsset(asset: InvestmentAsset) { setDraft({ id: asset.id, name: asset.name, symbol: asset.symbol, type: asset.type, quantity: String(asset.quantity), averagePrice: String(asset.averagePrice), currentPrice: String(asset.currentPrice) }); setEditorOpen(true) }
  function deleteAsset(id: string) { if (!window.confirm('Eliminare questo investimento?')) return; setAssets(current => current.filter(asset => asset.id !== id)); notify('Investimento eliminato') }

  return <>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="section-kicker">Portafoglio</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Investimenti</h1><p className="mt-2 text-sm text-slate-500">Monitora valore, rendimento e composizione del tuo portafoglio.</p></div>
      {assets.length > 0 && <button onClick={() => { setDraft(emptyInvestmentDraft()); setEditorOpen(true) }} className="primary-button !w-auto px-4"><span className="flex items-center gap-2"><Plus size={16} />Aggiungi investimento</span></button>}
    </div>
    <div className="grid gap-5 md:grid-cols-3">
      <QuickStat label="Valore portafoglio" value={euro.format(currentValue)} note={`${assets.length} asset`} icon={<TrendingUp size={18} />} tone="accent" />
      <QuickStat label="Capitale investito" value={euro.format(invested)} note="Prezzo medio di carico" icon={<WalletCards size={18} />} tone="neutral" />
      <QuickStat label="Rendimento" value={`${gain >= 0 ? '+' : '−'}${euro.format(Math.abs(gain))}`} note={`${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(1)}% complessivo`} icon={gain >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />} tone={gain >= 0 ? 'positive' : 'negative'} />
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_390px]">
      <Card className="rounded-[30px] p-5 sm:p-6">
        <div><p className="section-kicker">Posizioni</p><h2 className="mt-1 text-xl font-semibold text-white">Il tuo portafoglio</h2></div>
        <div className="mt-5 divide-y divide-white/[0.05]">
          {assets.map(asset => { const value = asset.quantity * asset.currentPrice; const cost = asset.quantity * asset.averagePrice; const assetGain = value - cost; const percent = cost > 0 ? assetGain / cost * 100 : 0; return <div key={asset.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-sm font-bold text-blue-200">{asset.symbol.slice(0, 4) || asset.name.slice(0, 2).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate font-semibold text-white">{asset.name}</p><span className="rounded-full border border-white/[0.07] px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">{typeLabels[asset.type]}</span></div><p className="mt-1 text-xs text-slate-600">{asset.quantity.toLocaleString('it-IT', { maximumFractionDigits: 6 })} quote · PMC {euro.format(asset.averagePrice)}</p></div>
            <div className="sm:text-right"><p className="font-semibold text-white">{euro.format(value)}</p><p className={`mt-1 text-xs font-medium ${assetGain >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{assetGain >= 0 ? '+' : '−'}{euro.format(Math.abs(assetGain))} · {percent >= 0 ? '+' : ''}{percent.toFixed(1)}%</p></div>
            <div className="flex gap-1"><button onClick={() => editAsset(asset)} className="icon-button" title="Modifica"><Pencil size={16} /></button><button onClick={() => deleteAsset(asset.id)} className="icon-button text-rose-300" title="Elimina"><Trash2 size={16} /></button></div>
          </div> })}
          {!assets.length && <div className="rounded-[24px] border border-dashed border-white/[0.09] bg-white/[0.018] px-5 py-10 text-center">
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Plus size={20} /></div>
            <p className="mt-4 text-sm font-semibold text-white">Nessun investimento</p>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">Aggiungi il primo asset per iniziare a monitorare il portafoglio.</p>
            <button onClick={() => { setDraft(emptyInvestmentDraft()); setEditorOpen(true) }} className="primary-button !w-auto mt-5 px-5"><span className="flex items-center gap-2"><Plus size={16} />Aggiungi il primo investimento</span></button>
          </div>}
        </div>
      </Card>
      <Card className="h-fit rounded-[30px] p-5 sm:p-6">
        <p className="section-kicker">Allocazione</p><h2 className="mt-1 text-xl font-semibold text-white">Composizione</h2>
        <div className="mt-5 space-y-4">{allocations.map(asset => { const pct = currentValue > 0 ? asset.value / currentValue * 100 : 0; return <div key={asset.id}><div className="flex items-center justify-between text-xs"><span className="truncate text-slate-300">{asset.symbol || asset.name}</span><span className="text-slate-500">{pct.toFixed(1)}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.055]"><div className="h-full rounded-full bg-blue-400" style={{ width: `${Math.max(2, pct)}%` }} /></div></div> })}{!assets.length && <p className="py-8 text-center text-xs text-slate-600">L’allocazione apparirà dopo il primo inserimento.</p>}</div>
      </Card>
    </div>
    {editorOpen && <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-xl rounded-[30px] p-5 sm:p-6"><div className="flex items-start justify-between"><div><p className="section-kicker">Portafoglio</p><h2 className="mt-1 text-2xl font-semibold text-white">{draft.id ? 'Modifica investimento' : 'Nuovo investimento'}</h2></div><button className="icon-button" onClick={() => setEditorOpen(false)}><X size={20} /></button></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><input className="field" placeholder="Nome asset" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /><input className="field" placeholder="Ticker, es. VWCE" value={draft.symbol} onChange={e => setDraft({ ...draft, symbol: e.target.value })} /><select className="field" value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as InvestmentAsset['type'] })}>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input className="field" inputMode="decimal" placeholder="Quantità" value={draft.quantity} onChange={e => setDraft({ ...draft, quantity: e.target.value })} /><input className="field" inputMode="decimal" placeholder="Prezzo medio di carico" value={draft.averagePrice} onChange={e => setDraft({ ...draft, averagePrice: e.target.value })} /><input className="field" inputMode="decimal" placeholder="Prezzo attuale" value={draft.currentPrice} onChange={e => setDraft({ ...draft, currentPrice: e.target.value })} /></div><p className="mt-3 text-xs leading-5 text-slate-600">Il prezzo attuale è manuale in questa versione. Il collegamento a quotazioni automatiche verrà aggiunto in una versione successiva.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setEditorOpen(false)} className="secondary-button">Annulla</button><button onClick={saveAsset} className="primary-button !w-auto px-5">Salva</button></div></Card></div>}
  </>
}

function recurrenceLabel(frequency: Exclude<RecurrenceFrequency, 'none'>) {
  return frequency === 'weekly' ? 'Ogni settimana' : frequency === 'monthly' ? 'Ogni mese' : 'Ogni anno'
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return value.toISOString().slice(0, 10)
}

function daysBetween(start: string, end: string) {
  return Math.max(0, Math.round((new Date(`${end}T12:00:00`).getTime() - new Date(`${start}T12:00:00`).getTime()) / 86400000))
}

function projectRecurringBetween(rules: RecurringTransaction[], startDate: string, endDate: string): Transaction[] {
  const rows: Transaction[] = []
  for (const rule of rules) {
    let date = rule.next_run_date
    let guard = 0
    while (date <= endDate && guard < 400) {
      if (date >= startDate && (!rule.end_date || date <= rule.end_date)) rows.push({ id: `forecast-${rule.id}-${date}`, user_id: rule.user_id, account_id: rule.account_id, category_id: rule.category_id, kind: rule.kind, amount: rule.amount, description: `${rule.description || 'Movimento ricorrente'} · previsto`, transaction_date: date, created_at: rule.created_at, updated_at: rule.updated_at, recurring_transaction_id: rule.id })
      date = addRecurrenceDate(date, rule.frequency)
      guard += 1
    }
  }
  return rows.sort((a, b) => a.transaction_date.localeCompare(b.transaction_date))
}

function addRecurrenceDate(date: string, frequency: Exclude<RecurrenceFrequency, 'none'>) {
  const value = new Date(`${date}T12:00:00`)
  if (frequency === 'weekly') value.setDate(value.getDate() + 7)
  if (frequency === 'monthly') value.setMonth(value.getMonth() + 1)
  if (frequency === 'yearly') value.setFullYear(value.getFullYear() + 1)
  return value.toISOString().slice(0, 10)
}

function projectRecurringForMonth(rules: RecurringTransaction[], monthKey: string): Transaction[] {
  const monthEnd = new Date(`${monthKey}-01T12:00:00`)
  monthEnd.setMonth(monthEnd.getMonth() + 1)
  monthEnd.setDate(0)
  const endKey = monthEnd.toISOString().slice(0, 10)
  const rows: Transaction[] = []
  for (const rule of rules) {
    let date = rule.next_run_date
    let guard = 0
    while (date <= endKey && guard < 62) {
      if (date.startsWith(monthKey) && (!rule.end_date || date <= rule.end_date)) rows.push({ id: `forecast-${rule.id}-${date}`, user_id: rule.user_id, account_id: rule.account_id, category_id: rule.category_id, kind: rule.kind, amount: rule.amount, description: `${rule.description || 'Movimento ricorrente'} · previsto`, transaction_date: date, created_at: rule.created_at, updated_at: rule.updated_at, recurring_transaction_id: rule.id })
      const value = new Date(`${date}T12:00:00`)
      if (rule.frequency === 'weekly') value.setDate(value.getDate() + 7)
      if (rule.frequency === 'monthly') value.setMonth(value.getMonth() + 1)
      if (rule.frequency === 'yearly') value.setFullYear(value.getFullYear() + 1)
      date = value.toISOString().slice(0, 10)
      guard += 1
    }
  }
  return rows
}


const recurringMerchantAliases: Array<[RegExp, string]> = [
  [/NETFLIX/i, 'Netflix'], [/SPOTIFY/i, 'Spotify'], [/DISNEY/i, 'Disney+'], [/AMAZON\s*PRIME|PRIME VIDEO/i, 'Amazon Prime'],
  [/APPLE(?:\.COM\/BILL| ONE| ICLOUD)?/i, 'Apple'], [/GOOGLE ONE/i, 'Google One'], [/YOUTUBE/i, 'YouTube Premium'],
  [/CHATGPT|OPENAI/i, 'ChatGPT'], [/ADOBE/i, 'Adobe'], [/MICROSOFT|OFFICE 365/i, 'Microsoft 365'], [/DROPBOX/i, 'Dropbox'],
  [/DAZN/i, 'DAZN'], [/SKY/i, 'Sky'], [/NOWTV|NOW TV/i, 'NOW'], [/GYM|PALESTRA|FITNESS/i, 'Palestra'],
  [/TIM\b/i, 'TIM'], [/VODAFONE/i, 'Vodafone'], [/WINDTRE|WIND TRE/i, 'WindTre'], [/ILIAD/i, 'Iliad'],
]

function normalizedRecurringMerchant(description: string) {
  const source = description.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const alias = recurringMerchantAliases.find(([pattern]) => pattern.test(source))
  if (alias) return { key: alias[1].toUpperCase(), name: alias[1], subscription: true }
  const cleaned = source
    .replace(/\b(PAGAMENTO|CARTA|POS|ADDEBITO|SEPA|SDD|DIRECT DEBIT|RID|ONLINE|CONTACTLESS|N\.?\s*\d+|REF\.?\s*[A-Z0-9-]+)\b/g, ' ')
    .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{10,}\b/g, ' ')
    .replace(/\b\d{3,}\b/g, ' ')
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const words = cleaned.split(' ').filter(word => word.length > 2).slice(0, 3)
  const key = words.join(' ')
  const name = words.map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ')
  return { key, name: name || description.trim(), subscription: false }
}

function addDaysToDate(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + days)
  return value.toISOString().slice(0, 10)
}

function detectRecurringPayments(transactions: Transaction[], accountMap: Record<string, Account>, categoryMap: Record<string, Category>): DetectedRecurringPayment[] {
  const groups = new Map<string, Transaction[]>()
  for (const transaction of transactions) {
    if (transaction.kind !== 'expense' || !transaction.description || Number(transaction.amount) <= 0) continue
    const merchant = normalizedRecurringMerchant(transaction.description)
    if (!merchant.key || merchant.key.length < 3) continue
    const currency = accountMap[transaction.account_id]?.currency || 'EUR'
    const key = `${merchant.key}::${currency}`
    groups.set(key, [...(groups.get(key) || []), transaction])
  }
  const candidates: DetectedRecurringPayment[] = []
  for (const [groupKey, rows] of groups) {
    if (rows.length < 2) continue
    const sorted = [...rows].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date))
    const amounts = sorted.map(row => Number(row.amount))
    const average = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length
    const amountVariation = Math.max(...amounts.map(amount => Math.abs(amount - average) / Math.max(average, 0.01)))
    if (amountVariation > 0.22) continue
    const intervals = sorted.slice(1).map((row, index) => Math.round((new Date(`${row.transaction_date}T12:00:00`).getTime() - new Date(`${sorted[index].transaction_date}T12:00:00`).getTime()) / 86400000))
    const averageInterval = intervals.reduce((sum, value) => sum + value, 0) / intervals.length
    let frequency: DetectedRecurringPayment['frequency'] | null = null
    let expectedDays = 0
    if (averageInterval >= 5 && averageInterval <= 10) { frequency = 'weekly'; expectedDays = 7 }
    else if (averageInterval >= 20 && averageInterval <= 40) { frequency = 'monthly'; expectedDays = 30 }
    else if (averageInterval >= 330 && averageInterval <= 400) { frequency = 'yearly'; expectedDays = 365 }
    if (!frequency) continue
    const intervalVariation = Math.max(...intervals.map(value => Math.abs(value - expectedDays) / expectedDays))
    if (intervalVariation > (frequency === 'monthly' ? 0.35 : 0.22)) continue
    const merchant = normalizedRecurringMerchant(sorted[sorted.length - 1].description || '')
    const last = sorted[sorted.length - 1]
    const confidence = Math.max(55, Math.min(99, Math.round(100 - amountVariation * 100 - intervalVariation * 35 + Math.min(rows.length, 5) * 2)))
    candidates.push({
      id: groupKey,
      merchant: merchant.key,
      displayName: merchant.name,
      amount: Number(average.toFixed(2)),
      currency: accountMap[last.account_id]?.currency || 'EUR',
      frequency,
      lastDate: last.transaction_date,
      nextDate: addDaysToDate(last.transaction_date, expectedDays),
      occurrences: rows.length,
      categoryName: last.category_id ? categoryMap[last.category_id]?.name || 'Senza categoria' : 'Senza categoria',
      confidence,
      isSubscription: merchant.subscription,
    })
  }
  return candidates.sort((a, b) => a.nextDate.localeCompare(b.nextDate))
}

function RecurringCenterView({ transactions, recurringTransactions, accountMap, categoryMap, userId, onCreatePlanned, onOpenMovements, onDeleteRecurring }: { transactions: Transaction[]; recurringTransactions: RecurringTransaction[]; accountMap: Record<string, Account>; categoryMap: Record<string, Category>; userId: string; onCreatePlanned: () => void; onOpenMovements: (merchant: string) => void; onDeleteRecurring: (id: string) => void }) {
  const [tab, setTab] = useState<'planned' | 'detected'>('planned')
  const storageKey = `velior-ignored-recurring-${userId}`
  const [ignored, setIgnored] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(storageKey) || '[]') } catch { return [] } })
  const detected = useMemo(() => detectRecurringPayments(transactions, accountMap, categoryMap).filter(item => !ignored.includes(item.id)), [transactions, accountMap, categoryMap, ignored])
  const plannedMonthly = recurringTransactions.reduce((sum, rule) => sum + (rule.kind === 'expense' ? Number(rule.amount) * (rule.frequency === 'weekly' ? 52 / 12 : rule.frequency === 'yearly' ? 1 / 12 : 1) : 0), 0)
  const detectedMonthly = detected.reduce((sum, item) => sum + item.amount * (item.frequency === 'weekly' ? 52 / 12 : item.frequency === 'yearly' ? 1 / 12 : 1), 0)
  const subscriptionCount = detected.filter(item => item.isSubscription).length
  function ignore(item: DetectedRecurringPayment) {
    const next = [...ignored, item.id]
    setIgnored(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }
  return <>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="section-kicker">Pianificazione e controllo</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Ricorrenti</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">In un solo posto trovi i movimenti programmati da te e i pagamenti che Velior riconosce dai movimenti già registrati.</p></div>
      <button type="button" onClick={onCreatePlanned} className="primary-button !w-auto self-start px-4 sm:self-auto"><Plus size={16}/>Nuovo pianificato</button>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      <QuickStat label="Pianificati attivi" value={String(recurringTransactions.length)} note={`${formatMoney(plannedMonthly, 'EUR')} al mese in uscite`} icon={<RotateCcw size={18}/>} tone="accent" />
      <QuickStat label="Rilevati" value={String(detected.length)} note={`${formatMoney(detectedMonthly, 'EUR')} mensili stimati`} icon={<Sparkles size={18}/>} tone="neutral" />
      <QuickStat label="Abbonamenti" value={String(subscriptionCount)} note="Servizi riconosciuti automaticamente" icon={<BellRing size={18}/>} tone="positive" />
    </div>
    <Card className="mt-5 rounded-[30px] p-4 sm:p-6">
      <div className="flex gap-1 rounded-2xl border border-white/[0.06] bg-black/10 p-1">
        <button type="button" onClick={() => setTab('planned')} className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === 'planned' ? 'bg-blue-400/12 text-blue-200' : 'text-slate-500 hover:text-slate-200'}`}>Pianificati <span className="ml-1 text-xs opacity-60">{recurringTransactions.length}</span></button>
        <button type="button" onClick={() => setTab('detected')} className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === 'detected' ? 'bg-blue-400/12 text-blue-200' : 'text-slate-500 hover:text-slate-200'}`}>Rilevati automaticamente <span className="ml-1 text-xs opacity-60">{detected.length}</span></button>
      </div>
      {tab === 'planned' ? <div className="mt-5 divide-y divide-white/[0.05]">
        {recurringTransactions.map(rule => <div key={rule.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><RotateCcw size={19}/></div>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-white">{rule.description || categoryMap[rule.category_id || '']?.name || 'Movimento ricorrente'}</p><span className="rounded-full border border-white/[0.07] px-2 py-0.5 text-[10px] text-slate-500">{rule.kind === 'income' ? 'Entrata' : 'Uscita'}</span></div><p className="mt-1 text-xs text-slate-500">{recurrenceLabel(rule.frequency)} · prossimo {dateFormatter.format(new Date(`${rule.next_run_date}T12:00:00`))} · {accountMap[rule.account_id]?.name || 'Conto'}</p></div>
          <p className={`text-sm font-semibold ${rule.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{rule.kind === 'income' ? '+' : '−'}{formatMoney(Number(rule.amount), accountMap[rule.account_id]?.currency || 'EUR')}</p>
          <button type="button" onClick={() => void onDeleteRecurring(rule.id)} className="icon-button self-start text-rose-300 sm:self-auto" aria-label="Disattiva ricorrenza"><Trash2 size={16}/></button>
        </div>)}
        {!recurringTransactions.length && <button type="button" onClick={onCreatePlanned} className="group w-full rounded-[24px] border border-dashed border-white/[0.09] bg-white/[0.018] px-5 py-10 text-center transition hover:border-blue-400/35 hover:bg-blue-400/[0.04] hover:shadow-[0_18px_50px_rgba(59,130,246,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-blue-400/10 text-blue-300 transition group-hover:scale-105 group-hover:bg-blue-400/15"><Plus size={20} /></span>
          <span className="mt-4 block text-sm font-semibold text-white">Nessun movimento pianificato</span>
          <span className="mx-auto mt-2 block max-w-sm text-xs leading-5 text-slate-500">Clicca qui per creare il tuo primo movimento ricorrente.</span>
        </button>}
      </div> : <div className="mt-5 divide-y divide-white/[0.05]">
        {detected.map(item => <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-300">{item.isSubscription ? <BellRing size={19}/> : <Sparkles size={19}/>}</div>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-white">{item.displayName}</p>{item.isSubscription && <span className="rounded-full bg-violet-400/10 px-2 py-0.5 text-[10px] font-medium text-violet-200">Abbonamento</span>}<span className="rounded-full border border-white/[0.07] px-2 py-0.5 text-[10px] text-slate-500">Affidabilità {item.confidence}%</span></div><p className="mt-1 text-xs text-slate-500">{recurrenceLabel(item.frequency)} · {item.occurrences} addebiti · prossimo stimato {dateFormatter.format(new Date(`${item.nextDate}T12:00:00`))}</p><p className="mt-1 text-[11px] text-slate-600">Categoria: {item.categoryName}</p></div>
          <p className="text-sm font-semibold text-rose-300">−{formatMoney(item.amount, item.currency)}</p>
          <div className="flex gap-1"><button type="button" onClick={() => onOpenMovements(item.displayName)} className="secondary-button !w-auto px-3 py-2 text-xs">Movimenti</button><button type="button" onClick={() => ignore(item)} className="icon-button" aria-label="Ignora rilevamento" title="Non è ricorrente"><X size={16}/></button></div>
        </div>)}
        {!detected.length && <EmptyState title="Nessun pagamento ricorrente rilevato" description="Velior li riconoscerà automaticamente quando troverà almeno due addebiti simili con una cadenza regolare." />}
      </div>}
    </Card>
    <p className="mt-4 text-xs leading-5 text-slate-600">I rilevamenti automatici sono stime basate su descrizione, importo e intervallo tra i movimenti. Nessun pagamento viene creato o modificato automaticamente.</p>
  </>
}

function MovementsView(props: any) {
  const { transactions, accounts, categories, accountMap, categoryMap, period, setPeriod, kindFilter, setKindFilter, accountFilter, setAccountFilter, categoryFilter, setCategoryFilter, accountName, setAccountName, accountType, setAccountType, openingBalance, setOpeningBalance, addAccount, draft, setDraft, saveTransaction, saving, setEditing, deleteTransaction, onOpenRules } = props
  return <>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="section-kicker">Gestione</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Movimenti</h1><p className="mt-2 text-sm text-slate-500">Cerca, filtra, modifica e registra entrate e uscite.</p></div><button type="button" onClick={onOpenRules} className="secondary-button !w-auto self-start px-4 sm:self-auto"><WandSparkles size={16}/>Regole automatiche</button></div>
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <Card className="rounded-[28px] p-5 sm:p-6">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select className="filter-field" value={period} onChange={e => setPeriod(e.target.value)}><option value="all">Ogni periodo</option><option value="month">Questo mese</option><option value="week">Ultimi 7 giorni</option><option value="today">Oggi</option></select>
          <select className="filter-field" value={kindFilter} onChange={e => setKindFilter(e.target.value)}><option value="all">Entrate e uscite</option><option value="income">Entrate</option><option value="expense">Uscite</option></select>
          <select className="filter-field" value={accountFilter} onChange={e => setAccountFilter(e.target.value)}><option value="all">Tutti i conti</option>{accounts.map((a: Account) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <select className="filter-field" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">Tutte le categorie</option><option value="uncategorized">• Senza categoria</option>{categories.map((c: Category) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
        </div>
        <div className="mt-5 divide-y divide-white/[0.045]">
          {transactions.map((t: Transaction) => { const category = t.category_id ? categoryMap[t.category_id] : undefined; return <TransactionItem key={t.id} icon={category?.icon || (t.kind === 'income' ? '↓' : '↑')} title={t.description || category?.name || 'Movimento'} category={category?.name || 'Senza categoria'} account={accountMap[t.account_id]?.name || 'Conto'} date={dateFormatter.format(new Date(`${t.transaction_date}T12:00:00`))} amount={formatMoney(Number(t.amount), accountMap[t.account_id]?.currency || 'EUR')} kind={t.kind} onEdit={() => setEditing({ id: t.id, account_id: t.account_id, currency: accountMap[t.account_id]?.currency || 'EUR', kind: t.kind, amount: String(t.amount), category_id: t.category_id || '', description: t.description || '', transaction_date: t.transaction_date, recurrence: 'none', recurrence_end: '' })} onDelete={() => void deleteTransaction(t.id)} /> })}
          {!transactions.length && <EmptyState title="Nessun movimento trovato" description="Prova a cambiare i filtri oppure registra un nuovo movimento dal pannello a destra." />}
        </div>
      </Card>
      <div className="space-y-5">
        <Card className="rounded-[28px]"><div className="flex items-center gap-2"><Plus size={18} className="text-blue-300" /><h2 className="font-semibold text-white">Nuovo movimento</h2></div><TransactionFields value={draft} accounts={accounts} categories={categories.filter((c: Category) => c.kind === draft.kind)} onChange={setDraft} /><button disabled={saving} onClick={() => void saveTransaction(draft)} className="primary-button mt-4">Registra movimento</button></Card>
      </div>
    </div>
  </>
}

function TransactionFields({ value, accounts, categories, onChange }: { value: TxDraft; accounts: Account[]; categories: Category[]; onChange: (value: TxDraft) => void }) {
  return <div className="mt-4 grid gap-3 sm:grid-cols-2"><select className="field" value={value.account_id} onChange={e => { const account = accounts.find(a => a.id === e.target.value); onChange({ ...value, account_id: e.target.value, currency: account?.currency || value.currency || 'EUR' }) }}><option value="">Seleziona conto</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name} · {a.currency}</option>)}</select><select className="field" value={value.kind} onChange={e => onChange({ ...value, kind: e.target.value as TransactionKind, category_id: '' })}><option value="expense">Uscita</option><option value="income">Entrata</option></select><input className="field" inputMode="decimal" placeholder="Importo" value={value.amount} onChange={e => onChange({ ...value, amount: e.target.value })} /><div className="field flex items-center text-slate-500" aria-label="Valuta collegata al conto">{accounts.find(a => a.id === value.account_id)?.currency || 'EUR'} · {currencyLabels[(accounts.find(a => a.id === value.account_id)?.currency || 'EUR') as CurrencyCode]}</div><input className="field" type="date" value={value.transaction_date} onChange={e => onChange({ ...value, transaction_date: e.target.value })} /><select className="field" value={value.category_id} onChange={e => onChange({ ...value, category_id: e.target.value })}><option value="">Senza categoria</option>{categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select><input className="field" placeholder="Descrizione" value={value.description} onChange={e => onChange({ ...value, description: e.target.value })} />{!value.id && <><select className="field" value={value.recurrence} onChange={e => onChange({ ...value, recurrence: e.target.value as RecurrenceFrequency })}><option value="none">Non ripetere</option><option value="weekly">Ogni settimana</option><option value="monthly">Ogni mese</option><option value="yearly">Ogni anno</option></select>{value.recurrence !== 'none' && <label className="space-y-1"><span className="block px-1 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">Fine ricorrenza (opzionale)</span><input className="field" type="date" min={value.transaction_date} value={value.recurrence_end} onChange={e => onChange({ ...value, recurrence_end: e.target.value })} aria-label="Data fine ricorrenza opzionale" /></label>} {value.recurrence !== 'none' && <p className="sm:col-span-2 text-[11px] leading-5 text-slate-500">La prima data è la prima scadenza. Lascia vuota la fine ricorrenza per continuare anche nei mesi futuri.</p>}</>}</div>
}
