import { useEffect, useState } from 'react'
import { api } from '../api'
import { useSesion } from '../contexto/Sesion'

export default function EstadoSolicitud() {
  const { usuario, setUsuario } = useSesion()
  const [puesto, setPuesto] = useState(null)
  const soloCliente = usuario?.rol === 'CLIENTE'

  useEffect(() => {
    if (!soloCliente) return
    api('/usuarios/me/puesto')
      .then((datos) => {
        if (datos?.estado === 'APROBADO') api('/auth/me').then(setUsuario).catch(() => {})
        else setPuesto(datos)
      })
      .catch(() => {})
  }, [soloCliente, setUsuario])

  if (!soloCliente || !puesto?.estado) return null

  return puesto.estado === 'RECHAZADO' ? (
    <div className="aviso alerta">
      Tu puesto {puesto.nombre} no fue aprobado. Motivo: {puesto.motivo}. Puedes enviarlo otra vez desde "Tengo un puesto de comida".
    </div>
  ) : (
    <div className="aviso info">Tu puesto {puesto.nombre} está en revisión. Mientras tanto puedes seguir comprando.</div>
  )
}
