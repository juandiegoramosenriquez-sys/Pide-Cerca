import { useEffect, useState } from 'react'
import { Check, Clock, Image as IconoImagen, Loader2, Plus, StickyNote } from 'lucide-react'
import { api } from '../../api'
import { useAviso } from '../../contexto/Aviso'
import CapturaPago, { VerCaptura } from '../../componentes/CapturaPago'
import Cuenta from '../../componentes/Cuenta'
import { Cargando, Confirmar, Estado, Modal, Vacio } from '../../componentes/Ui'
import { ESTADOS, METODOS, avance, haceCuanto, minutosRestantes, nombreCorto, soles } from '../../util/formato'
import { useNegocio } from './Negocio'

const GRUPOS = [
  { clave: 'rec', titulo: 'Recibidos', color: 'var(--rec-solido)', vacio: 'Aquí aparecerán los pedidos nuevos' },
  { clave: 'pro', titulo: 'En proceso', color: 'var(--pro-solido)', vacio: 'Nada en la cocina por ahora' },
  { clave: 'ok', titulo: 'Listos', color: 'var(--ok-solido)', vacio: 'Ningún pedido esperando' }
]

const TIEMPOS = [5, 10, 15, 20]
const MOTIVOS = ['Se acabó un producto', 'Tengo demasiados pedidos', 'Ya estoy cerrando']

function useAhora() {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    const i = setInterval(() => setAhora(Date.now()), 15000)
    return () => clearInterval(i)
  }, [])
  return ahora
}

function useEsMovil() {
  const [movil, setMovil] = useState(() => window.innerWidth < 1100)
  useEffect(() => {
    const cambio = () => setMovil(window.innerWidth < 1100)
    window.addEventListener('resize', cambio)
    return () => window.removeEventListener('resize', cambio)
  }, [])
  return movil
}

