import { createClient } from 'npm:@supabase/supabase-js@2'

type JsonRow = Record<string, unknown>
type ExportPayload = {
  generated_at: string
  request_id: string
  user: JsonRow
  profile: JsonRow | null
  accounts: JsonRow[]
  categories: JsonRow[]
  transactions: JsonRow[]
  recurring_transactions: JsonRow[]
  categorization_rules: JsonRow[]
  privacy_consents: JsonRow[]
  privacy_requests: JsonRow[]
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let cursor = 0
  for (const part of parts) { output.set(part, cursor); cursor += part.length }
  return output
}

function csvFromRows(rows: JsonRow[]) {
  if (!rows.length) return ''
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))))
  const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
  return [headers.map(escape).join(';'), ...rows.map((row) => headers.map((key) => escape(row[key])).join(';'))].join('\n')
}

function toBase64(bytes: Uint8Array) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authorization = req.headers.get('Authorization')
    if (!authorization) throw new Error('Sessione amministratore mancante')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('GDPR_FROM_EMAIL')
    if (!resendApiKey || !fromEmail) throw new Error('Configura RESEND_API_KEY e GDPR_FROM_EMAIL nei Secrets della Edge Function')

    const client = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } })
    const { data: admin, error: adminError } = await client.rpc('is_velior_admin')
    if (adminError || !admin) throw new Error('Accesso non autorizzato')

    const { requestId } = await req.json()
    if (!requestId) throw new Error('Richiesta GDPR non indicata')

    const { data: request, error: requestError } = await client
      .from('privacy_requests')
      .select('id,user_id,request_type,status,workflow_steps')
      .eq('id', requestId)
      .single()
    if (requestError || !request) throw new Error(requestError?.message || 'Richiesta non trovata')
    if (request.request_type !== 'portability') throw new Error('Questa azione è disponibile solo per la portabilità')

    const { data: payloadData, error: exportError } = await client.rpc('admin_generate_gdpr_export', { target_request_id: requestId })
    if (exportError) throw new Error(exportError.message)
    const payload = payloadData as ExportPayload
    const recipient = String(payload.user.email || '')
    if (!recipient) throw new Error('Email utente non disponibile')

    const files = [
      { name: 'LEGGIMI.txt', content: `Esportazione dati Velior ai sensi del GDPR\nGenerata: ${payload.generated_at}\nRichiesta: ${payload.request_id}\nUtente: ${recipient}\n\nL'archivio contiene i dati forniti dall'utente e quelli generati durante l'utilizzo del servizio.\n` },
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
    const zip = createStoredZip(files)
    const date = new Date().toISOString().slice(0, 10)
    const safeEmail = recipient.replace(/[^a-z0-9._-]+/gi, '_')
    const filename = `velior-gdpr-${safeEmail}-${date}.zip`

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject: 'La tua esportazione dati Velior',
        html: `<p>Ciao,</p><p>in allegato trovi la copia dei tuoi dati richiesta tramite Velior, in formato ZIP.</p><p>Per sicurezza, conserva il file in un luogo protetto.</p><p>Velior</p>`,
        attachments: [{ filename, content: toBase64(zip) }],
      }),
    })
    const emailResult = await emailResponse.json()
    if (!emailResponse.ok) throw new Error(emailResult?.message || 'Invio email non riuscito')

    const now = new Date().toISOString()
    const steps = { ...(request.workflow_steps || {}), archive_generated: true, archive_verified: true, delivery_sent: true }
    const { data: updated, error: updateError } = await client
      .from('privacy_requests')
      .update({
        status: 'completed',
        workflow_steps: steps,
        archive_generated_at: now,
        delivery_sent_at: now,
        completed_at: now,
      })
      .eq('id', requestId)
      .select('id,status,workflow_steps,archive_generated_at,delivery_sent_at,completed_at,updated_at')
      .single()
    if (updateError) throw new Error(`Email inviata, ma pratica non aggiornata: ${updateError.message}`)

    return new Response(JSON.stringify({ ok: true, emailId: emailResult.id, request: updated }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Errore imprevisto' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
