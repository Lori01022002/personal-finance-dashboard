import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.52.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type RequestBody = {
  deviceLabel?: string
  deviceFingerprint?: string
  timeZone?: string
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

async function sha256(value: string) {
  const data = new TextEncoder().encode(value)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Metodo non consentito' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) throw new Error('Sessione mancante')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const emailFrom = Deno.env.get('SECURITY_EMAIL_FROM')

    if (!resendApiKey || !emailFrom) throw new Error('Servizio email non configurato')

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    })
    const { data: { user }, error: userError } = await authClient.auth.getUser()
    if (userError || !user?.email) throw new Error('Sessione non valida')

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    const body = (await request.json().catch(() => ({}))) as RequestBody
    const userAgent = request.headers.get('user-agent') ?? 'Non disponibile'
    const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    const ipAddress = forwardedFor ?? request.headers.get('x-real-ip') ?? 'Non disponibile'
    const country = request.headers.get('x-vercel-ip-country')
      ?? request.headers.get('cf-ipcountry')
      ?? 'Non disponibile'
    const deviceLabel = String(body.deviceLabel || 'Dispositivo sconosciuto').slice(0, 160)
    const fingerprintSource = String(body.deviceFingerprint || userAgent).slice(0, 1200)
    const deviceHash = await sha256(fingerprintSource)

    // Invia una nuova email solo se questo dispositivo non è stato visto negli
    // ultimi 30 giorni. Evita email duplicate dovute a refresh o doppi click.
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const { data: recentEvent, error: lookupError } = await admin
      .from('login_security_events')
      .select('id')
      .eq('user_id', user.id)
      .eq('device_hash', deviceHash)
      .gte('created_at', cutoff)
      .limit(1)
      .maybeSingle()

    if (lookupError) throw lookupError
    if (recentEvent) {
      return new Response(JSON.stringify({ sent: false, reason: 'known_device' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const now = new Date()
    const timeZone = String(body.timeZone || 'Europe/Rome').slice(0, 80)
    const formattedDate = new Intl.DateTimeFormat('it-IT', {
      dateStyle: 'full',
      timeStyle: 'medium',
      timeZone,
    }).format(now)

    const safeDevice = escapeHtml(deviceLabel)
    const safeIp = escapeHtml(ipAddress)
    const safeCountry = escapeHtml(country)
    const safeDate = escapeHtml(formattedDate)

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [user.email],
        subject: 'Nuovo accesso al tuo account Velior',
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#0f172a;line-height:1.55">
            <h1 style="font-size:24px;margin-bottom:8px">Nuovo accesso a Velior</h1>
            <p>Abbiamo rilevato un accesso riuscito al tuo account.</p>
            <div style="background:#f1f5f9;border-radius:14px;padding:18px;margin:20px 0">
              <p style="margin:0 0 8px"><strong>Data e ora:</strong> ${safeDate}</p>
              <p style="margin:0 0 8px"><strong>Dispositivo:</strong> ${safeDevice}</p>
              <p style="margin:0 0 8px"><strong>Paese indicativo:</strong> ${safeCountry}</p>
              <p style="margin:0"><strong>Indirizzo IP:</strong> ${safeIp}</p>
            </div>
            <p>Se sei stato tu, non devi fare nulla.</p>
            <p><strong>Se non riconosci questo accesso, cambia immediatamente la password di Velior.</strong></p>
            <p style="font-size:13px;color:#64748b;margin-top:28px">La posizione è approssimativa e viene ricavata dai dati tecnici della connessione.</p>
          </div>
        `,
      }),
    })

    if (!emailResponse.ok) {
      const emailError = await emailResponse.text()
      throw new Error(`Resend: ${emailResponse.status} ${emailError}`)
    }

    const { error: insertError } = await admin.from('login_security_events').insert({
      user_id: user.id,
      device_hash: deviceHash,
      device_label: deviceLabel,
      user_agent: userAgent.slice(0, 500),
      ip_address: ipAddress.slice(0, 80),
      country: country.slice(0, 80),
    })
    if (insertError) throw insertError

    return new Response(JSON.stringify({ sent: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error(error)
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Errore interno' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
