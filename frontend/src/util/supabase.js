const URL_SUPABASE = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const MARCA = 'pidecerca_google'

export const googleListo = Boolean(URL_SUPABASE)

export function irAGoogle(pagina = '/ingresar') {
  try {
    sessionStorage.setItem(MARCA, '1')
  } catch {
    return
  }
  const destino = encodeURIComponent(`${window.location.origin}${pagina}`)
  window.location.assign(`${URL_SUPABASE}/auth/v1/authorize?provider=google&redirect_to=${destino}`)
}

export function respuestaDeGoogle() {
  const datos = new URLSearchParams(window.location.hash.slice(1))
  const token = datos.get('access_token')
  const fallo = datos.get('error_description')
  if (!token && !fallo) return null
  window.history.replaceState(null, '', window.location.pathname)
  let esperada = false
  try {
    esperada = sessionStorage.getItem(MARCA) === '1'
    sessionStorage.removeItem(MARCA)
  } catch {
    esperada = false
  }
  if (!esperada) return null
  return { token, fallo: token ? null : 'No se pudo entrar con Google. Inténtalo otra vez' }
}

const CLAVE = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const correoPorCodigo = Boolean(URL_SUPABASE && CLAVE)

async function llamar(ruta, cuerpo) {
  let respuesta
  try {
    respuesta = await fetch(`${URL_SUPABASE}/auth/v1/${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CLAVE },
      body: JSON.stringify(cuerpo)
    })
  } catch {
    throw new Error('No hay conexión. Revisa tu internet e inténtalo otra vez')
  }
  const datos = await respuesta.json().catch(() => ({}))
  return { ok: respuesta.ok, estado: respuesta.status, datos }
}

export async function enviarCodigo(correo, crear) {
  const { ok, estado } = await llamar('otp', { email: correo, create_user: crear })
  if (ok) return
  if (estado === 429) throw new Error('Pediste muchos códigos seguidos. Espera unos minutos')
  if (!crear && estado === 422) return
  throw new Error('No pudimos enviar el código. Revisa el correo e inténtalo otra vez')
}

export async function confirmarCodigo(correo, codigo) {
  const { ok, datos } = await llamar('verify', { type: 'email', email: correo, token: codigo.replace(/\s+/g, '') })
  if (!ok || !datos.access_token) throw new Error('El código no es correcto o ya venció')
  return datos.access_token
}
