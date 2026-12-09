let pedido = null
let instalada = false
const oyentes = new Set()

const avisar = () => oyentes.forEach((f) => f())

window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault()
  pedido = evento
  avisar()
})

window.addEventListener('appinstalled', () => {
  pedido = null
  instalada = true
  avisar()
})

export const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const esCelular = () => esIphone() || /android/i.test(navigator.userAgent)

const yaEnApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export const puedeOfrecer = () => !instalada && !yaEnApp() && (pedido !== null || esCelular())

export function escuchar(f) {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

export async function instalar() {
  if (!pedido) return false
  const evento = pedido
  pedido = null
  evento.prompt()
  await evento.userChoice
  avisar()
  return true
}
