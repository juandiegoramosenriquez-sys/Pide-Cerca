import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Crosshair, Heart, List, Loader2, Map as IconoMapa, MapPin, Search, Star, X } from 'lucide-react'
import { api } from '../../api'
import { Foto } from '../../componentes/Foto'
import Mapa, { buscarZona, pedirGps } from '../../componentes/Mapa'
import { Cargando, Error, Modal, Vacio } from '../../componentes/Ui'
import { distancia, iniciales } from '../../util/formato'
import { useAjustes } from '../../util/ajustes'
import { aPie } from '../../util/ubicacion'
import PedidoEnCurso from '../../componentes/PedidoEnCurso'
import EstadoSolicitud from '../../componentes/EstadoSolicitud'
import { useCliente } from './Cliente'

const CENTRO_LIMA = { lat: -12.0464, lng: -77.0428, nombre: 'Centro de Lima', porDefecto: true }

const RADIOS = [
  { valor: 500, texto: '500 m' },
  { valor: 1000, texto: '1 km' },
  { valor: 3000, texto: '3 km' },
  { valor: 0, texto: 'Todos' }
]

function leerPreferencia(clave, porDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? porDefecto
  } catch {
    return porDefecto
  }
}

function guardarPreferencia(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    return
  }
}

export default function Inicio() {
  const navegar = useNavigate()
  const ajustes = useAjustes()
  const { favoritos } = useCliente()
  const [soloFavoritos, setSoloFavoritos] = useState(false)
  const [negocios, setNegocios] = useState(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [punto, setPunto] = useState(() => leerPreferencia('pidecerca_punto', CENTRO_LIMA))
  const [radio, setRadio] = useState(() => leerPreferencia('pidecerca_radio', 0))
  const [vista, setVista] = useState(() => leerPreferencia('pidecerca_vista', 'lista'))
  const [buscandoZona, setBuscandoZona] = useState(false)
  const [usandoGps, setUsandoGps] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [grupo, setGrupo] = useState('abiertos')

  useEffect(() => {
    if (punto.nombre !== 'Mi ubicación' && !punto.porDefecto) return
    pedirGps()
      .then((u) => elegirPunto({ ...u, nombre: 'Mi ubicación' }))
      .catch(() => {})
  }, [])

  function elegirPunto(nuevo) {
    setPunto(nuevo)
    guardarPreferencia('pidecerca_punto', nuevo)
  }

  async function usarGps() {
    setError('')
    setUsandoGps(true)
    try {
      const u = await pedirGps()
      elegirPunto({ ...u, nombre: 'Mi ubicación' })
      if (!radio) cambiarRadio(1000)
    } catch (e) {
      setError(e.message)
    } finally {
      setUsandoGps(false)
    }
  }

  async function irAZona(valor) {
    setError('')
    setBuscandoZona(true)
    try {
      elegirPunto(await buscarZona(valor))
      setTexto('')
      if (!radio) cambiarRadio(3000)
      setBuscando(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBuscandoZona(false)
    }
  }

  function cambiarRadio(valor) {
    setRadio(valor)
    guardarPreferencia('pidecerca_radio', valor)
  }

  function cambiarVista(valor) {
    setVista(valor)
    guardarPreferencia('pidecerca_vista', valor)
  }

  useEffect(() => {
    let vigente = true
    const espera = setTimeout(async () => {
      try {
        const lista = await api('/negocios', { consulta: { q: texto.trim(), lat: punto.lat, lng: punto.lng, radio: radio || undefined } })
        if (!vigente) return
        setNegocios(lista)
        setError('')
      } catch (e) {
        if (vigente) setError(e.message)
      }
    }, texto ? 350 : 0)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [texto, punto, radio])

  useEffect(() => {
    const intervalo = setInterval(() => {
      api('/negocios', { consulta: { q: texto.trim(), lat: punto.lat, lng: punto.lng, radio: radio || undefined } })
        .then(setNegocios)
        .catch(() => {})
    }, 20000)
    return () => clearInterval(intervalo)
  }, [texto, punto, radio])

  const visibles = (negocios || []).filter((n) => !soloFavoritos || favoritos.includes(n.id)).sort((a, b) => Number(Boolean(b.abierto)) - Number(Boolean(a.abierto)))
  const esGps = punto.nombre === 'Mi ubicación'
  const sinUbicacion = Boolean(punto.porDefecto)
  const abiertos = visibles.filter((n) => n.abierto)
  const cerrados = visibles.filter((n) => !n.abierto)
  const lista = grupo === 'abiertos' ? abiertos : cerrados
  const textoRadio = RADIOS.find((r) => r.valor === radio)?.texto
  const lugar = `${sinUbicacion ? 'Activa tu ubicación' : esGps ? 'Cerca de ti' : punto.nombre}${radio ? ' · ' + textoRadio : ''}`

  return (
    <>
      <h1>¿Qué se te antoja hoy?</h1>

      <EstadoSolicitud />

      <PedidoEnCurso />

      {sinUbicacion && (
        <div className="aviso info columna" style={{ gap: 10 }}>
          <span>Activa tu ubicación para ver qué tan cerca está cada puesto.</span>
          <button type="button" className="boton secundario" onClick={usarGps} disabled={usandoGps}>
            {usandoGps ? <Loader2 className="giro" size={20} /> : <Crosshair size={20} />}
            Activar mi ubicación
          </button>
        </div>
      )}

      <div className="busqueda-compacta">
        <button type="button" className="busqueda-boton" onClick={() => setBuscando(true)}>
          <Search size={20} />
          <span className="busqueda-boton-texto">
            <b>{texto || 'Buscar comida, puesto o zona'}</b>
            <small>
              <MapPin size={13} />
              {lugar}
            </small>
          </span>
        </button>
        {texto && (
          <button type="button" className="boton-icono" onClick={() => setTexto('')} aria-label="Quitar búsqueda">
            <X size={20} />
          </button>
        )}
        <button
          type="button"
          className={'boton-icono' + (soloFavoritos ? ' activo' : '')}
          onClick={() => setSoloFavoritos(!soloFavoritos)}
          aria-pressed={soloFavoritos}
          aria-label="Solo mis favoritos"
        >
          <Heart size={20} fill={soloFavoritos ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className="boton-icono"
          onClick={() => cambiarVista(vista === 'lista' ? 'mapa' : 'lista')}
          aria-label={vista === 'lista' ? 'Ver en el mapa' : 'Ver en lista'}
        >
          {vista === 'lista' ? <IconoMapa size={20} /> : <List size={20} />}
        </button>
      </div>

      <Error>{error}</Error>

      {negocios === null ? (
        <Cargando />
      ) : (
        <>
          {vista === 'mapa' && (
            <div className="mapa-borde">
              <Mapa puestos={lista} yo={sinUbicacion ? null : punto} radio={radio} alto={360} alElegir={(n) => navegar(`/puesto/${n.id}`)} />
            </div>
          )}

          <div className="segmento" role="tablist" aria-label="Abiertos o cerrados">
            <button type="button" role="tab" aria-selected={grupo === 'abiertos'} className={grupo === 'abiertos' ? 'activo' : ''} onClick={() => setGrupo('abiertos')}>
              <span className="punto-vivo" />
              Abiertos{negocios ? ` · ${abiertos.length}` : ''}
            </button>
            <button type="button" role="tab" aria-selected={grupo === 'cerrados'} className={grupo === 'cerrados' ? 'activo' : ''} onClick={() => setGrupo('cerrados')}>
              Cerrados{negocios ? ` · ${cerrados.length}` : ''}
            </button>
          </div>

          {lista.length === 0 ? (
            <Vacio>
              {grupo === 'abiertos'
                ? 'Ningún puesto abierto ahora por aquí. Prueba con otra distancia.'
                : 'No hay puestos cerrados por aquí.'}
            </Vacio>
          ) : (
            <div className={'lista puestos' + (grupo === 'cerrados' ? ' cerrados' : '')}>
              {lista.map((n) => (
                <TarjetaPuesto key={n.id} negocio={n} favorito={favoritos.includes(n.id)} sinUbicacion={sinUbicacion} lejos={esGps && n.distanciaMetros > ajustes.distanciaMaximaMetros} alElegir={() => navegar(`/puesto/${n.id}`)} />
              ))}
            </div>
          )}
        </>
      )}

      {buscando && (
        <Modal titulo="Buscar" alCerrar={() => setBuscando(false)}>
          <form
            className="columna"
            style={{ gap: 10 }}
            onSubmit={(e) => {
              e.preventDefault()
              setBuscando(false)
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={20} style={{ position: 'absolute', left: 14, top: 16, color: 'var(--t3)' }} />
              <input
                className="buscador"
                style={{ paddingLeft: 44 }}
                placeholder="Comida, puesto o zona…"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                aria-label="Buscar comida, puesto o zona"
                autoFocus
              />
            </div>
            {texto.trim() && (
              <button type="button" className="boton secundario ancho" onClick={() => irAZona(texto.trim())} disabled={buscandoZona}>
                {buscandoZona ? <Loader2 className="giro" size={20} /> : <MapPin size={20} />}
                Ir a la zona “{texto.trim()}”
              </button>
            )}
            <button type="button" className="boton secundario ancho" onClick={usarGps} disabled={usandoGps}>
              {usandoGps ? <Loader2 className="giro" size={20} /> : <Crosshair size={20} />}
              {esGps ? 'Cerca de ti · actualizar' : 'Usar mi ubicación'}
            </button>
            {!esGps && <span className="mini">Buscando cerca de: {punto.nombre}</span>}
          </form>

          <div className="columna" style={{ gap: 8 }}>
            <span className="mini" style={{ fontWeight: 700 }}>Distancia</span>
            <div className="segmento chico" role="group" aria-label="Distancia">
              {RADIOS.map((r) => (
                <button key={r.valor} type="button" className={radio === r.valor ? 'activo' : ''} aria-pressed={radio === r.valor} onClick={() => cambiarRadio(r.valor)}>
                  {r.texto}
                </button>
              ))}
            </div>
          </div>

          <Error>{error}</Error>

          <button type="button" className="boton principal ancho" onClick={() => setBuscando(false)}>
            {abiertos.length ? `Ver ${abiertos.length} ${abiertos.length === 1 ? 'abierto' : 'abiertos'}` : 'Ver resultados'}
          </button>
        </Modal>
      )}
    </>
  )
}

function TarjetaPuesto({ negocio: n, alElegir, lejos, favorito, sinUbicacion }) {
  return (
    <button className="tarjeta tocable fila tarjeta-puesto" onClick={alElegir}>
      <Foto src={n.imagen} tamano={64} radio={12} texto={iniciales(n.nombre)} />
      <span className="puesto-info">
        <h3>
          {favorito && <Heart size={14} fill="currentColor" style={{ marginRight: 6, verticalAlign: -1 }} />}
          {n.nombre}
        </h3>
        <span className="sub">
          {[n.tipoComida, n.tiempoEstimado ? `Listo en ${n.tiempoEstimado} min` : null].filter(Boolean).join(' · ')}
        </span>
        {n.totalCalificaciones > 0 && (
          <span className="mini">
            <Star size={12} fill="currentColor" style={{ verticalAlign: -1 }} /> {n.promedioCalificacion}
          </span>
        )}
        {n.ubicacionEnVivo && n.abierto ? (
          <span className="en-vivo">En vivo</span>
        ) : (
          n.direccion && <span className="mini">{n.direccion}</span>
        )}
      </span>
      {!sinUbicacion && distancia(n.distanciaMetros) && (
        <span className="puesto-distancia">
          {lejos ? distancia(n.distanciaMetros) : aPie(n.distanciaMetros)}
          <small>{lejos ? 'Muy lejos' : `a pie · ${distancia(n.distanciaMetros)}`}</small>
        </span>
      )}
    </button>
  )
}