function TarjetaPedido({ pedido, ahora }) {
  const { negocio, reemplazar, recientes, recargar } = useNegocio()
  const mostrar = useAviso()
  const [ocupado, setOcupado] = useState(false)
  const [minutos, setMinutos] = useState(pedido.tiempoPreparacion || negocio.tiempoEstimado || 15)
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [codigo, setCodigo] = useState('')
  const [confirmandoPago, setConfirmandoPago] = useState(null)
  const [viendoCaptura, setViendoCaptura] = useState(false)
  const grupo = ESTADOS[pedido.estado]?.clase

  async function ejecutar(accion, mensaje) {
    setOcupado(true)
    try {
      reemplazar(await accion())
      mostrar(mensaje)
    } catch (e) {
      mostrar(e.message)
    } finally {
      setOcupado(false)
    }
  }

  const digital = Boolean(pedido.pago?.metodo) && pedido.pago.metodo !== 'EFECTIVO'

  const aceptar = () =>
    ejecutar(
      async () => {
        const aceptado = await api(`/pedidos/${pedido.id}/aceptar`, { metodo: 'POST', cuerpo: { minutos } })
        return digital ? aceptado : api(`/pedidos/${pedido.id}/preparar`, { metodo: 'POST' })
      },
      digital ? `Pedido #${pedido.id} aceptado. Esperando el pago del cliente` : `Pedido #${pedido.id} aceptado. ¡A cocinar!`
    )

  const confirmarPago = () =>
    ejecutar(async () => {
      await api(`/pedidos/${pedido.id}/confirmar-pago`, { metodo: 'POST' })
      return api(`/pedidos/${pedido.id}/preparar`, { metodo: 'POST' })
    }, `Pago confirmado. ¡A cocinar el #${pedido.id}!`)

  const pagoNoLlego = () => ejecutar(() => api(`/pedidos/${pedido.id}/pago-no-llego`, { metodo: 'POST' }), `Marcaste que el pago del #${pedido.id} no llegó. El cliente puede mostrarte su comprobante`)

  const listo = () => ejecutar(() => api(`/pedidos/${pedido.id}/listo`, { metodo: 'POST' }), `Le avisamos al cliente que el #${pedido.id} está listo`)
  const pideCodigo = Boolean(pedido.pideCodigo)
  const codigoListo = !pideCodigo || codigo.length === 4
  const entregado = () => {
    if (!codigoListo) return mostrar('Escribe el código de 4 números')
    ejecutar(() => api(`/pedidos/${pedido.id}/recogido`, { metodo: 'POST', cuerpo: { codigo } }), `Pedido #${pedido.id} entregado`)
  }
  const masTiempo = () =>
    ejecutar(
      () => api(`/pedidos/${pedido.id}/tiempo`, { metodo: 'PUT', cuerpo: { minutos: (pedido.tiempoPreparacion || 15) + 5 } }),
      'Le avisamos al cliente que necesitas 5 minutos más'
    )
  const rechazar = () => {
    setRechazando(false)
    ejecutar(() => api(`/pedidos/${pedido.id}/rechazar`, { metodo: 'POST', cuerpo: { motivo } }), `Pedido #${pedido.id} rechazado`)
  }

  const faltan = minutosRestantes(pedido, ahora)

  return (
    <article className={'pedido ' + (grupo === 'rec' ? 'rec ' : '') + (recientes.includes(pedido.id) ? 'nuevo-llegado' : '')}>
      <div className="fila entre">
        <h2>{nombreCorto(pedido.usuario)}</h2>
        <Estado estado={pedido.estado} />
      </div>
      <p className="mini">
        Pedido {pedido.id} · {haceCuanto(pedido.fecha, ahora)}
      </p>
      <ul className="productos-pedido">
        {pedido.detalles?.map((d) => (
          <li key={d.id}>
            <span className="cantidad">{d.cantidad}</span>
            {d.producto?.nombre}
          </li>
        ))}
      </ul>
      {pedido.notas && (
        <div className="aviso alerta">
          <StickyNote size={18} />
          {pedido.notas}
        </div>
      )}
      <div className="fila entre">
        <span className="sub">
          {pedido.pago?.metodo === 'EFECTIVO'
            ? 'Cobras en efectivo al entregar'
            : `${pedido.pago?.estado === 'PAGADO' ? 'Pagado con' : 'Pagará con'} ${METODOS[pedido.pago?.metodo] || 'app'}`}
        </span>
        <h3>{soles(pedido.total)}</h3>
      </div>

      {grupo === 'rec' && (
        <>
          <Cuenta limite={pedido.limiteAceptar} texto="Acepta en" alTerminar={recargar} />
          <span className="sub">¿En cuánto estará listo?</span>
          <div className="tiempos">
            {TIEMPOS.map((m) => (
              <button key={m} className={minutos === m ? 'activo' : ''} onClick={() => setMinutos(m)}>
                {m} min
              </button>
            ))}
          </div>
          <button className="boton principal ancho" onClick={aceptar} disabled={ocupado}>
            {ocupado ? <Loader2 className="giro" size={22} /> : <Check size={22} />}
            Aceptar · {minutos} min
          </button>
          <button className="boton peligro ancho chico" onClick={() => setRechazando(true)} disabled={ocupado}>
            Rechazar
          </button>
        </>
      )}

      {pedido.estado === 'ESPERANDO_PAGO' && (
        <>
          {pedido.pagoObservado ? (
            <div className="aviso alerta columna" style={{ gap: 2, alignItems: 'flex-start' }}>
              <b>Marcaste que el pago no llegó</b>
              <span>Si {nombreCorto(pedido.usuario)} te muestra su comprobante, puedes confirmarlo. Si no, el administrador lo revisa.</span>
              <span>N.º de operación: {pedido.referenciaPago}</span>
            </div>
          ) : pedido.pagoAvisado ? (
            <div className="aviso alerta columna" style={{ gap: 2, alignItems: 'flex-start' }}>
              <b>
                {nombreCorto(pedido.usuario)} dice que ya pagó {soles(pedido.total)}
              </b>
              <span>N.º de operación: {pedido.referenciaPago}</span>
              <span>Revísalo en tu {METODOS[pedido.pago?.metodo]} antes de confirmar.</span>
            </div>
          ) : (
            <>
              <div className="aviso info">
                Esperando que {nombreCorto(pedido.usuario)} pague {soles(pedido.total)} por {METODOS[pedido.pago?.metodo]}
              </div>
              <Cuenta limite={pedido.limitePago} texto="Tiene" alTerminar={recargar} />
            </>
          )}
          {pedido.tieneCaptura && (
            <button className="boton secundario" onClick={() => setViendoCaptura(true)}>
              <IconoImagen size={20} />
              Ver captura del pago
            </button>
          )}
          {viendoCaptura && <VerCaptura pedidoId={pedido.id} alCerrar={() => setViendoCaptura(false)} />}
          <div className={pedido.pagoAvisado && !pedido.pagoObservado ? 'dos' : ''}>
            {pedido.pagoAvisado && !pedido.pagoObservado && (
              <button className="boton peligro" onClick={() => setConfirmandoPago('nollego')} disabled={ocupado}>
                No me llegó
              </button>
            )}
            <button className="boton principal ancho" onClick={() => setConfirmandoPago('recibi')} disabled={ocupado}>
              {ocupado ? <Loader2 className="giro" size={22} /> : <Check size={22} />}
              {pedido.pagoObservado ? 'Ahora sí lo veo' : 'Recibí el pago'}
            </button>
          </div>
          {confirmandoPago === 'recibi' && (
            <Confirmar
              titulo={`¿Ya viste ${soles(pedido.total)} de ${nombreCorto(pedido.usuario)}?`}
              texto={`Revisa tu ${METODOS[pedido.pago?.metodo]} antes de confirmar. ${pedido.referenciaPago ? `Número de operación: ${pedido.referenciaPago}. ` : ''}Si confirmas, empiezas a preparar el pedido.`}
              textoConfirmar="Sí, ya lo recibí"
              peligro={false}
              alConfirmar={() => {
                setConfirmandoPago(null)
                confirmarPago()
              }}
              alCancelar={() => setConfirmandoPago(null)}
            />
          )}
          {confirmandoPago === 'nollego' && (
            <Confirmar
              titulo="¿No encontraste el pago?"
              texto={`${nombreCorto(pedido.usuario)} podrá mostrarte su comprobante en el puesto. Si no se resuelve, el administrador revisa el caso.`}
              textoConfirmar="Sí, no me llegó"
              alConfirmar={() => {
                setConfirmandoPago(null)
                pagoNoLlego()
              }}
              alCancelar={() => setConfirmandoPago(null)}
            />
          )}
        </>
      )}

      {grupo === 'pro' && pedido.estado !== 'ESPERANDO_PAGO' && (
        <>
          <div className="fila entre">
            <span className="sub fila" style={{ gap: 6 }}>
              <Clock size={16} />
              {faltan === null ? 'Preparando' : faltan > 0 ? `Faltan ${faltan} min` : `Atrasado ${Math.abs(faltan)} min`}
            </span>
            <button className="boton secundario chico" onClick={masTiempo} disabled={ocupado}>
              <Plus size={16} />5 min
            </button>
          </div>
          <div className={'progreso' + (faltan !== null && faltan < 0 ? ' tarde' : '')}>
            <div style={{ width: `${Math.round(avance(pedido, ahora) * 100)}%` }} />
          </div>
          <button className="boton listo ancho" onClick={listo} disabled={ocupado}>
            {ocupado ? <Loader2 className="giro" size={22} /> : <Check size={22} />}
            Ya está listo
          </button>
        </>
      )}

      {grupo === 'ok' && (
        <>
          <Cuenta limite={pedido.limiteRecoger} texto="Recoge en" />
          {pideCodigo ? (
            <div className="campo">
              <label htmlFor={`codigo-${pedido.id}`}>Código que te dice el cliente</label>
              <input
                id={`codigo-${pedido.id}`}
                className="codigo-entrada"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="• • • •"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </div>
          ) : (
            <div className="aviso info">Entrega a {nombreCorto(pedido.usuario)}</div>
          )}
          <button className="boton principal ancho" onClick={entregado} disabled={ocupado || !codigoListo}>
            {ocupado ? <Loader2 className="giro" size={22} /> : <Check size={22} />}
            Entregado al cliente
          </button>
        </>
      )}

      {rechazando && (
        <Modal titulo={`¿Rechazar el pedido #${pedido.id}?`} alCerrar={() => setRechazando(false)}>
          <p className="sub">¿Por qué?</p>
          <div className="lista" role="radiogroup">
            {MOTIVOS.map((m) => (
              <label key={m} className="tarjeta casilla" style={{ cursor: 'pointer', color: 'var(--t1)' }}>
                <input type="radio" name={`motivo-${pedido.id}`} checked={motivo === m} onChange={() => setMotivo(m)} />
                {m}
              </label>
            ))}
          </div>
          <div className="dos">
            <button className="boton secundario" onClick={() => setRechazando(false)}>
              Volver
            </button>
            <button className="boton peligro" onClick={rechazar}>
              Sí, rechazar
            </button>
          </div>
        </Modal>
      )}
    </article>
  )
}

