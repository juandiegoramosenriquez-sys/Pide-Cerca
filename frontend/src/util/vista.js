const CLAVE = 'pidecerca_vista'

export function leerVista() {
  try {
    return sessionStorage.getItem(CLAVE)
  } catch {
    return 'cliente'
  }
}

export function guardarVista(vista) {
  try {
    sessionStorage.setItem(CLAVE, vista)
  } catch {
    return
  }
}

export function olvidarVista() {
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    return
  }
}
