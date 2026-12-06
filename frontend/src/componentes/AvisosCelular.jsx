import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { activarPush, desactivarPush, estadoPush } from '../util/push'
import { Error } from './Ui'

export default function AvisosCelular() {
  const [estado, setEstado] = useState(null)
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    estadoPush().then(setEstado)
  }, [])

  async function cambiar(accion) {
    setError('')
    setTrabajando(true)
    try {
      await accion()
    } catch (e) {
      setError(e.message)
    } finally {
      setEstado(await estadoPush())
      setTrabajando(false)
    }
  }

  if (!estado || estado === 'no-soportado') return null

  if (estado === 'bloqueado') {
    return <p className="aviso-celular mini">Los avisos están bloqueados en este navegador. Actívalos en los ajustes del sitio para enterarte con la web cerrada.</p>
  }

  if (estado === 'activo') {
    return (
      <div className="aviso-celular fila entre">
        <span className="fila" style={{ gap: 8 }}>
          <BellRing size={20} />
          Avisos en tu celular: activados
        </span>
        <button type="button" className="boton secundario chico" disabled={trabajando} onClick={() => cambiar(desactivarPush)}>
          Desactivar
        </button>
      </div>
    )
  }

  return (
    <div className="aviso-celular columna" style={{ gap: 10 }}>
      <span className="fila" style={{ gap: 8, alignItems: 'flex-start' }}>
        <BellRing size={22} style={{ flexShrink: 0 }} />
        <span>Recibe los avisos en tu celular, aunque tengas la web cerrada.</span>
      </span>
      <Error>{error}</Error>
      <button type="button" className="boton principal" disabled={trabajando} onClick={() => cambiar(activarPush)}>
        Activar avisos
      </button>
    </div>
  )
}
