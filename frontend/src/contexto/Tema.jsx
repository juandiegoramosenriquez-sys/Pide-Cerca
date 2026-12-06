import { createContext, useContext, useEffect, useState } from 'react'
import { barraDe, DISENO_INICIAL, DISENOS, ESTILO_INICIAL, ESTILOS } from '../util/estilos'

const TemaContexto = createContext(null)

function leer() {
  try {
    const guardado = localStorage.getItem('pidecerca_modo')
    return ['claro', 'oscuro', 'auto'].includes(guardado) ? guardado : 'auto'
  } catch {
    return 'auto'
  }
}

function leerEstilo() {
  try {
    const guardado = localStorage.getItem('pidecerca_estilo')
    return ESTILOS.some((e) => e.clave === guardado) ? guardado : ESTILO_INICIAL
  } catch {
    return ESTILO_INICIAL
  }
}

function leerDiseno() {
  try {
    const guardado = localStorage.getItem('pidecerca_diseno')
    return DISENOS.some((d) => d.clave === guardado) ? guardado : DISENO_INICIAL
  } catch {
    return DISENO_INICIAL
  }
}

function porHora() {
  const hora = new Date().getHours()
  return hora >= 6 && hora < 18 ? 'claro' : 'oscuro'
}

export function TemaProveedor({ children }) {
  const [modo, setModo] = useState(leer)
  const [rol, setRol] = useState('cliente')
  const [estilo, setEstilo] = useState(leerEstilo)
  const [diseno, setDiseno] = useState(leerDiseno)
  const [hora, setHora] = useState(porHora)

  useEffect(() => {
    if (modo !== 'auto') return
    const intervalo = setInterval(() => setHora(porHora()), 60000)
    return () => clearInterval(intervalo)
  }, [modo])

  const real = modo === 'auto' ? hora : modo

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.tema = real
    raiz.dataset.rol = rol
    raiz.dataset.estilo = rol === 'neutro' ? 'neutro' : estilo
    raiz.dataset.diseno = diseno
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', barraDe(rol === 'neutro' ? 'grafito' : estilo, real))
  }, [real, rol, estilo, diseno])

  function cambiarModo(nuevo) {
    setModo(nuevo)
    try {
      localStorage.setItem('pidecerca_modo', nuevo)
    } catch {
      return
    }
  }

  function cambiarEstilo(nuevo) {
    setEstilo(nuevo)
    try {
      localStorage.setItem('pidecerca_estilo', nuevo)
    } catch {
      return
    }
  }

  function cambiarDiseno(nuevo) {
    setDiseno(nuevo)
    try {
      localStorage.setItem('pidecerca_diseno', nuevo)
    } catch {
      return
    }
  }

  function alternar() {
    cambiarModo(real === 'oscuro' ? 'claro' : 'oscuro')
  }

  return <TemaContexto.Provider value={{ modo, real, diseno, cambiarDiseno, cambiarModo, alternar, setRol, estilo, cambiarEstilo }}>{children}</TemaContexto.Provider>
}

export function useTema() {
  return useContext(TemaContexto)
}

export function useRolVisual(rol) {
  const { setRol } = useTema()
  useEffect(() => {
    setRol(rol)
  }, [rol, setRol])
}
