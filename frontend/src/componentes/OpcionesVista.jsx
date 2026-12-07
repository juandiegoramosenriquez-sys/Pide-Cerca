import { useNavigate } from 'react-router-dom'
import { ShoppingBag, Store } from 'lucide-react'
import { guardarVista } from '../util/vista'

const OPCIONES = [
  { clave: 'cliente', ruta: '/', titulo: 'Entrar como cliente', detalle: 'Pedir comida', icono: ShoppingBag },
  { clave: 'puesto', ruta: '/negocio', titulo: 'Entrar a mi puesto', detalle: 'Atender mis pedidos', icono: Store }
]

export default function OpcionesVista({ actual, alElegir }) {
  const navegar = useNavigate()

  function elegir(opcion) {
    guardarVista(opcion.clave)
    alElegir?.()
    if (opcion.clave !== actual) navegar(opcion.ruta, { replace: !actual })
  }

  return (
    <div className="columna" style={{ gap: 12 }}>
      {OPCIONES.map((o) => (
        <button key={o.clave} type="button" className={`tarjeta tocable fila opcion-vista ${o.clave}`} aria-current={actual === o.clave ? 'true' : undefined} onClick={() => elegir(o)}>
          <span className="opcion-vista-icono" aria-hidden="true">
            <o.icono size={24} />
          </span>
          <span className="columna" style={{ gap: 2, minWidth: 0, flex: 1 }}>
            <h3>{o.titulo}</h3>
            <span className="sub">{actual === o.clave ? 'Estás aquí' : o.detalle}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
