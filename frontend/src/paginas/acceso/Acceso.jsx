import { useEffect, useState } from 'react'
import { googleListo, irAGoogle, respuestaDeGoogle } from '../../util/supabase'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Store } from 'lucide-react'
import { inicioDe, useSesion } from '../../contexto/Sesion'
import { useRolVisual } from '../../contexto/Tema'
import { BotonTema } from '../../componentes/Marco'
import CamposCobros, { COBROS_INICIAL, aSolicitud, errorCobros } from '../../componentes/CamposCobros'
import SelectorUbicacion from '../../componentes/SelectorUbicacion'
import { BotonCarga, Error } from '../../componentes/Ui'
import SelectorHorario, { HORARIO_INICIAL } from '../../componentes/SelectorHorario'
import { horarioError, horarioTexto } from '../../util/formato'
import { pedirPermisoNotificaciones } from '../../util/sonido'

function Cabecera() {
  return (
    <div className="fila entre">
      <div className="logo">
        Pide<span>Cerca</span>
      </div>
      <div style={{ color: 'var(--t2)' }}>
        <BotonTema />
      </div>
    </div>
  )
}

function BotonGoogle() {
  const { ingresarConGoogle } = useSesion()
  const navegar = useNavigate()
  const [aviso, setAviso] = useState(false)
  const [error, setError] = useState('')
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    const respuesta = respuestaDeGoogle()
    if (!respuesta) return
    if (respuesta.fallo) {
      setError(respuesta.fallo)
      return
    }
    setEntrando(true)
    ingresarConGoogle(respuesta.token)
      .then((usuario) => navegar(inicioDe(usuario.rol), { replace: true }))
      .catch((e) => {
        setError(e.message)
        setEntrando(false)
      })
  }, [])

  return (
    <div className="columna" style={{ gap: 8 }}>
      <button type="button" className="boton secundario ancho boton-google" disabled={entrando} onClick={() => (googleListo ? irAGoogle() : setAviso(true))}>
        <span className="marca-g" aria-hidden="true">G</span>
        {entrando ? 'Entrando…' : 'Continuar con Google'}
      </button>
      {googleListo && <span className="mini" style={{ textAlign: 'center' }}>Para clientes. Al continuar aceptas el <Link to="/privacidad" target="_blank">aviso de privacidad</Link> y los <Link to="/terminos" target="_blank">términos</Link>.</span>}
      {aviso && <div className="aviso info">Muy pronto podrás entrar con Google. Por ahora usa tu correo.</div>}
      <Error>{error}</Error>
    </div>
  )
}

function CampoClave({ id, valor, alCambiar, etiqueta = 'Contraseña', nueva = false }) {
  const [ver, setVer] = useState(false)
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type={ver ? 'text' : 'password'}
          autoComplete={nueva ? 'new-password' : 'current-password'}
          value={valor}
          onChange={(e) => alCambiar(e.target.value)}
          style={{ paddingRight: 52 }}
        />
        <button
          type="button"
          onClick={() => setVer(!ver)}
          aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          style={{ position: 'absolute', right: 6, top: 4, width: 44, height: 44, border: 0, background: 'none', color: 'var(--t2)' }}
        >
          {ver ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  )
}

function AvisoPrivacidad({ acepto, alCambiar }) {
  return (
    <label className="casilla">
      <input type="checkbox" checked={acepto} onChange={(e) => alCambiar(e.target.checked)} />
      <span>
        Acepto el{' '}
        <Link to="/privacidad" target="_blank">aviso de privacidad</Link> (Ley N.° 29733) y los{' '}
        <Link to="/terminos" target="_blank">términos de uso</Link>.
      </span>
    </label>
  )
}

