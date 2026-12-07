import { LogOut } from 'lucide-react'
import { BotonTema } from '../../componentes/Marco'
import OpcionesVista from '../../componentes/OpcionesVista'
import { useSesion } from '../../contexto/Sesion'
import { useRolVisual } from '../../contexto/Tema'

export default function Elegir() {
  useRolVisual('neutro')
  const { usuario, salir } = useSesion()

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <div className="fila entre">
          <div className="logo">
            Pide<span>Cerca</span>
          </div>
          <div style={{ color: 'var(--t2)' }}>
            <BotonTema />
          </div>
        </div>
        <div className="centrado">
          <h1>Hola, {usuario?.nombre}</h1>
          <p className="sub">¿Cómo quieres entrar?</p>
        </div>
        <OpcionesVista />
        <button type="button" className="boton secundario ancho" onClick={salir}>
          <LogOut size={20} />
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