function Agotados() {
  const mostrar = useAviso()
  const [productos, setProductos] = useState(null)

  useEffect(() => {
    api('/productos/mios')
      .then(setProductos)
      .catch(() => setProductos([]))
  }, [])

  async function alternar(producto) {
    try {
      const actualizado = await api(`/productos/${producto.id}/disponible`, { metodo: 'PUT', consulta: { valor: !producto.disponible } })
      setProductos((lista) => lista.map((p) => (p.id === actualizado.id ? { ...p, disponible: actualizado.disponible } : p)))
      mostrar(actualizado.disponible ? `${actualizado.nombre}: disponible otra vez` : `${actualizado.nombre}: agotado`)
    } catch (e) {
      mostrar(e.message)
    }
  }

  if (!productos || productos.length === 0) return null

  return (
    <section className="tarjeta columna" style={{ gap: 8 }}>
      <div className="fila entre">
        <h2>¿Se acabó algo?</h2>
        <span className="mini">Toca para agotar</span>
      </div>
      <div className="fila envolver" style={{ gap: 8 }}>
        {productos.map((p) => (
          <button key={p.id} type="button" className={'chip' + (p.disponible ? '' : ' agotado')} onClick={() => alternar(p)}>
            {p.nombre}
          </button>
        ))}
      </div>
    </section>
  )
}

