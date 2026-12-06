const URL_SUPABASE = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const MARCA = 'pidecerca_google'

export const googleListo = Boolean(URL_SUPABASE)

export function irAGoogle() {
  try {
    sessionStorage.setItem(MARCA, '1')
  } catch {
    return
  }
  const destino = encodeURIComponent(`${window.location.origin}/ingresar`)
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
