import { useEffect, useState } from 'react'
import { LifeBuoy, Lock, MapPin, Monitor, Store, User } from 'lucide-react'
import { api } from '../../api'
import { useAviso } from '../../contexto/Aviso'
import { SubirFoto } from '../../componentes/Foto'
import CamposCobros, { aSolicitud, desdeRespuesta, errorCobros } from '../../componentes/CamposCobros'
import MiCuenta, { AyudaCuenta, PantallaCuenta } from '../../componentes/MiCuenta'
import SelectorUbicacion from '../../componentes/SelectorUbicacion'
import SelectorHorario, { horarioDe } from '../../componentes/SelectorHorario'
import { BotonCarga, Error, Interruptor } from '../../componentes/Ui'
import { fechaLarga, haceCuanto, horarioError } from '../../util/formato'
import { urlImagen } from '../../util/imagen'
import { useNegocio } from './Negocio'

const PESTANAS = [
  { clave: 'puesto', texto: 'Puesto', icono: Store },
  { clave: 'ubicacion', texto: 'Ubicación', icono: MapPin },
  { clave: 'cuenta', texto: 'Cuenta', icono: User },
  { clave: 'pantalla', texto: 'Pantalla', icono: Monitor },
  { clave: 'ayuda', texto: 'Ayuda', icono: LifeBuoy }
]

function datosDe(negocio) {
  return {
    nombre: negocio.nombre || '',
    tipoComida: negocio.tipoComida || '',
    descripcion: negocio.descripcion || '',
    direccion: negocio.direccion || '',
    telefono: negocio.telefono || '',
    horario: negocio.horario || '',
    ...horarioDe(negocio),
    imagen: negocio.imagen || '',
    tiempoEstimado: negocio.tiempoEstimado || 15,
    latitud: negocio.latitud ?? '',
    longitud: negocio.longitud ?? ''
  }
}

