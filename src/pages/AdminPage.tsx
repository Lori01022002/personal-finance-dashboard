import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  Activity,
  ArrowLeft,
  Bug,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Inbox,
  Lightbulb,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  WalletCards,
  XCircle,
  MailCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Card } from '../components/Card'

type AdminOverview = {
  total_users: number
  new_users_7d: number
  new_users_30d: number
  active_users_30d: number
  total_accounts: number
  total_transactions: number
  recurring_transactions: number
}

type AdminUserRow = {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
  created_at: string
  last_sign_in_at: string | null
}

type Ticket = {
  id: string
  ticket_number: number
  user_id: string
  user_email: string
  kind: 'support' | 'bug' | 'feedback'
  subject: string
  message: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high'
  attachment_path: string | null
  technical_info: Record<string, string> | null
  created_at: string
  updated_at: string
  resolved_at: string | null
}

type PrivacyRequest = {
  id: string
  user_id: string
  user_email: string | null
  first_name: string | null
  last_name: string | null
  request_type: 'access' | 'portability' | 'rectification' | 'restriction' | 'deletion'
  status: 'submitted' | 'processing' | 'completed' | 'rejected'
  admin_note: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
  workflow_steps: Record<string, boolean> | null
  archive_generated_at: string | null
  delivery_sent_at: string | null
  request_details: Record<string, unknown> | null
  resolution_details: Record<string, unknown> | null
  birth_year: number | null
  processing_restricted: boolean
  restriction_applied_at: string | null
}

type AdminTab = 'overview' | 'tickets' | 'privacy'

const emptyOverview: AdminOverview = {
  total_users: 0,
  new_users_7d: 0,
  new_users_30d: 0,
  active_users_30d: 0,
  total_accounts: 0,
  total_transactions: 0,
  recurring_transactions: 0,
}

const dateTime = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' })
const statusLabels = { open: 'Aperto', in_progress: 'In lavorazione', resolved: 'Risolto', closed: 'Chiuso' } as const
const kindLabels = { support: 'Supporto', bug: 'Bug', feedback: 'Suggerimento' } as const
const priorityLabels = { low: 'Bassa', medium: 'Media', high: 'Alta' } as const
const privacyTypeLabels = {
  access: 'Accesso ai dati',
  portability: 'Portabilità',
  rectification: 'Rettifica',
  restriction: 'Limitazione',
  deletion: 'Cancellazione',
} as const
const privacyStatusLabels = {
  submitted: 'Inviata',
  processing: 'In lavorazione',
  completed: 'Completata',
  rejected: 'Rifiutata',
} as const

const privacyWorkflowSteps: Record<PrivacyRequest['request_type'], Array<{ key: string; label: string }>> = {
  access: [
    { key: 'identity_verified', label: 'Identità verificata' },
    { key: 'data_collected', label: 'Dati raccolti e controllati' },
    { key: 'response_prepared', label: 'Risposta preparata' },
    { key: 'response_sent', label: 'Riscontro preparato per la consegna' },
  ],
  portability: [
    { key: 'identity_verified', label: 'Identità verificata' },
    { key: 'archive_generated', label: 'Archivio GDPR generato' },
    { key: 'archive_verified', label: 'Archivio controllato' },
    { key: 'delivery_sent', label: 'Link o file inviato all’utente' },
  ],
  rectification: [
    { key: 'identity_verified', label: 'Identità verificata' },
    { key: 'request_details_verified', label: 'Dati da rettificare verificati' },
    { key: 'data_updated', label: 'Rettifica eseguita' },
    { key: 'confirmation_sent', label: 'Conferma preparata per la consegna' },
  ],
  restriction: [
    { key: 'identity_verified', label: 'Identità verificata' },
    { key: 'scope_verified', label: 'Ambito della limitazione verificato' },
    { key: 'processing_restricted', label: 'Trattamento limitato' },
    { key: 'confirmation_sent', label: 'Conferma preparata per la consegna' },
  ],
  deletion: [
    { key: 'identity_verified', label: 'Identità verificata' },
    { key: 'data_inventory_checked', label: 'Dati e servizi collegati controllati' },
    { key: 'database_deleted', label: 'Dati applicativi eliminati' },
    { key: 'storage_deleted', label: 'File nello Storage eliminati' },
    { key: 'auth_deleted', label: 'Account Auth eliminato' },
    { key: 'confirmation_sent', label: 'Conferma finale inviata' },
  ],
}

type GdprExportPayload = {
  generated_at: string
  request_id: string
  user: Record<string, unknown>
  profile: Record<string, unknown> | null
  accounts: Array<Record<string, unknown>>
  categories: Array<Record<string, unknown>>
  transactions: Array<Record<string, unknown>>
  recurring_transactions: Array<Record<string, unknown>>
  categorization_rules: Array<Record<string, unknown>>
  privacy_consents: Array<Record<string, unknown>>
  privacy_requests: Array<Record<string, unknown>>
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}

