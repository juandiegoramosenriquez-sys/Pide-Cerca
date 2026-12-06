import CapturaPago from './CapturaPago'
import { METODOS, fechaCompleta, soles } from '../util/formato'

function estadoDe(pedido) {
  const pago = pedido.pago?.estado
  if (pago === 'PAGADO') return { texto: 'Pago confirmado', clase: 'ok' }
  if (pago === 'REEMBOLSADO') return { texto: 'Reembolsado', clase: 'can' }
  if (pedido.estado === 'CANCELADO') return { texto: 'Pago no confirmado', clase: 'mal' }
  if (pedido.pagoObservado) return { texto: 'En revisión', clase: 'rec' }
  return { texto: 'Esperando confirmación', clase: 'pro' }
}

function Fila({ etiqueta, children }) {
  return (
    <div className="ficha-dato">
      <span>{etiqueta}</span>
      <b>{children}</b>
    </div>
  )
}

export default function Comprobante({ pedido }) {
  const c = pedido.comprobante
  const estado = estadoDe(pedido)
  const numero = c.numero || ''
  const formateado = `${numero.slice(0, 3)} ${numero.slice(3, 6)} ${numero.slice(6)}`.trim()
  const quien = [pedido.usuario?.nombre, pedido.usuario?.apellido].filter(Boolean).join(' ')

  return (
    <section className="tarjeta columna comprobante" style={{ gap: 0 }}>
      <div className="fila entre envolver" style={{ marginBottom: 4 }}>
        <h2>Mi comprobante</h2>
        <span className={'estado ' + estado.clase}>{estado.texto}</span>
      </div>
      <p className="mini" style={{ marginBottom: 8 }}>
        Si el puesto te lo pide, muéstrale esta pantalla.
      </p>
      <Fila etiqueta="Pedido">{pedido.id}</Fila>
      <Fila etiqueta="Puesto">{pedido.negocio?.nombre}</Fila>
      <Fila etiqueta="Pagó">{quien || 'Sin dato'}</Fila>
      <Fila etiqueta="Pagado por">{METODOS[c.metodo] || c.metodo}</Fila>
      <Fila etiqueta="Pagado a">{c.nombre || 'Sin dato'}</Fila>
      <Fila etiqueta="Número">{formateado || 'Sin dato'}</Fila>
      <Fila etiqueta="Monto">{soles(c.monto)}</Fila>
      <Fila etiqueta="N.º de operación">{c.referencia}</Fila>
      <Fila etiqueta="Fecha y hora">{fechaCompleta(c.fecha)}</Fila>
      {pedido.tieneCaptura && (
        <div style={{ marginTop: 12 }}>
          <CapturaPago pedidoId={pedido.id} />
        </div>
      )}
      {pedido.estado === 'ESPERANDO_PAGO' &&
        (pedido.pagoObservado ? (
          <div className="aviso alerta" style={{ marginTop: 12 }}>
            El puesto no encontró tu pago. Si ya pagaste, muestra este comprobante en el puesto.
          </div>
        ) : (
          <div className="aviso info" style={{ marginTop: 12 }}>
            Avisamos al puesto. Espera a que confirme tu pago.
          </div>
        ))}
    </section>
  )
}