function useGuardarPuesto() {
  const { negocio, setNegocio } = useNegocio()
  const mostrar = useAviso()
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  async function guardar(cambios) {
    const datos = { ...datosDe(negocio), ...cambios }
    setError('')
    if (!datos.nombre.trim()) return setError('Escribe el nombre del puesto')
    if (horarioError(datos)) return setError(horarioError(datos))
    setGuardando(true)
    try {
      const n = await api('/negocios/mio', {
        metodo: 'PUT',
        cuerpo: {
          ...datos,
          tiempoEstimado: Number(datos.tiempoEstimado) || null,
          latitud: datos.latitud === '' ? null : Number(datos.latitud),
          longitud: datos.longitud === '' ? null : Number(datos.longitud)
        }
      })
      setNegocio(n)
      mostrar('Guardado')
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return { guardar, guardando, error }
}

function PestanaPuesto() {
  const { negocio, setNegocio } = useNegocio()
  const mostrar = useAviso()
  const [datos, setDatos] = useState(() => datosDe(negocio))
  const { guardar, guardando, error } = useGuardarPuesto()
  const cambiar = (c, v) => setDatos((d) => ({ ...d, [c]: v }))
  const nombreBloqueado = negocio.proximoCambioNombre

  return (
    <form
      className="columna"
      style={{ gap: 16 }}
      onSubmit={(e) => {
        e.preventDefault()
        guardar(datos)
      }}
    >
      <section className="tarjeta formulario">
        <h2>Foto del puesto</h2>
        <SubirFoto valor={datos.imagen} alCambiar={(v) => cambiar('imagen', v)} texto="Agregar foto del puesto" alto={180} />
      </section>

      <section className="tarjeta formulario">
        <h2>Datos</h2>
        <div className="campo">
          <label htmlFor="mp-nombre" className="fila entre">
            Nombre
            {nombreBloqueado && (
              <span className="fila mini" style={{ gap: 4 }}>
                <Lock size={13} />
                hasta el {fechaLarga(nombreBloqueado)}
              </span>
            )}
          </label>
          <input id="mp-nombre" value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} disabled={Boolean(nombreBloqueado)} />
          {!nombreBloqueado && <span className="ayuda">1 vez cada 15 días</span>}
        </div>
        <div className="campo">
          <label htmlFor="mp-tipo">Qué vendes</label>
          <input id="mp-tipo" value={datos.tipoComida} onChange={(e) => cambiar('tipoComida', e.target.value)} placeholder="Salchipapas, pollo frito…" />
        </div>
        <div className="campo">
          <label htmlFor="mp-desc">Descripción</label>
          <textarea id="mp-desc" value={datos.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} />
        </div>
      </section>

      <section className="tarjeta formulario">
        <h2>Atención</h2>
        <div className="campo">
          <label>Horario</label>
          <SelectorHorario valor={datos} alCambiar={(h) => setDatos((d) => ({ ...d, ...h }))} />
        </div>
        <div className="fila entre">
          <div>
            <b>Abrir y cerrar solo</b>
            <p className="mini">Se abre a tu hora si tienes la app abierta y se cierra al terminar. Si cierras tú antes, no se vuelve a abrir ese día.</p>
          </div>
          <Interruptor
            encendido={Boolean(negocio.aperturaAutomatica)}
            etiqueta="Abrir y cerrar solo con mi horario"
            alCambiar={async () => {
              try {
                const n = await api('/negocios/mio/automatico', { metodo: 'PUT', consulta: { valor: !negocio.aperturaAutomatica } })
                setNegocio(n)
                mostrar(n.aperturaAutomatica ? 'Tu puesto se abrirá y cerrará solo' : 'Ahora abres y cierras tú')
              } catch (e) {
                mostrar(e.message)
              }
            }}
          />
        </div>
        <div className="dos" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="campo">
            <label htmlFor="mp-min">Minutos</label>
            <input id="mp-min" inputMode="numeric" value={datos.tiempoEstimado} onChange={(e) => cambiar('tiempoEstimado', e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="mp-tel">Teléfono</label>
            <input id="mp-tel" inputMode="tel" value={datos.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
          </div>
        </div>
      </section>

      <Error>{error}</Error>
      <BotonCarga cargando={guardando}>Guardar cambios</BotonCarga>
    </form>
  )
}

function Cobros() {
  const mostrar = useAviso()
  const [valor, setValor] = useState(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    api('/negocios/mio/cobros')
      .then((r) => setValor(desdeRespuesta(r)))
      .catch((e) => setError(e.message))
  }, [])

  async function guardar(e) {
    e.preventDefault()
    setError('')
    const problema = errorCobros(valor)
    if (problema) return setError(problema)
    setGuardando(true)
    try {
      setValor(desdeRespuesta(await api('/negocios/mio/cobros', { metodo: 'PUT', cuerpo: aSolicitud(valor) })))
      mostrar('Cobros guardados')
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  if (!valor) return error ? <Error>{error}</Error> : null

  return (
    <form className="tarjeta formulario" onSubmit={guardar}>
      <h2>Cobros</h2>
      <p className="sub">Elige cómo te pagan tus clientes. Solo verán las formas que aceptes.</p>
      {aSolicitud(valor).metodos.length > 0 &&
        (valor.verificado ? (
          <div className="aviso info">Tus cobros están verificados. Los clientes ven la marca “Verificado”.</div>
        ) : (
          <div className="aviso info">Tus cobros todavía no están verificados. El administrador los revisará. Si cambias un número, se vuelve a revisar.</div>
        ))}
      <CamposCobros valor={valor} alCambiar={setValor} />
      <Error>{error}</Error>
      <BotonCarga cargando={guardando}>Guardar cobros</BotonCarga>
    </form>
  )
}

function PestanaUbicacion() {
  const { negocio, compartir, setCompartir, errorGps } = useNegocio()
  const mostrar = useAviso()
  const [datos, setDatos] = useState(() => datosDe(negocio))
  const { guardar, guardando, error } = useGuardarPuesto()
  const transmitiendo = compartir && negocio.abierto

  return (
    <div className="columna" style={{ gap: 16 }}>
      <section className="tarjeta columna">
        <div className="fila entre">
          <div>
            <h2>En vivo</h2>
            <p className="mini">Para carretillas</p>
          </div>
          <Interruptor
            encendido={compartir}
            etiqueta="Compartir mi ubicación en vivo"
            alCambiar={() => {
              setCompartir(!compartir)
              mostrar(!compartir ? 'Ubicación en vivo activada' : 'Ubicación en vivo apagada')
            }}
          />
        </div>
        {transmitiendo && <span className="en-vivo">Compartiendo · {haceCuanto(negocio.ubicacionActualizada) || 'ahora'}</span>}
        {compartir && !negocio.abierto && <div className="aviso alerta">Abre tu puesto para compartir.</div>}
        {errorGps && <div className="aviso error">{errorGps}</div>}
      </section>

      <form
        className="tarjeta formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar({ latitud: datos.latitud, longitud: datos.longitud, direccion: datos.direccion })
        }}
      >
        <h2>Ubicación fija</h2>
        <SelectorUbicacion latitud={datos.latitud} longitud={datos.longitud} alCambiar={(c) => setDatos((d) => ({ ...d, ...c }))} />
        <div className="campo">
          <label htmlFor="mp-dir">Dirección</label>
          <input id="mp-dir" value={datos.direccion} onChange={(e) => setDatos((d) => ({ ...d, direccion: e.target.value }))} />
        </div>
        <Error>{error}</Error>
        <BotonCarga cargando={guardando}>Guardar ubicación</BotonCarga>
      </form>
    </div>
  )
}

export default function MiPuesto() {
  const { negocio } = useNegocio()
  const [pestana, setPestana] = useState('puesto')
  const foto = urlImagen(negocio.imagen)

  return (
    <>
      <section className={'perfil-cabecera' + (foto ? ' con-foto' : '')}>
        {foto && <img src={foto} alt="" />}
        <div className="perfil-cabecera-texto">
          <h1>{negocio.nombre}</h1>
          <div className="fila entre">
            <span>{negocio.tipoComida}</span>
            <span className={'estado ' + (negocio.abierto ? 'ok' : 'ent')}>{negocio.abierto ? 'Abierto' : 'Cerrado'}</span>
          </div>
        </div>
      </section>

      <div className="segmento" role="tablist" aria-label="Secciones de mi puesto">
        {PESTANAS.map((p) => (
          <button key={p.clave} type="button" role="tab" aria-selected={pestana === p.clave} className={pestana === p.clave ? 'activo' : ''} onClick={() => setPestana(p.clave)}>
            <p.icono size={18} />
            {p.texto}
          </button>
        ))}
      </div>

      {pestana === 'puesto' && (
        <>
          <PestanaPuesto />
          <Cobros />
        </>
      )}
      {pestana === 'ubicacion' && <PestanaUbicacion />}
      {pestana === 'cuenta' && <MiCuenta />}
      {pestana === 'pantalla' && <PantallaCuenta />}
      {pestana === 'ayuda' && <AyudaCuenta />}
    </>
  )
}
