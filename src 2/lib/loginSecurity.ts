import { supabase } from './supabase'

function getDeviceLabel() {
  const ua = navigator.userAgent
  const browser = /Edg\//.test(ua)
    ? 'Microsoft Edge'
    : /CriOS\//.test(ua)
      ? 'Google Chrome su iOS'
      : /Chrome\//.test(ua)
        ? 'Google Chrome'
        : /FxiOS\//.test(ua)
          ? 'Firefox su iOS'
          : /Firefox\//.test(ua)
            ? 'Firefox'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Browser sconosciuto'

  const system = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Macintosh|Mac OS X/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'dispositivo sconosciuto'

  return `${browser} · ${system}`
}

function getDeviceFingerprint() {
  const parts = [
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    String(window.screen?.width ?? ''),
    String(window.screen?.height ?? ''),
    String(window.devicePixelRatio ?? ''),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ]

  return parts.join('|')
}

/**
 * Avvisa il backend di un accesso riuscito. L'errore non deve mai bloccare
 * l'accesso dell'utente: l'email di sicurezza è una funzione accessoria.
 */
export async function notifySuccessfulLogin() {
  try {
    const { error } = await supabase.functions.invoke('login-security-email', {
      body: {
        deviceLabel: getDeviceLabel(),
        deviceFingerprint: getDeviceFingerprint(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    })

    if (error) console.warn('Email di sicurezza non inviata:', error.message)
  } catch (error) {
    console.warn('Email di sicurezza non inviata:', error)
  }
}
