import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { api } from '../api'
import { Cargando, Error, Modal, Vacio } from './Ui'
import { fechaCompleta, haceCuanto } from '../util/formato'
import AvisosCelular from './AvisosCelular'

const PERIODOS = [
  { clave: 'todos', texto: 'Todos' },
  { clave: 'hoy', texto: 'Hoy' },
  { clave: 'ayer', texto: 'Ayer' },
  { clave: 'semana', texto: '7 días' }
]

function claveDia(valor) {
  const f = new Date(valor)
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`
}

function diasAtras(dias) {
  const f = new Date()
  f.setDate(f.getDate() - dias)
  return claveDia(f)
}

function tituloDia(clave) {
  if (clave === diasAtras(0)) return 'Hoy'
  if (clave === diasAtras(1)) return 'Ayer'
  const [anio, mes, dia] = clave.split('-').map(Number)
  const opciones = { weekday: 'long', day: 'numeric', month: 'long' }
  if (anio !== new Date().getFullYear()) opciones.year = 'numeric'
  const texto = new Date(anio, mes - 1, dia).toLocaleDateString('es-PE', opciones)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function enPeriodo(aviso, periodo, fecha) {
  const dia = claveDia(aviso.fecha)
  if (fecha) return dia === fecha
  if (periodo === 'hoy') return dia === diasAtras(0)
  if (periodo === 'ayer') return dia === diasAtras(1)
  if (periodo === 'semana') return dia >= diasAtras(6)
  return true
}

export default function ListaAvisos({ version = 0, alActualizar, filtrar = () => true, alAbrirPedido, alAbrirPuesto, textoVacio }) {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [recargar, setRecargar] = useState(0)
  const [abierto, setAbierto] = useState(null)
  const [periodo, setPeriodo] = useState('todos')
  const [fecha, setFecha] = useState('')

  useEffect(() => {
    api('/notificaciones')
      .then((todas) => setLista(todas.filter(filtrar)))
      .catch((e) => setError(e.message))
  }, [version, recargar])

  async function abrir(n) {
    setAbierto(n)
    if (!n.leida) {
      try {
        await api(`/notificaciones/${n.id}/leer`, { metodo: 'PUT' })
      } catch {
        return
      }
      alActualizar?.()
      setRecargar((r) => r + 1)
    }
  }

  async function leerTodas() {
    try {
      await Promise.all(lista.filter((n) => !n.leida).map((n) => api(`/notificaciones/${n.id}/leer`, { metodo: 'PUT' })))
      alActualizar?.()
      setRecargar((r) => r + 1)
    } catch (e) {
      setError(e.message)
    }
  }

  if (!lista) return error ? <Error>{error}</Error> : <Cargando />

  const grupos = new Map()
  lista
    .filter((n) => enPeriodo(n, periodo, fecha))
    .forEach((n) => {
      const dia = claveDia(n.fecha)
      grupos.set(dia, [...(grupos.get(dia) || []), n])
    })

  function elegirPeriodo(clave) {
    setFecha('')
    setPeriodo(clave)
  }

  return (
    <>
      <div className="fila entre">
        <h1>Avisos</h1>
        {lista.some((n) => !n.leida) && (
          <button className="boton secundario chico" onClick={leerTodas}>
            Marcar todo como leído
          </button>
        )}
      </div>
      <AvisosCelular />
      {lista.length > 0 && (
        <div className="filtro-fecha">
          <div className="chips" role="group" aria-label="Filtrar avisos por fecha">
            {PERIODOS.map((p) => (
              <button key={p.clave} type="button" className={'chip' + (!fecha && periodo === p.clave ? ' activo' : '')} aria-pressed={!fecha && periodo === p.clave} onClick={() => elegirPeriodo(p.clave)}>
                {p.texto}
              </button>
            ))}
          </div>
          <label className="filtro-dia">
            <span>Día</span>
            <input type="date" value={fecha} max={diasAtras(0)} onChange={(e) => setFecha(e.target.value)} />
          </label>
        </div>
      )}
      {grupos.size === 0 ? (
        <Vacio>{lista.length === 0 ? textoVacio : 'No hay avisos en esa fecha.'}</Vacio>
      ) : (
        [...grupos].map(([dia, avisos]) => (
          <section key={dia} className="columna" style={{ gap: 8 }}>
            <h2 className="dia-titulo">{tituloDia(dia)}</h2>
            <div className="lista">
              {avisos.map((n) => (
                <button
                  key={n.id}
                  className="tarjeta tocable fila"
                  style={{ gap: 14, alignItems: 'flex-start', background: n.leida ? undefined : 'var(--cont)', color: n.leida ? undefined : 'var(--cont-t)' }}
                  onClick={() => abrir(n)}
                >
                  <Bell size={22} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span className="columna" style={{ gap: 2, minWidth: 0, flex: 1 }}>
                    <span className="fila entre" style={{ alignItems: 'flex-start' }}>
                      <h3>{n.titulo}</h3>
                      {!n.leida && <span className="estado rec">Sin leer</span>}
                    </span>
                    <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.mensaje}</span>
                    <span className="mini">{haceCuanto(n.fecha)}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))
      )}
      {abierto && (
        <Modal titulo={abierto.titulo} alCerrar={() => setAbierto(null)}>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{abierto.mensaje}</p>
          <div className="columna" style={{ gap: 0 }}>
            <div className="ficha-dato">
              <span>Llegó</span>
              <b>{fechaCompleta(abierto.fecha)}</b>
            </div>
            {abierto.pedido?.id && (
              <div className="ficha-dato">
                <span>Pedido</span>
                <b>{abierto.pedido.id}</b>
              </div>
            )}
          </div>
          {abierto.pedido?.id && alAbrirPedido && (
            <button className="boton principal ancho" onClick={() => alAbrirPedido(abierto.pedido.id)}>
              Ver el pedido
            </button>
          )}
          {abierto.negocioId && alAbrirPuesto && (
            <button className="boton principal ancho" onClick={() => alAbrirPuesto(abierto.negocioId)}>
              Ver el puesto
            </button>
          )}
          <button className="boton secundario ancho" onClick={() => setAbierto(null)}>
            Cerrar
          </button>
        </Modal>
      )}
    </>
  )
}
