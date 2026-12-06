import { NavLink, Outlet } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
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
      </div>
      {children}
    </header>
  )
}

export function Marco({ rol, enlaces, titulo, sub, marca = 'PideCerca', derecha, angosto = false, extra, contexto }) {
  useRolVisual(rol)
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
      <main className={'contenido' + (angosto ? ' angosto' : '')}>
        <Outlet context={contexto} />
      </main>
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
