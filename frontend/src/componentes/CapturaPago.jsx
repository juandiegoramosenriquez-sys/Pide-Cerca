import { useEffect, useState } from 'react'
import { verArchivo } from '../api'
import { Modal } from './Ui'

export default function CapturaPago({ pedidoId }) {
  const [url, setUrl] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let activa = true
    let objeto = null
    verArchivo(`/pedidos/${pedidoId}/captura-pago`)
      .then((u) => {
        objeto = u
        if (activa) setUrl(u)
      })
      .catch((e) => activa && setError(e.message))
    return () => {
      activa = false
      if (objeto) URL.revokeObjectURL(objeto)
    }
  }, [pedidoId])

  if (error) return <p className="mini">{error}</p>
  if (!url) return <p className="mini">Cargando captura…</p>
  return <img className="captura-pago" src={url} alt={`Captura del pago del pedido ${pedidoId}`} />
}

export function VerCaptura({ pedidoId, alCerrar }) {
  return (
    <Modal titulo={`Captura del pedido #${pedidoId}`} alCerrar={alCerrar}>
      <CapturaPago pedidoId={pedidoId} />
    </Modal>
  )
}
