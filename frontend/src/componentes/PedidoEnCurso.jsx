import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { api } from '../api'
import { useCliente } from '../paginas/cliente/Cliente'
import { esActivo, textoSalida } from '../util/formato'

const FASES = {
  PENDIENTE: { paso: 0, texto: 'Esperando que acepten tu pedido' },
  ESPERANDO_PAGO: { paso: 0, texto: 'Aceptado: falta tu pago' },
  ACEPTADO: { paso: 1, texto: 'Tu pedido está en cocina' },
  EN_PREPARACION: { paso: 1, texto: 'Tu pedido está en cocina' },
  LISTO_PARA_RECOGER: { paso: 2, texto: '¡Listo! Pasa a recogerlo' }
}

export default function PedidoEnCurso() {
  const navegar = useNavigate()
  const { version } = useCliente()
  const [pedido, setPedido] = useState(null)

  useEffect(() => {
    let vigente = true
    const cargar = () =>
      api('/pedidos/mios')
        .then((lista) => vigente && setPedido(lista.find((p) => esActivo(p.estado)) || null))
        .catch(() => {})
    cargar()
    const intervalo = setInterval(cargar, 15000)
    return () => {
      vigente = false
      clearInterval(intervalo)
    }
  }, [version])

  const fase = pedido && FASES[pedido.estado]
  if (!fase) return null
  const texto = pedido.estado === 'ESPERANDO_PAGO' && pedido.pagoAvisado ? 'Esperando que confirmen tu pago' : fase.texto

  return (
    <button type="button" className="pedido-vivo" onClick={() => navegar(`/pedido/${pedido.id}`)}>
      <span className="pedido-vivo-fila">
        <span className="pedido-vivo-texto">
          <b>{texto}</b>
          <small>{[pedido.negocio?.nombre, textoSalida(pedido)].filter(Boolean).join(' · ')}</small>
        </span>
        {pedido.codigo ? <span className="pedido-vivo-codigo">{pedido.codigo}</span> : <ChevronRight size={22} />}
      </span>
      <span className="pedido-vivo-pasos" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={(i <= fase.paso ? 'hecho' : '') + (i === fase.paso ? ' actual' : '')} />
        ))}
      </span>
    </button>
  )
}