export function Ingresar() {
  useRolVisual('neutro')
  const { ingresar } = useSesion()
  const navegar = useNavigate()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setError('')
    if (!correo.trim() || !password) return setError('Escribe tu correo y tu contraseña')
    setEnviando(true)
    try {
      const usuario = await ingresar(correo.trim(), password)
      pedirPermisoNotificaciones()
      navegar(inicioDe(usuario.rol), { replace: true })
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <Cabecera />
        <div className="centrado">
          <h1>Pide antes, recoge sin esperar</h1>
          <p className="sub">Comida cerca de ti, sin colas.</p>
        </div>
        <form className="tarjeta formulario" onSubmit={enviar}>
          <Error>{error}</Error>
          <div className="campo">
            <label htmlFor="correo">Correo</label>
            <input id="correo" type="email" autoComplete="username" placeholder="tucorreo@gmail.com" value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </div>
          <CampoClave id="clave" valor={password} alCambiar={setPassword} />
          <BotonCarga cargando={enviando}>Entrar</BotonCarga>
        </form>
        <p className="sub centrado">
          ¿No tienes cuenta? <Link to="/registro">Regístrate gratis</Link>
        </p>
        <div className="separador">o</div>
        <BotonGoogle />
        <div className="acceso-pie">
          <p className="sub centrado">¿Vendes comida?</p>
          <Link to="/registro-negocio" className="boton secundario">
            <Store size={20} />
            Tengo un puesto de comida
          </Link>
        </div>
      </div>
    </div>
  )
}

