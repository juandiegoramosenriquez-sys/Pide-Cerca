import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Moon, Sun } from 'lucide-react'
import { useSesion } from '../contexto/Sesion'
import { Modal } from './Ui'
import { useRolVisual, useTema } from '../contexto/Tema'
import { desbloquearSonido } from '../util/sonido'

export function BotonTema() {
  const { real, alternar } = useTema()
  return (
    <button className="barra-boton" onClick={alternar} aria-label={real === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}>
      {real === 'oscuro' ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}

function BotonSalirBarra() {
  const { usuario, salir } = useSesion()
  const [pregunta, setPregunta] = useState(false)
  if (!usuario) return null
  return (
    <>
      <button className="barra-boton" onClick={() => setPregunta(true)} aria-label="Cerrar sesión">
        <LogOut size={20} />
      </button>
      {pregunta && (
        <Modal titulo="Cerrar sesión" alCerrar={() => setPregunta(false)}>
          <p>¿Quieres cerrar tu sesión?</p>
          <button className="boton peligro ancho" onClick={salir}>
            <LogOut size={20} />
            Sí, cerrar sesión
          </button>
          <button className="boton secundario ancho" onClick={() => setPregunta(false)}>
            Cancelar
          </button>
        </Modal>
      )}
    </>
  )
}

export function Barra({ titulo, sub, derecha, children }) {
  return (
    <header className="barra">
      <div className="barra-fila">
        <div style={{ minWidth: 0 }}>
          <div className="barra-titulo">{titulo}</div>
          {sub && <div className="barra-sub">{sub}</div>}
        </div>
        <div className="espacio" />
        {derecha}
        <BotonTema />
        <BotonSalirBarra />
      </div>
      {children}
    </header>
  )
}

export function Marco({ rol, enlaces, titulo, sub, marca = 'PideCerca', derecha, angosto = false, extra, contexto }) {
  useRolVisual(rol)
  const principal = useRef(null)
  const ruta = useLocation().pathname
  const [tirando, setTirando] = useState(0)
  useEffect(() => {
    principal.current?.scrollTo(0, 0)
  }, [ruta])
  useEffect(() => {
    const el = principal.current
    if (!el || !window.matchMedia('(max-width: 699px) and (pointer: coarse)').matches) return
    let inicio = null
    let largo = 0
    const empezar = (e) => {
      inicio = el.scrollTop <= 0 ? e.touches[0].clientY : null
      largo = 0
    }
    const mover = (e) => {
      if (inicio === null) return
      if (el.scrollTop > 0) {
        inicio = null
        setTirando(0)
        return
      }
      largo = Math.max(0, e.touches[0].clientY - inicio)
      setTirando(Math.min(largo, 90))
    }
    const soltar = () => {
      if (inicio !== null && largo >= 70) window.location.reload()
      inicio = null
      largo = 0
      setTirando(0)
    }
    el.addEventListener('touchstart', empezar, { passive: true })
    el.addEventListener('touchmove', mover, { passive: true })
    el.addEventListener('touchend', soltar)
    el.addEventListener('touchcancel', soltar)
    return () => {
      el.removeEventListener('touchstart', empezar)
      el.removeEventListener('touchmove', mover)
      el.removeEventListener('touchend', soltar)
      el.removeEventListener('touchcancel', soltar)
    }
  }, [])
  return (
    <div className="app con-lateral" onClick={desbloquearSonido}>
      <nav className="lateral" aria-label="Secciones">
        <div className="lateral-marca">
          <b aria-hidden="true">{marca.charAt(0)}</b>
          <span>{marca}</span>
        </div>
        {enlaces.map((e) => (
          <NavLink key={e.ruta} to={e.ruta} end={e.exacto} className={({ isActive }) => (isActive ? 'activa' : '')}>
            <e.icono size={20} />
            {e.texto}
            {e.globo > 0 && <span className="globo">{e.globo}</span>}
          </NavLink>
        ))}
      </nav>
      <Barra titulo={titulo} sub={sub} derecha={derecha} />
      <main ref={principal} className={'contenido' + (angosto ? ' angosto' : '')}>
        <Outlet context={contexto} />
      </main>
      {tirando > 10 && (
        <div className="tirar" style={{ transform: `translate(-50%, ${tirando - 40}px)` }}>
          {tirando >= 70 ? 'Suelta para recargar' : 'Jala para recargar'}
        </div>
      )}
      {extra}
      <nav className="nav-abajo solo-movil-nav" aria-label="Secciones">
        {enlaces.map((e) => (
          <NavLink key={e.ruta} to={e.ruta} end={e.exacto} className={({ isActive }) => 'nav-item' + (isActive ? ' activa' : '')}>
            <e.icono size={22} />
            {e.texto}
            {e.globo > 0 && <span className="globo">{e.globo}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