export default function PedidosNegocio() {
  const { negocio, pedidos, cargandoPedidos, setAlerta } = useNegocio()
  const [filtro, setFiltro] = useState('')
  const ahora = useAhora()
  const movil = useEsMovil()

  useEffect(() => {
    setAlerta(false)
  }, [setAlerta])

  const de = (clave) =>
    pedidos
      .filter((p) => ESTADOS[p.estado]?.clase === clave)
      .sort((a, b) => (clave === 'rec' ? b.id - a.id : a.id - b.id))

  return (
    <>
      <h1>Pedidos de hoy</h1>
      {!negocio.abierto && (
        <div className="aviso alerta">{negocio.motivoCierre ? `${negocio.motivoCierre}. Toca “Cerrado” para abrir.` : 'Tu puesto está cerrado. Toca “Cerrado” para abrir.'}</div>
      )}

      <div className="contadores">
        {GRUPOS.map((g) => (
          <button
            key={g.clave}
            className={'contador' + (movil && filtro === g.clave ? ' marcado' : '')}
            onClick={() => setFiltro(filtro === g.clave ? '' : g.clave)}
          >
            <b key={de(g.clave).length} className="salto" style={{ color: g.color }}>
              {de(g.clave).length}
            </b>
            {g.titulo}
          </button>
        ))}
      </div>

      {!movil && <Agotados />}

      {cargandoPedidos ? (
        <Cargando />
      ) : movil ? (
        <div className="lista tablero-lista">
          {GRUPOS.filter((g) => !filtro || filtro === g.clave)
            .flatMap((g) => de(g.clave))
            .map((p) => (
              <TarjetaPedido key={p.id} pedido={p} ahora={ahora} />
            ))}
          {pedidos.length === 0 && <Vacio>Sin pedidos por ahora. Sonará un aviso.</Vacio>}
        </div>
      ) : (
        <div className="columnas">
          {GRUPOS.map((g) => (
            <section key={g.clave} className="lista">
              <div className="columna-cab" style={{ borderColor: g.color }}>
                <span>{g.titulo}</span>
                <span className={'estado ' + g.clave}>{de(g.clave).length}</span>
              </div>
              {de(g.clave).map((p) => (
                <TarjetaPedido key={p.id} pedido={p} ahora={ahora} />
              ))}
              {de(g.clave).length === 0 && <Vacio>{g.vacio}</Vacio>}
            </section>
          ))}
        </div>
      )}

      {movil && <Agotados />}
    </>
  )
}