function createStoredZip(files: Array<{ name: string; content: string }>) {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let offset = 0
  const write16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true)
  const write32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true)

  for (const file of files) {
    const name = encoder.encode(file.name)
    const data = encoder.encode(file.content)
    const checksum = crc32(data)
    const local = new Uint8Array(30 + name.length + data.length)
    const lv = new DataView(local.buffer)
    write32(lv, 0, 0x04034b50); write16(lv, 4, 20); write16(lv, 6, 0x0800); write16(lv, 8, 0)
    write16(lv, 10, 0); write16(lv, 12, 0); write32(lv, 14, checksum); write32(lv, 18, data.length); write32(lv, 22, data.length)
    write16(lv, 26, name.length); write16(lv, 28, 0); local.set(name, 30); local.set(data, 30 + name.length)
    localParts.push(local)

    const central = new Uint8Array(46 + name.length)
    const cv = new DataView(central.buffer)
    write32(cv, 0, 0x02014b50); write16(cv, 4, 20); write16(cv, 6, 20); write16(cv, 8, 0x0800); write16(cv, 10, 0)
    write16(cv, 12, 0); write16(cv, 14, 0); write32(cv, 16, checksum); write32(cv, 20, data.length); write32(cv, 24, data.length)
    write16(cv, 28, name.length); write16(cv, 30, 0); write16(cv, 32, 0); write16(cv, 34, 0); write16(cv, 36, 0)
    write32(cv, 38, 0); write32(cv, 42, offset); central.set(name, 46)
    centralParts.push(central)
    offset += local.length
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  write32(ev, 0, 0x06054b50); write16(ev, 4, 0); write16(ev, 6, 0); write16(ev, 8, files.length); write16(ev, 10, files.length)
  write32(ev, 12, centralSize); write32(ev, 16, offset); write16(ev, 20, 0)
  const parts = [...localParts, ...centralParts, end]
  const totalSize = parts.reduce((sum, part) => sum + part.length, 0)
  const output = new Uint8Array(totalSize)
  let cursor = 0
  for (const part of parts) { output.set(part, cursor); cursor += part.length }
  return new Blob([output.buffer], { type: 'application/zip' })
}

function csvFromRows(rows: Array<Record<string, unknown>>) {
  if (!rows.length) return ''
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))))
  const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
  return [headers.map(escape).join(';'), ...rows.map((row) => headers.map((key) => escape(row[key])).join(';'))].join('\n')
}

