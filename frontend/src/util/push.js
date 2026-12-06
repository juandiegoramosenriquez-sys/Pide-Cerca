import { api } from '../api'

function aBytes(base64) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const crudo = atob((base64 + relleno).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(crudo, (c) => c.charCodeAt(0))
}

export function pushSoportado() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

async function suscripcionActual() {
  const registro = await navigator.serviceWorker.getRegistration()
  if (!registro) return { registro: null, suscripcion: null }
  return { registro, suscripcion: await registro.pushManager.getSubscription() }
}

export async function estadoPush() {
  if (!pushSoportado()) return 'no-soportado'
  if (Notification.permission === 'denied') return 'bloqueado'
  try {
    const { suscripcion } = await suscripcionActual()
    return suscripcion && Notification.permission === 'granted' ? 'activo' : 'apagado'
  } catch {
    return 'apagado'
  }
}

export async function activarPush() {
  if (!pushSoportado()) throw new Error('Este navegador no permite avisos en el celular')
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') throw new Error('No diste permiso para los avisos. Puedes activarlo en los ajustes del navegador')
  const { registro, suscripcion: previa } = await suscripcionActual()
  if (!registro) throw new Error('Los avisos funcionan en la versión publicada de la web')
  const { activo, clave } = await api('/push/clave')
  if (!activo) throw new Error('Los avisos al celular no están disponibles por ahora')
  const suscripcion = previa || (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) }))
  const datos = suscripcion.toJSON()
  await api('/push/suscribir', { metodo: 'POST', cuerpo: { endpoint: datos.endpoint, p256dh: datos.keys.p256dh, auth: datos.keys.auth } })
}

export async function desactivarPush() {
  const { suscripcion } = await suscripcionActual()
  if (!suscripcion) return
  try {
    await api('/push/cancelar', { metodo: 'POST', cuerpo: { endpoint: suscripcion.endpoint } })
  } finally {
    await suscripcion.unsubscribe()
  }
}

export function activarPushSilencioso() {
  if (!pushSoportado() || Notification.permission === 'denied') return
  activarPush().catch(() => {})
}

export function quitarPushSilencioso() {
  if (!pushSoportado()) return Promise.resolve()
  return desactivarPush().catch(() => {})
}