export function RegistroCliente() {
  useRolVisual('neutro')
  const { registrarCliente } = useSesion()
  const navegar = useNavigate()
  const [datos, setDatos] = useState({ nombre: '', apellido: '', correo: '', telefono: '', password: '' })
  const [acepto, setAcepto] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  function cambiar(campo, valor) {
    setDatos((d) => ({ ...d, [campo]: valor }))
  }

  async function enviar(e) {
    e.preventDefault()
    setError('')
    if (!datos.nombre.trim()) return setError('Escribe tu nombre')
    if (!datos.correo.includes('@')) return setError('Escribe un correo válido')
    if (datos.password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    if (!acepto) return setError('Para crear tu cuenta debes aceptar el aviso de privacidad y los términos')
    setEnviando(true)
    try {
      await registrarCliente({ ...datos, correo: datos.correo.trim(), aceptoPrivacidad: true })
      pedirPermisoNotificaciones()
      navegar('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <Cabecera />
        <div className="centrado">
          <h1>Crea tu cuenta</h1>
          <p className="sub">Gratis, en un minuto.</p>
        </div>
        <form className="tarjeta formulario" onSubmit={enviar}>
          <Error>{error}</Error>
          <div className="dos">
            <div className="campo">
              <label htmlFor="r-nombre">Nombre</label>
              <input id="r-nombre" autoComplete="given-name" value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="r-apellido">Apellido</label>
              <input id="r-apellido" autoComplete="family-name" value={datos.apellido} onChange={(e) => cambiar('apellido', e.target.value)} />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="r-correo">Correo</label>
            <input id="r-correo" type="email" autoComplete="email" placeholder="tucorreo@gmail.com" value={datos.correo} onChange={(e) => cambiar('correo', e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="r-telefono">Celular</label>
            <input id="r-telefono" inputMode="tel" autoComplete="tel" placeholder="987654321" value={datos.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
          </div>
          <CampoClave id="r-clave" valor={datos.password} alCambiar={(v) => cambiar('password', v)} etiqueta="Contraseña (mínimo 6)" nueva />
          <AvisoPrivacidad acepto={acepto} alCambiar={setAcepto} />
          <BotonCarga cargando={enviando}>Crear mi cuenta</BotonCarga>
        </form>
        <div className="separador">o</div>
        <BotonGoogle />
        <p className="sub centrado">
          ¿Ya tienes cuenta? <Link to="/ingresar">Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}

export function RegistroNegocio() {
  useRolVisual('neutro')
  const { registrarNegocio } = useSesion()
  const navegar = useNavigate()
  const [dueno, setDueno] = useState({ nombre: '', apellido: '', correo: '', telefono: '', password: '' })
  const [cobros, setCobros] = useState(COBROS_INICIAL)
  const [puesto, setPuesto] = useState({ nombre: '', tipoComida: '', direccion: '', ...HORARIO_INICIAL, horario: horarioTexto(HORARIO_INICIAL), latitud: '', longitud: '' })
  const [acepto, setAcepto] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setError('')
    if (!dueno.nombre.trim()) return setError('Escribe tu nombre')
    if (!dueno.correo.includes('@')) return setError('Escribe un correo válido')
    if (dueno.password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    if (!puesto.nombre.trim()) return setError('Escribe el nombre de tu puesto')
    if (horarioError(puesto)) return setError(horarioError(puesto))
    if (puesto.latitud === '' || puesto.longitud === '') return setError('Marca en el mapa dónde está tu puesto, así los clientes te encuentran')
    if (!cobros.efectivo && !aSolicitud(cobros).metodos.length) return setError('Acepta al menos una forma de pago')
    if (errorCobros(cobros)) return setError(errorCobros(cobros))
    if (!acepto) return setError('Debes aceptar el aviso de privacidad y los términos')
    setEnviando(true)
    try {
      await registrarNegocio({
        propietario: { ...dueno, correo: dueno.correo.trim(), aceptoPrivacidad: true },
        negocio: { ...puesto, telefono: dueno.telefono, latitud: Number(puesto.latitud), longitud: Number(puesto.longitud) },
        cobros: aSolicitud(cobros)
      })
      navegar('/negocio', { replace: true })
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <Cabecera />
        <div className="centrado">
          <h1>Registra tu puesto</h1>
          <p className="sub">Recibe pedidos desde tu celular.</p>
        </div>
        <form className="tarjeta formulario" onSubmit={enviar}>
          <Error>{error}</Error>
          <h2>Tus datos</h2>
          <div className="dos">
            <div className="campo">
              <label htmlFor="n-nombre">Nombre</label>
              <input id="n-nombre" autoComplete="given-name" value={dueno.nombre} onChange={(e) => setDueno({ ...dueno, nombre: e.target.value })} />
            </div>
            <div className="campo">
              <label htmlFor="n-apellido">Apellido</label>
              <input id="n-apellido" autoComplete="family-name" value={dueno.apellido} onChange={(e) => setDueno({ ...dueno, apellido: e.target.value })} />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="n-correo">Correo</label>
            <input id="n-correo" type="email" autoComplete="email" value={dueno.correo} onChange={(e) => setDueno({ ...dueno, correo: e.target.value })} />
          </div>
          <div className="campo">
            <label htmlFor="n-telefono">Celular</label>
            <input id="n-telefono" inputMode="tel" autoComplete="tel" value={dueno.telefono} onChange={(e) => setDueno({ ...dueno, telefono: e.target.value })} />
          </div>
          <CampoClave id="n-clave" valor={dueno.password} alCambiar={(v) => setDueno({ ...dueno, password: v })} etiqueta="Contraseña (mínimo 6)" nueva />

          <h2>Tu puesto</h2>
          <div className="campo">
            <label htmlFor="n-puesto">Nombre del puesto</label>
            <input id="n-puesto" placeholder="Salchipapas Tía Rosa" value={puesto.nombre} onChange={(e) => setPuesto({ ...puesto, nombre: e.target.value })} />
          </div>
          <div className="campo">
            <label htmlFor="n-tipo">¿Qué vendes?</label>
            <input id="n-tipo" placeholder="Salchipapas, hamburguesas, anticuchos…" value={puesto.tipoComida} onChange={(e) => setPuesto({ ...puesto, tipoComida: e.target.value })} />
          </div>
          <div className="campo">
            <label>¿Dónde está tu puesto?</label>
            <SelectorUbicacion
              latitud={puesto.latitud}
              longitud={puesto.longitud}
              alCambiar={(cambio) => setPuesto((p) => ({ ...p, ...cambio }))}
            />
          </div>
          <div className="campo">
            <label htmlFor="n-direccion">Dirección o referencia</label>
            <input id="n-direccion" placeholder="Av. Abancay 410, frente al parque" value={puesto.direccion} onChange={(e) => setPuesto({ ...puesto, direccion: e.target.value })} />
            <span className="ayuda">Puedes agregar una referencia.</span>
          </div>
          <div className="campo">
            <label>Horario</label>
            <SelectorHorario valor={puesto} alCambiar={(h) => setPuesto((p) => ({ ...p, ...h }))} />
          </div>
          <h2>¿Cómo te pagan?</h2>
          <CamposCobros valor={cobros} alCambiar={setCobros} />

          <AvisoPrivacidad acepto={acepto} alCambiar={setAcepto} />
          <BotonCarga cargando={enviando}>Enviar solicitud</BotonCarga>
        </form>
        <p className="sub" style={{ textAlign: 'center' }}>
          ¿Ya tienes cuenta? <Link to="/ingresar">Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}