export function AdminPage({ user }: { user: User }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [overview, setOverview] = useState<AdminOverview>(emptyOverview)
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [savingPrivacy, setSavingPrivacy] = useState(false)
  const [completingPortability, setCompletingPortability] = useState(false)
  const [completingPrivacyAction, setCompletingPrivacyAction] = useState(false)
  const [rectificationFirstName, setRectificationFirstName] = useState('')
  const [rectificationLastName, setRectificationLastName] = useState('')
  const [rectificationBirthYear, setRectificationBirthYear] = useState('')
  const [restrictionReason, setRestrictionReason] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState<AdminTab>('overview')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [kindFilter, setKindFilter] = useState('all')
  const [selected, setSelected] = useState<Ticket | null>(null)
  const [privacyQuery, setPrivacyQuery] = useState('')
  const [privacyStatusFilter, setPrivacyStatusFilter] = useState('all')
  const [privacyTypeFilter, setPrivacyTypeFilter] = useState('all')
  const [selectedPrivacy, setSelectedPrivacy] = useState<PrivacyRequest | null>(null)
  const [privacyNote, setPrivacyNote] = useState('')

  async function loadAdminData() {
    setLoading(true)
    setError('')
    const role = await supabase.rpc('is_velior_admin')
    if (role.error) {
      setAuthorized(false)
      setError('Installa prima gli script SQL amministratore su Supabase.')
      setLoading(false)
      return
    }
    if (!role.data) {
      setAuthorized(false)
      setLoading(false)
      return
    }

    setAuthorized(true)
    const [o, u, t, p] = await Promise.all([
      supabase.rpc('admin_get_overview'),
      supabase.rpc('admin_get_users', { result_limit: 100 }),
      supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.rpc('admin_get_privacy_requests', { result_limit: 500 }),
    ])

    const firstError = o.error || u.error || t.error || p.error
    if (firstError) {
      setError(firstError.message || 'Errore di caricamento.')
    } else {
      setOverview((o.data || emptyOverview) as AdminOverview)
      setUsers((u.data || []) as AdminUserRow[])
      setTickets((t.data || []) as Ticket[])
      setPrivacyRequests((p.data || []) as PrivacyRequest[])
    }
    setLoading(false)
  }

  useEffect(() => { void loadAdminData() }, [])

  useEffect(() => {
    setPrivacyNote(selectedPrivacy?.admin_note || '')
  }, [selectedPrivacy?.id, selectedPrivacy?.admin_note])

  useEffect(() => {
    if (!selectedPrivacy) return
    const details = selectedPrivacy.request_details || {}
    setRectificationFirstName(String(details.first_name ?? selectedPrivacy.first_name ?? ''))
    setRectificationLastName(String(details.last_name ?? selectedPrivacy.last_name ?? ''))
    setRectificationBirthYear(String(details.birth_year ?? selectedPrivacy.birth_year ?? ''))
    setRestrictionReason(String(details.reason ?? ''))
  }, [selectedPrivacy?.id])

  const filtered = useMemo(
    () => tickets.filter((ticket) =>
      (statusFilter === 'all' || ticket.status === statusFilter)
      && (kindFilter === 'all' || ticket.kind === kindFilter)
      && `${ticket.ticket_number} ${ticket.user_email} ${ticket.subject} ${ticket.message}`.toLowerCase().includes(query.toLowerCase()),
    ),
    [tickets, query, statusFilter, kindFilter],
  )

  const filteredPrivacy = useMemo(
    () => privacyRequests.filter((request) => {
      const name = [request.first_name, request.last_name].filter(Boolean).join(' ')
      return (privacyStatusFilter === 'all' || request.status === privacyStatusFilter)
        && (privacyTypeFilter === 'all' || request.request_type === privacyTypeFilter)
        && `${request.user_email || ''} ${name} ${privacyTypeLabels[request.request_type]} ${request.admin_note || ''}`
          .toLowerCase()
          .includes(privacyQuery.toLowerCase())
    }),
    [privacyRequests, privacyQuery, privacyStatusFilter, privacyTypeFilter],
  )

  const openCount = tickets.filter((ticket) => ticket.status === 'open' || ticket.status === 'in_progress').length
  const bugCount = tickets.filter((ticket) => ticket.kind === 'bug' && ticket.status !== 'resolved' && ticket.status !== 'closed').length
  const pendingPrivacyCount = privacyRequests.filter((request) => request.status === 'submitted' || request.status === 'processing').length

  async function updateTicket(ticket: Ticket, status: Ticket['status']) {
    const payload: { status: Ticket['status']; resolved_at?: string | null } = { status }
    payload.resolved_at = status === 'resolved' || status === 'closed' ? new Date().toISOString() : null
    const result = await supabase.from('support_tickets').update(payload).eq('id', ticket.id).select('*').single()
    if (result.error) return window.alert(result.error.message)
    const next = result.data as Ticket
    setTickets((items) => items.map((item) => item.id === next.id ? next : item))
    setSelected(next)
  }

  async function updatePrivacyRequest(request: PrivacyRequest, status: PrivacyRequest['status']) {
    if (status === 'completed') {
      const steps = privacyWorkflowSteps[request.request_type]
      const missing = steps.filter((step) => !(request.workflow_steps || {})[step.key])
      if (missing.length) {
        window.alert(`Completa prima la checklist: ${missing.map((step) => step.label).join(', ')}`)
        return
      }
    }
    setSavingPrivacy(true)
    const payload = {
      status,
      admin_note: privacyNote.trim() || null,
      completed_at: status === 'completed' || status === 'rejected' ? new Date().toISOString() : null,
    }
    const result = await supabase
      .from('privacy_requests')
      .update(payload)
      .eq('id', request.id)
      .select('id,user_id,request_type,status,admin_note,created_at,updated_at,completed_at,workflow_steps,archive_generated_at,delivery_sent_at,request_details,resolution_details')
      .single()
    setSavingPrivacy(false)
    if (result.error) return window.alert(result.error.message)
    const next: PrivacyRequest = {
      ...request,
      ...result.data,
      user_email: request.user_email,
      first_name: request.first_name,
      last_name: request.last_name,
    }
    setPrivacyRequests((items) => items.map((item) => item.id === next.id ? next : item))
    setSelectedPrivacy(next)
  }

  async function savePrivacyNote(request: PrivacyRequest) {
    setSavingPrivacy(true)
    const result = await supabase
      .from('privacy_requests')
      .update({ admin_note: privacyNote.trim() || null })
      .eq('id', request.id)
      .select('id,user_id,request_type,status,admin_note,created_at,updated_at,completed_at,workflow_steps,archive_generated_at,delivery_sent_at,request_details,resolution_details')
      .single()
    setSavingPrivacy(false)
    if (result.error) return window.alert(result.error.message)
    const next: PrivacyRequest = { ...request, ...result.data }
    setPrivacyRequests((items) => items.map((item) => item.id === next.id ? next : item))
    setSelectedPrivacy(next)
  }

  async function togglePrivacyWorkflowStep(request: PrivacyRequest, key: string) {
    const nextSteps = { ...(request.workflow_steps || {}), [key]: !(request.workflow_steps || {})[key] }
    setSavingPrivacy(true)
    const result = await supabase
      .from('privacy_requests')
      .update({ workflow_steps: nextSteps })
      .eq('id', request.id)
      .select('id,user_id,request_type,status,admin_note,created_at,updated_at,completed_at,workflow_steps,archive_generated_at,delivery_sent_at,request_details,resolution_details')
      .single()
    setSavingPrivacy(false)
    if (result.error) return window.alert(result.error.message)
    const next: PrivacyRequest = { ...request, ...result.data }
    setPrivacyRequests((items) => items.map((item) => item.id === next.id ? next : item))
    setSelectedPrivacy(next)
  }

  function downloadGdprArchive(payload: GdprExportPayload, prefix: 'accesso' | 'portabilita') {
    const files = [
      { name: 'LEGGIMI.txt', content: `Riscontro GDPR Velior\nGenerato: ${payload.generated_at}\nRichiesta: ${payload.request_id}\nTipo: ${prefix}\n\nL'archivio contiene una copia leggibile dei dati personali associati all'account.\n` },
      { name: 'dati-completi.json', content: JSON.stringify(payload, null, 2) },
      { name: 'profilo.json', content: JSON.stringify({ user: payload.user, profile: payload.profile }, null, 2) },
      { name: 'conti.csv', content: csvFromRows(payload.accounts) },
      { name: 'categorie.csv', content: csvFromRows(payload.categories) },
      { name: 'movimenti.csv', content: csvFromRows(payload.transactions) },
      { name: 'movimenti-ricorrenti.csv', content: csvFromRows(payload.recurring_transactions) },
      { name: 'regole-categorizzazione.csv', content: csvFromRows(payload.categorization_rules) },
      { name: 'consensi-privacy.csv', content: csvFromRows(payload.privacy_consents) },
      { name: 'richieste-privacy.csv', content: csvFromRows(payload.privacy_requests) },
    ]
    const blob = createStoredZip(files)
    const email = String(payload.user.email || 'utente').replace(/[^a-z0-9._-]+/gi, '_')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `velior-${prefix}-${email}-${new Date().toISOString().slice(0, 10)}.zip`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  async function completeAccessRequest(request: PrivacyRequest) {
    if (request.request_type !== 'access') return
    if (!window.confirm('Generare il pacchetto di accesso ai dati e completare la richiesta?')) return
    setCompletingPrivacyAction(true)
    const exportResult = await supabase.rpc('admin_generate_gdpr_export', { target_request_id: request.id })
    if (exportResult.error) {
      setCompletingPrivacyAction(false)
      return window.alert(exportResult.error.message)
    }
    downloadGdprArchive(exportResult.data as GdprExportPayload, 'accesso')
    const result = await supabase.rpc('admin_complete_gdpr_request', { target_request_id: request.id, action_payload: {} })
    setCompletingPrivacyAction(false)
    if (result.error) return window.alert(result.error.message)
    await loadAdminData()
    window.alert('Pacchetto generato e richiesta di accesso completata. Ora puoi inviare manualmente lo ZIP all’utente.')
  }

  async function completeRectificationRequest(request: PrivacyRequest) {
    if (request.request_type !== 'rectification') return
    const year = rectificationBirthYear.trim() ? Number(rectificationBirthYear) : null
    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear())) {
      return window.alert('Inserisci un anno di nascita valido.')
    }
    if (!rectificationFirstName.trim() && !rectificationLastName.trim() && year === null) {
      return window.alert('Inserisci almeno un dato da rettificare.')
    }
    if (!window.confirm('Applicare i dati indicati al profilo dell’utente e completare la richiesta?')) return
    setCompletingPrivacyAction(true)
    const result = await supabase.rpc('admin_complete_gdpr_request', {
      target_request_id: request.id,
      action_payload: {
        first_name: rectificationFirstName.trim(),
        last_name: rectificationLastName.trim(),
        birth_year: year,
      },
    })
    setCompletingPrivacyAction(false)
    if (result.error) return window.alert(result.error.message)
    await loadAdminData()
    window.alert('Rettifica applicata e registrata correttamente.')
  }

  async function completeRestrictionRequest(request: PrivacyRequest) {
    if (request.request_type !== 'restriction') return
    if (!window.confirm('Limitare il trattamento opzionale dei dati per questo utente e completare la richiesta?')) return
    setCompletingPrivacyAction(true)
    const result = await supabase.rpc('admin_complete_gdpr_request', {
      target_request_id: request.id,
      action_payload: { reason: restrictionReason.trim() || null },
    })
    setCompletingPrivacyAction(false)
    if (result.error) return window.alert(result.error.message)
    await loadAdminData()
    window.alert('Limitazione applicata e richiesta completata.')
  }

  async function completePortabilityRequest(request: PrivacyRequest) {
    if (request.request_type !== 'portability') return
    if (!request.user_email) {
      window.alert('L’indirizzo email dell’utente non è disponibile.')
      return
    }
    const confirmed = window.confirm(`Generare lo ZIP, inviarlo a ${request.user_email} e completare la richiesta?`)
    if (!confirmed) return

    setCompletingPortability(true)
    setError('')
    const { data, error: functionError } = await supabase.functions.invoke('complete-gdpr-portability', {
      body: { requestId: request.id },
    })
    setCompletingPortability(false)

    if (functionError || !data?.ok) {
      const message = data?.error || functionError?.message || 'Invio non riuscito'
      window.alert(message.includes('Failed to send a request')
        ? 'La Edge Function non è ancora stata pubblicata su Supabase. Segui le istruzioni incluse nello ZIP.'
        : message)
      return
    }

    const next: PrivacyRequest = { ...request, ...data.request }
    setPrivacyRequests((items) => items.map((item) => item.id === next.id ? next : item))
    setSelectedPrivacy(next)
    window.alert(`ZIP inviato a ${request.user_email}. La richiesta è stata completata.`)
  }

  async function openAttachment(ticket: Ticket) {
    if (!ticket.attachment_path) return
    const result = await supabase.storage.from('ticket-attachments').createSignedUrl(ticket.attachment_path, 60)
    if (result.error) return window.alert(result.error.message)
    window.open(result.data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  if (loading && authorized === null) {
    return <div className="grid min-h-screen place-items-center bg-[#070b16] text-slate-300">Verifica accesso amministratore…</div>
  }

  if (authorized === false) {
    return <div className="grid min-h-screen place-items-center bg-[#070b16] px-5 text-slate-100"><Card className="w-full max-w-lg p-8 text-center"><ShieldCheck className="mx-auto h-12 w-12 text-rose-300"/><h1 className="mt-5 text-2xl font-semibold">Accesso non autorizzato</h1><p className="mt-3 text-sm leading-6 text-slate-500">Area riservata esclusivamente all’amministratore.</p>{error && <p className="mt-4 rounded-2xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-200">{error}</p>}<a href="/app" className="primary-button mt-6 inline-flex justify-center">Torna a Velior</a></Card></div>
  }

  const metrics = [
    { label: 'Utenti registrati', value: overview.total_users, icon: Users },
    { label: 'Nuovi ultimi 7 giorni', value: overview.new_users_7d, icon: CalendarDays },
    { label: 'Attivi ultimi 30 giorni', value: overview.active_users_30d, icon: Activity },
    { label: 'Conti creati', value: overview.total_accounts, icon: WalletCards },
    { label: 'Movimenti registrati', value: overview.total_transactions, icon: CreditCard },
    { label: 'Richieste privacy', value: pendingPrivacyCount, icon: FileCheck2 },
  ]

  return <div className="min-h-screen bg-[#070b16] text-slate-100">
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#070b16]/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">Velior</p><h1 className="text-lg font-semibold">Dashboard amministratore</h1></div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setTab('overview')} className={`secondary-button !w-auto ${tab === 'overview' ? 'border-blue-300/30 text-blue-200' : ''}`}>Panoramica</button>
          <button onClick={() => setTab('tickets')} className={`secondary-button !w-auto ${tab === 'tickets' ? 'border-blue-300/30 text-blue-200' : ''}`}><Inbox size={16}/>Assistenza {openCount > 0 && <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-xs text-rose-200">{openCount}</span>}</button>
          <button onClick={() => setTab('privacy')} className={`secondary-button !w-auto ${tab === 'privacy' ? 'border-blue-300/30 text-blue-200' : ''}`}><FileCheck2 size={16}/>Privacy {pendingPrivacyCount > 0 && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">{pendingPrivacyCount}</span>}</button>
          <button onClick={() => void loadAdminData()} className="secondary-button !w-auto" disabled={loading}><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/>Aggiorna</button>
          <a href="/app" className="secondary-button !w-auto"><ArrowLeft size={16}/>App utente</a>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {error && <div className="mb-5 rounded-2xl border border-rose-400/15 bg-rose-400/5 p-4 text-sm text-rose-200">{error}</div>}

      {tab === 'overview' && <>
        <div className="mb-7"><p className="section-kicker">Centro di controllo</p><h2 className="mt-2 text-3xl font-semibold">Panoramica</h2><p className="mt-2 text-sm text-slate-500">Metriche operative senza saldi o descrizioni finanziarie.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(({ label, value, icon: Icon }) => <Card key={label} className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold">{value.toLocaleString('it-IT')}</p></div><div className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Icon size={21}/></div></div></Card>)}</div>
        <Card className="mt-6 overflow-hidden"><div className="border-b border-white/[0.06] p-5"><h3 className="font-semibold">Utenti recenti</h3><p className="mt-1 text-xs text-slate-500">Accesso amministratore: {user.email}</p></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-white/[0.06] text-xs uppercase text-slate-600"><tr><th className="px-5 py-3">Utente</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Registrazione</th><th className="px-5 py-3">Ultimo accesso</th></tr></thead><tbody>{users.map((item) => <tr key={item.id} className="border-b border-white/[0.04]"><td className="px-5 py-4">{[item.first_name, item.last_name].filter(Boolean).join(' ') || 'Nome non indicato'}</td><td className="px-5 py-4 text-slate-400">{item.email || '—'}</td><td className="px-5 py-4 text-slate-500">{dateTime.format(new Date(item.created_at))}</td><td className="px-5 py-4 text-slate-500">{item.last_sign_in_at ? dateTime.format(new Date(item.last_sign_in_at)) : 'Mai'}</td></tr>)}</tbody></table></div></Card>
      </>}

      {tab === 'tickets' && <>
        <div className="mb-6"><p className="section-kicker">Centro assistenza</p><h2 className="mt-2 text-3xl font-semibold">Ticket e segnalazioni</h2><p className="mt-2 text-sm text-slate-500">{openCount} richieste da gestire · {bugCount} bug aperti.</p></div>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]"><div className="relative"><Search className="absolute left-3 top-3.5 text-slate-600" size={16}/><input className="field pl-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca numero, email, oggetto o testo"/></div><select className="field" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Tutti gli stati</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select className="field" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}><option value="all">Tutti i tipi</option>{Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,.8fr)]"><Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="border-b border-white/[0.06] text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Utente</th><th className="px-4 py-3">Oggetto</th><th className="px-4 py-3">Stato</th><th className="px-4 py-3">Priorità</th></tr></thead><tbody>{filtered.map((ticket) => <tr onClick={() => setSelected(ticket)} key={ticket.id} className={`cursor-pointer border-b border-white/[0.04] hover:bg-white/[0.025] ${selected?.id === ticket.id ? 'bg-blue-400/[0.06]' : ''}`}><td className="px-4 py-4 font-semibold">#{ticket.ticket_number}</td><td className="px-4 py-4">{kindLabels[ticket.kind]}</td><td className="px-4 py-4 text-slate-400">{ticket.user_email}</td><td className="max-w-[260px] truncate px-4 py-4">{ticket.subject}</td><td className="px-4 py-4 text-slate-400">{statusLabels[ticket.status]}</td><td className="px-4 py-4 text-slate-400">{priorityLabels[ticket.priority]}</td></tr>)}</tbody></table>{!filtered.length && <p className="p-8 text-center text-sm text-slate-500">Nessun ticket corrispondente.</p>}</div></Card><Card className="h-fit p-5">{selected ? <><div className="flex items-start justify-between gap-3"><div><p className="section-kicker">Ticket #{selected.ticket_number}</p><h3 className="mt-2 text-xl font-semibold">{selected.subject}</h3></div>{selected.kind === 'bug' ? <Bug className="text-rose-300"/> : selected.kind === 'feedback' ? <Lightbulb className="text-amber-300"/> : <Inbox className="text-blue-300"/>}</div><div className="mt-5 space-y-3 text-sm"><p><span className="text-slate-600">Utente:</span> {selected.user_email}</p><p><span className="text-slate-600">Aperto:</span> {dateTime.format(new Date(selected.created_at))}</p><p><span className="text-slate-600">Tipo:</span> {kindLabels[selected.kind]} · {priorityLabels[selected.priority]}</p><div className="whitespace-pre-wrap rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4 text-slate-300">{selected.message}</div>{selected.technical_info && <div className="rounded-2xl border border-white/[0.06] p-4 text-xs leading-6 text-slate-500">Versione: {selected.technical_info.app_version || '—'}<br/>Sistema: {selected.technical_info.platform || '—'}<br/>Schermo: {selected.technical_info.screen || '—'}<br/>Pagina: {selected.technical_info.page_url || '—'}</div>}{selected.attachment_path && <button onClick={() => void openAttachment(selected)} className="secondary-button w-full justify-center"><ExternalLink size={15}/>Apri screenshot</button>}</div><div className="mt-5 grid gap-2 sm:grid-cols-2"><button onClick={() => void updateTicket(selected, 'in_progress')} className="secondary-button justify-center">Prendi in carico</button><button onClick={() => void updateTicket(selected, 'resolved')} className="primary-button justify-center"><CheckCircle2 size={15}/>Risolto</button><button onClick={() => void updateTicket(selected, 'open')} className="secondary-button justify-center">Riapri</button><button onClick={() => void updateTicket(selected, 'closed')} className="secondary-button justify-center">Chiudi</button></div></> : <div className="py-12 text-center text-sm text-slate-500">Seleziona un ticket per vedere i dettagli.</div>}</Card></div>
      </>}

      {tab === 'privacy' && <>
        <div className="mb-6"><p className="section-kicker">Conformità GDPR</p><h2 className="mt-2 text-3xl font-semibold">Richieste privacy</h2><p className="mt-2 text-sm text-slate-500">{pendingPrivacyCount} richieste ancora da completare.</p></div>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]"><div className="relative"><Search className="absolute left-3 top-3.5 text-slate-600" size={16}/><input className="field pl-10" value={privacyQuery} onChange={(event) => setPrivacyQuery(event.target.value)} placeholder="Cerca email, nome, tipo o nota"/></div><select className="field" value={privacyStatusFilter} onChange={(event) => setPrivacyStatusFilter(event.target.value)}><option value="all">Tutti gli stati</option>{Object.entries(privacyStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select className="field" value={privacyTypeFilter} onChange={(event) => setPrivacyTypeFilter(event.target.value)}><option value="all">Tutti i diritti</option>{Object.entries(privacyTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,.8fr)]">
          <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-white/[0.06] text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">Richiesta</th><th className="px-4 py-3">Utente</th><th className="px-4 py-3">Data</th><th className="px-4 py-3">Stato</th><th className="px-4 py-3">Aggiornata</th></tr></thead><tbody>{filteredPrivacy.map((request) => <tr key={request.id} onClick={() => setSelectedPrivacy(request)} className={`cursor-pointer border-b border-white/[0.04] hover:bg-white/[0.025] ${selectedPrivacy?.id === request.id ? 'bg-blue-400/[0.06]' : ''}`}><td className="px-4 py-4 font-medium">{privacyTypeLabels[request.request_type]}</td><td className="px-4 py-4"><div>{[request.first_name, request.last_name].filter(Boolean).join(' ') || 'Nome non indicato'}</div><div className="mt-1 text-xs text-slate-500">{request.user_email || request.user_id}</div></td><td className="px-4 py-4 text-slate-500">{dateTime.format(new Date(request.created_at))}</td><td className="px-4 py-4 text-slate-400">{privacyStatusLabels[request.status]}</td><td className="px-4 py-4 text-slate-500">{dateTime.format(new Date(request.updated_at))}</td></tr>)}</tbody></table>{!filteredPrivacy.length && <p className="p-8 text-center text-sm text-slate-500">Nessuna richiesta privacy corrispondente.</p>}</div></Card>
          <Card className="h-fit p-5">{selectedPrivacy ? <><div className="flex items-start justify-between gap-3"><div><p className="section-kicker">Richiesta GDPR</p><h3 className="mt-2 text-xl font-semibold">{privacyTypeLabels[selectedPrivacy.request_type]}</h3></div><FileCheck2 className="text-blue-300"/></div><div className="mt-5 space-y-3 text-sm"><p><span className="text-slate-600">Utente:</span> {[selectedPrivacy.first_name, selectedPrivacy.last_name].filter(Boolean).join(' ') || 'Nome non indicato'}</p><p><span className="text-slate-600">Email:</span> {selectedPrivacy.user_email || 'Non disponibile'}</p><p><span className="text-slate-600">Ricevuta:</span> {dateTime.format(new Date(selectedPrivacy.created_at))}</p><p><span className="text-slate-600">Stato:</span> {privacyStatusLabels[selectedPrivacy.status]}</p>{selectedPrivacy.completed_at && <p><span className="text-slate-600">Conclusa:</span> {dateTime.format(new Date(selectedPrivacy.completed_at))}</p>}</div>
            <div className="mt-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">Workflow operativo</p><p className="mt-1 text-xs text-slate-500">Completa ogni passaggio prima di chiudere la richiesta.</p></div><span className="rounded-full bg-blue-400/10 px-2.5 py-1 text-xs text-blue-300">{privacyWorkflowSteps[selectedPrivacy.request_type].filter((step) => (selectedPrivacy.workflow_steps || {})[step.key]).length}/{privacyWorkflowSteps[selectedPrivacy.request_type].length}</span></div><div className="mt-4 space-y-2">{privacyWorkflowSteps[selectedPrivacy.request_type].map((step) => { const checked = Boolean((selectedPrivacy.workflow_steps || {})[step.key]); return <button key={step.key} disabled={savingPrivacy} onClick={() => void togglePrivacyWorkflowStep(selectedPrivacy, step.key)} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm transition ${checked ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200' : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:border-blue-400/25 hover:bg-blue-400/[0.04]'}`}><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${checked ? 'border-emerald-400/30 bg-emerald-400/15' : 'border-white/15'}`}>{checked && <CheckCircle2 size={14}/>}</span>{step.label}</button>})}</div></div>
            {selectedPrivacy.request_type === 'access' && <div className="mt-4 space-y-2 rounded-2xl border border-blue-400/15 bg-blue-400/[0.04] p-4"><p className="text-sm font-semibold text-blue-100">Completa accesso ai dati</p><p className="text-xs leading-5 text-slate-500">Genera uno ZIP leggibile con tutti i dati dell’utente, lo scarica sul tuo computer e chiude la pratica.</p><button disabled={savingPrivacy || completingPrivacyAction || selectedPrivacy.status === 'completed'} onClick={() => void completeAccessRequest(selectedPrivacy)} className="primary-button w-full justify-center"><FileCheck2 size={15}/>{completingPrivacyAction ? 'Generazione in corso…' : selectedPrivacy.status === 'completed' ? 'Richiesta completata' : 'Genera ZIP e completa'}</button></div>}
            {selectedPrivacy.request_type === 'rectification' && <div className="mt-4 space-y-3 rounded-2xl border border-blue-400/15 bg-blue-400/[0.04] p-4"><div><p className="text-sm font-semibold text-blue-100">Applica rettifica</p><p className="mt-1 text-xs leading-5 text-slate-500">Controlla i valori richiesti, correggili se necessario e applicali al profilo.</p></div>{selectedPrivacy.request_details?.note && <p className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-xs leading-5 text-slate-400"><span className="font-semibold text-slate-300">Richiesta utente:</span> {String(selectedPrivacy.request_details.note)}</p>}<div className="grid gap-2 sm:grid-cols-2"><label className="text-xs text-slate-500">Nome<input className="field mt-1" value={rectificationFirstName} onChange={(event) => setRectificationFirstName(event.target.value)}/></label><label className="text-xs text-slate-500">Cognome<input className="field mt-1" value={rectificationLastName} onChange={(event) => setRectificationLastName(event.target.value)}/></label><label className="text-xs text-slate-500 sm:col-span-2">Anno di nascita<input className="field mt-1" type="number" min="1900" max={new Date().getFullYear()} value={rectificationBirthYear} onChange={(event) => setRectificationBirthYear(event.target.value)}/></label></div><button disabled={savingPrivacy || completingPrivacyAction || selectedPrivacy.status === 'completed'} onClick={() => void completeRectificationRequest(selectedPrivacy)} className="primary-button w-full justify-center"><CheckCircle2 size={15}/>{completingPrivacyAction ? 'Applicazione in corso…' : selectedPrivacy.status === 'completed' ? 'Rettifica completata' : 'Applica rettifica e completa'}</button></div>}
            {selectedPrivacy.request_type === 'restriction' && <div className="mt-4 space-y-3 rounded-2xl border border-amber-400/15 bg-amber-400/[0.035] p-4"><div><p className="text-sm font-semibold text-amber-100">Limita il trattamento</p><p className="mt-1 text-xs leading-5 text-slate-500">Disattiva i trattamenti opzionali e registra il blocco sul profilo. Le funzioni necessarie al servizio restano disponibili.</p></div>{selectedPrivacy.request_details?.reason && <p className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-xs leading-5 text-slate-400"><span className="font-semibold text-slate-300">Motivo indicato:</span> {String(selectedPrivacy.request_details.reason)}</p>}<label className="block text-xs text-slate-500">Motivo o ambito confermato<textarea className="field mt-1 min-h-24 resize-y" value={restrictionReason} onChange={(event) => setRestrictionReason(event.target.value)} placeholder="Facoltativo: descrivi l’ambito della limitazione."/></label>{selectedPrivacy.processing_restricted && <p className="text-xs text-emerald-300">Limitazione attiva{selectedPrivacy.restriction_applied_at ? ` dal ${dateTime.format(new Date(selectedPrivacy.restriction_applied_at))}` : ''}.</p>}<button disabled={savingPrivacy || completingPrivacyAction || selectedPrivacy.status === 'completed'} onClick={() => void completeRestrictionRequest(selectedPrivacy)} className="primary-button w-full justify-center"><ShieldCheck size={15}/>{completingPrivacyAction ? 'Applicazione in corso…' : selectedPrivacy.status === 'completed' ? 'Limitazione completata' : 'Applica limitazione e completa'}</button></div>}
            {selectedPrivacy.request_type === 'portability' && <div className="mt-4 space-y-2"><button disabled={savingPrivacy || completingPortability || selectedPrivacy.status === 'completed'} onClick={() => void completePortabilityRequest(selectedPrivacy)} className="primary-button w-full justify-center"><MailCheck size={15}/>{completingPortability ? 'Generazione e invio in corso…' : selectedPrivacy.status === 'completed' ? 'Richiesta completata' : 'Genera ZIP, invia e completa'}</button><p className="text-xs leading-5 text-slate-500">Lo ZIP viene creato sul server, allegato all’email dell’utente e la pratica viene chiusa automaticamente.</p>{selectedPrivacy.archive_generated_at && <p className="text-xs text-slate-500">Archivio: {dateTime.format(new Date(selectedPrivacy.archive_generated_at))}</p>}{selectedPrivacy.delivery_sent_at && <p className="text-xs text-slate-500">Invio: {dateTime.format(new Date(selectedPrivacy.delivery_sent_at))}</p>}</div>}
            <div className="mt-5 space-y-3"><label className="block"><span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Nota amministratore</span><textarea className="field min-h-32 resize-y" value={privacyNote} onChange={(event) => setPrivacyNote(event.target.value)} placeholder="Annota verifiche, azioni eseguite o motivo del rifiuto."/></label><button disabled={savingPrivacy} onClick={() => void savePrivacyNote(selectedPrivacy)} className="secondary-button w-full justify-center">Salva nota</button></div><div className="mt-5 grid gap-2 sm:grid-cols-2"><button disabled={savingPrivacy} onClick={() => void updatePrivacyRequest(selectedPrivacy, 'processing')} className="secondary-button justify-center"><Clock3 size={15}/>Prendi in carico</button><button disabled={savingPrivacy} onClick={() => void updatePrivacyRequest(selectedPrivacy, 'completed')} className="primary-button justify-center"><CheckCircle2 size={15}/>Completata</button><button disabled={savingPrivacy} onClick={() => void updatePrivacyRequest(selectedPrivacy, 'submitted')} className="secondary-button justify-center">Riapri</button><button disabled={savingPrivacy} onClick={() => void updatePrivacyRequest(selectedPrivacy, 'rejected')} className="secondary-button justify-center"><XCircle size={15}/>Rifiuta</button></div></> : <div className="py-12 text-center text-sm text-slate-500">Seleziona una richiesta per gestirla.</div>}</Card>
        </div>
      </>}
    </main>
  </div>
}
