import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { confirmarCodigo, correoPorCodigo, enviarCodigo, googleListo, irAGoogle, respuestaDeGoogle } from '../../util/supabase'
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
import { guardarVista } from '../../util/vista'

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
      {googleListo && <span className="mini" style={{ textAlign: 'center' }}>Al continuar aceptas el <Link to="/privacidad" target="_blank">aviso de privacidad</Link> y los <Link to="/terminos" target="_blank">términos</Link>.</span>}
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

function PasoCodigo({ correo, alConfirmar, alVolver }) {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [espera, setEspera] = useState(60)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  async function confirmar(e) {
    e.preventDefault()
    setError('')
    if (codigo.replace(/\s+/g, '').length < 6) return setError('Escribe el código completo')
    setEnviando(true)
    try {
      const token = await confirmarCodigo(correo, codigo)
      await alConfirmar(token)
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  async function reenviar() {
    setError('')
    setAviso('')
    try {
      await enviarCodigo(correo, true)
      setAviso('Te enviamos otro código')
      setEspera(60)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={confirmar}>
      <h2>Revisa tu correo</h2>
      <p className="sub">Te enviamos un código de 6 números a <b style={{ overflowWrap: 'anywhere' }}>{correo}</b>. Si no lo ves, mira en spam.</p>
      <Error>{error}</Error>
      {aviso && <div className="aviso info">{aviso}</div>}
      <div className="campo">
        <label htmlFor="codigo">Código</label>
        <input
          id="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/[^0-9 ]/g, ''))}
          style={{ fontSize: 26, letterSpacing: 6, textAlign: 'center' }}
        />
      </div>
      <BotonCarga cargando={enviando}>Confirmar</BotonCarga>
      <button type="button" className="boton secundario ancho" disabled={espera > 0} onClick={reenviar}>
        {espera > 0 ? `Enviar otro código en ${espera} s` : 'Enviar otro código'}
      </button>
      <button type="button" className="boton secundario ancho" onClick={alVolver}>
        Cambiar mi correo
      </button>
    </form>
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
          {correoPorCodigo && <Link to="/recuperar" className="sub centrado">¿Olvidaste tu contraseña?</Link>}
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
  const [fase, setFase] = useState('datos')
  const confirmado = useRef({ correo: '', token: '' })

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
      const correo = datos.correo.trim()
      if (correoPorCodigo && confirmado.current.correo !== correo.toLowerCase()) {
        await enviarCodigo(correo, true)
        setFase('codigo')
        setEnviando(false)
        return
      }
      await crear(confirmado.current.token)
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  async function crear(token) {
    await registrarCliente({ ...datos, correo: datos.correo.trim(), aceptoPrivacidad: true, codigoToken: token || null })
    pedirPermisoNotificaciones()
    navegar('/', { replace: true })
  }

  async function alConfirmar(token) {
    confirmado.current = { correo: datos.correo.trim().toLowerCase(), token }
    try {
      await crear(token)
    } catch (err) {
      setFase('datos')
      setError(err.message)
      setEnviando(false)
    }
  }

  if (fase === 'codigo') {
    return (
      <div className="acceso">
        <div className="acceso-caja">
          <Cabecera />
          <PasoCodigo correo={datos.correo.trim()} alConfirmar={alConfirmar} alVolver={() => setFase('datos')} />
        </div>
      </div>
    )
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
          <BotonCarga cargando={enviando}>{correoPorCodigo ? 'Continuar' : 'Crear mi cuenta'}</BotonCarga>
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

function Marcado({ titulo, paso, children }) {
  return (
    <div className="acceso">
      <div className="acceso-caja">
        <Cabecera />
        <div className="centrado">
          <h1>{titulo}</h1>
          <p className="sub">{paso}</p>
        </div>
        {children}
        <p className="sub centrado">
          ¿Ya tienes puesto? <Link to="/ingresar">Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}

export function RegistroNegocio() {
  useRolVisual('neutro')
  const { registrarNegocio, registrarPuestoConCuenta } = useSesion()
  const navegar = useNavigate()
  const [fase, setFase] = useState(correoPorCodigo ? 'correo' : 'datos')
  const [cuenta, setCuenta] = useState(null)
  const [conGoogle, setConGoogle] = useState(false)
  const [dueno, setDueno] = useState({ nombre: '', apellido: '', correo: '', telefono: '', password: '' })
  const [repetida, setRepetida] = useState('')
  const [cobros, setCobros] = useState(COBROS_INICIAL)
  const [puesto, setPuesto] = useState({ nombre: '', tipoComida: '', direccion: '', ...HORARIO_INICIAL, horario: horarioTexto(HORARIO_INICIAL), latitud: '', longitud: '' })
  const [acepto, setAcepto] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const token = useRef('')
  const yaExiste = Boolean(cuenta?.existe)

  async function reconocer(nuevoToken, porGoogle) {
    const datos = await api('/auth/puesto/cuenta', { metodo: 'POST', cuerpo: { codigoToken: nuevoToken } })
    token.current = nuevoToken
    setConGoogle(porGoogle)
    setCuenta(datos)
    const partes = (datos.nombre || '').trim().split(/\s+/)
    setDueno((d) => ({
      ...d,
      correo: datos.correo,
      password: '',
      nombre: d.nombre || partes[0] || '',
      apellido: d.apellido || partes.slice(1).join(' ')
    }))
    setError('')
    setEnviando(false)
    if (datos.tienePuesto) setFase('repetido')
    else if (datos.existe && !datos.conGoogle) setFase('clave')
    else setFase('datos')
  }

  useEffect(() => {
    const respuesta = respuestaDeGoogle()
    if (!respuesta) return
    if (respuesta.fallo) {
      setError(respuesta.fallo)
      return
    }
    setEnviando(true)
    reconocer(respuesta.token, true).catch((e) => {
      setError(e.message)
      setEnviando(false)
    })
  }, [])

  function irA(nueva) {
    setError('')
    setEnviando(false)
    setFase(nueva)
  }

  async function ejecutar(accion) {
    setError('')
    setEnviando(true)
    try {
      await accion()
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  function pedirCodigo(e) {
    e.preventDefault()
    setError('')
    if (!dueno.correo.includes('@')) return setError('Escribe un correo válido')
    ejecutar(async () => {
      await enviarCodigo(dueno.correo.trim(), true)
      irA('codigo')
    })
  }

  function comprobarClave(e) {
    e.preventDefault()
    setError('')
    if (!dueno.password) return setError('Escribe tu contraseña')
    ejecutar(async () => {
      await api('/auth/login', { metodo: 'POST', cuerpo: { correo: cuenta.correo, password: dueno.password } })
      irA('datos')
    })
  }

  function cambiarClave(e) {
    e.preventDefault()
    setError('')
    if (dueno.password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    if (dueno.password !== repetida) return setError('Las dos contraseñas no son iguales')
    ejecutar(async () => {
      await api('/auth/restablecer', { metodo: 'POST', cuerpo: { accessToken: token.current, nuevaPassword: dueno.password } })
      irA('datos')
    })
  }

  function enviar(e) {
    e.preventDefault()
    setError('')
    if (!yaExiste) {
      if (!dueno.nombre.trim()) return setError('Escribe tu nombre')
      if (!dueno.correo.includes('@')) return setError('Escribe un correo válido')
      if (!conGoogle && dueno.password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    }
    if (!puesto.nombre.trim()) return setError('Escribe el nombre de tu puesto')
    if (horarioError(puesto)) return setError(horarioError(puesto))
    if (puesto.latitud === '' || puesto.longitud === '') return setError('Marca en el mapa dónde está tu puesto, así los clientes te encuentran')
    if (!cobros.efectivo && !aSolicitud(cobros).metodos.length) return setError('Acepta al menos una forma de pago')
    if (errorCobros(cobros)) return setError(errorCobros(cobros))
    if (!yaExiste && !acepto) return setError('Debes aceptar el aviso de privacidad y los términos')

    const negocio = { ...puesto, telefono: yaExiste ? '' : dueno.telefono, latitud: Number(puesto.latitud), longitud: Number(puesto.longitud) }

    ejecutar(async () => {
      if (yaExiste) {
        const usuario = await registrarPuestoConCuenta({
          codigoToken: token.current,
          password: cuenta.conGoogle ? null : dueno.password,
          negocio,
          cobros: aSolicitud(cobros)
        })
        pedirPermisoNotificaciones()
        guardarVista(usuario.rol === 'NEGOCIO' ? 'puesto' : 'cliente')
        navegar(usuario.rol === 'NEGOCIO' ? '/negocio' : '/', { replace: true })
        return
      }
      await registrarNegocio({
        propietario: { ...dueno, correo: dueno.correo.trim(), password: conGoogle ? null : dueno.password, aceptoPrivacidad: true, codigoToken: token.current || null },
        negocio,
        cobros: aSolicitud(cobros)
      })
      guardarVista('puesto')
      navegar('/negocio', { replace: true })
    })
  }

  if (fase === 'correo') {
    return (
      <Marcado titulo="Registra tu puesto" paso="Paso 1 de 3: tu correo">
        <form className="tarjeta formulario" onSubmit={pedirCodigo}>
          <Error>{error}</Error>
          <div className="campo">
            <label htmlFor="n-correo">Correo</label>
            <input id="n-correo" type="email" autoComplete="email" placeholder="tucorreo@gmail.com" value={dueno.correo} onChange={(e) => setDueno({ ...dueno, correo: e.target.value })} />
            <span className="ayuda">Si ya compras aquí, usa el mismo correo.</span>
          </div>
          <BotonCarga cargando={enviando}>Enviarme el código</BotonCarga>
        </form>
        {googleListo && (
          <>
            <div className="separador">o</div>
            <button type="button" className="boton secundario ancho boton-google" disabled={enviando} onClick={() => irAGoogle('/registro-negocio')}>
              <span className="marca-g" aria-hidden="true">G</span>
              Continuar con Google
            </button>
          </>
        )}
      </Marcado>
    )
  }

  if (fase === 'codigo') {
    return (
      <Marcado titulo="Registra tu puesto" paso="Paso 1 de 3: confirma tu correo">
        <PasoCodigo correo={dueno.correo.trim()} alConfirmar={(t) => reconocer(t, false)} alVolver={() => irA('correo')} />
      </Marcado>
    )
  }

  if (fase === 'repetido') {
    return (
      <Marcado titulo={`Hola, ${cuenta.nombre}`} paso="Este correo ya tiene un puesto">
        <div className="tarjeta columna">
          <div className="aviso info">No hace falta registrarlo otra vez. Ingresa para ver cómo va.</div>
          <Link to="/ingresar" className="boton principal">Ingresar</Link>
        </div>
      </Marcado>
    )
  }

  if (fase === 'clave') {
    return (
      <Marcado titulo={`Hola, ${cuenta.nombre}`} paso="Paso 2 de 3: ya tienes cuenta de cliente">
        <form className="tarjeta formulario" onSubmit={comprobarClave}>
          <Error>{error}</Error>
          <CampoClave id="n-clave" valor={dueno.password} alCambiar={(v) => setDueno({ ...dueno, password: v })} etiqueta="Tu contraseña de siempre" />
          <span className="ayuda">Es la misma con la que compras. Servirá para las dos cosas.</span>
          <BotonCarga cargando={enviando}>Continuar</BotonCarga>
          <button
            type="button"
            className="boton secundario ancho"
            onClick={() => {
              setDueno((d) => ({ ...d, password: '' }))
              setRepetida('')
              irA('nueva')
            }}
          >
            ¿La olvidaste?
          </button>
        </form>
      </Marcado>
    )
  }

  if (fase === 'nueva') {
    return (
      <Marcado titulo="Crea una nueva contraseña" paso={`Tu correo ya está confirmado: ${cuenta.correo}`}>
        <form className="tarjeta formulario" onSubmit={cambiarClave}>
          <Error>{error}</Error>
          <CampoClave id="n-nueva" valor={dueno.password} alCambiar={(v) => setDueno({ ...dueno, password: v })} etiqueta="Nueva contraseña (mínimo 6)" nueva />
          <CampoClave id="n-repetida" valor={repetida} alCambiar={setRepetida} etiqueta="Repítela" nueva />
          <BotonCarga cargando={enviando}>Guardar y continuar</BotonCarga>
          <button type="button" className="boton secundario ancho" onClick={() => irA('clave')}>
            Volver
          </button>
        </form>
      </Marcado>
    )
  }

  return (
    <Marcado titulo={yaExiste ? `Hola, ${cuenta.nombre}` : 'Registra tu puesto'} paso={correoPorCodigo ? 'Paso 3 de 3: los datos de tu puesto' : 'Recibe pedidos desde tu celular.'}>
      <form className="tarjeta formulario" onSubmit={enviar}>
        <Error>{error}</Error>
        {!yaExiste && (
          <>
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
              <input id="n-correo" type="email" autoComplete="email" readOnly={correoPorCodigo} value={dueno.correo} onChange={(e) => setDueno({ ...dueno, correo: e.target.value })} />
            </div>
            <div className="campo">
              <label htmlFor="n-telefono">Celular</label>
              <input id="n-telefono" inputMode="tel" autoComplete="tel" value={dueno.telefono} onChange={(e) => setDueno({ ...dueno, telefono: e.target.value })} />
            </div>
            {!conGoogle && <CampoClave id="n-clave" valor={dueno.password} alCambiar={(v) => setDueno({ ...dueno, password: v })} etiqueta="Contraseña (mínimo 6)" nueva />}
          </>
        )}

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

          {!yaExiste && <AvisoPrivacidad acepto={acepto} alCambiar={setAcepto} />}
          <BotonCarga cargando={enviando}>Enviar solicitud</BotonCarga>
      </form>
    </Marcado>
  )
}

export function Recuperar() {
  useRolVisual('neutro')
  const [fase, setFase] = useState('correo')
  const [correo, setCorreo] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function pedir(e) {
    e.preventDefault()
    setError('')
    if (!correo.includes('@')) return setError('Escribe tu correo')
    setEnviando(true)
    try {
      await enviarCodigo(correo.trim(), false)
      setFase('codigo')
    } catch (err) {
      setError(err.message)
    }
    setEnviando(false)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    setEnviando(true)
    try {
      await api('/auth/restablecer', { metodo: 'POST', cuerpo: { accessToken: token, nuevaPassword: password } })
      setFase('listo')
    } catch (err) {
      setError(err.message)
    }
    setEnviando(false)
  }

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <Cabecera />
        <div className="centrado">
          <h1>Recupera tu contraseña</h1>
          <p className="sub">Te enviamos un código a tu correo.</p>
        </div>
        {!correoPorCodigo && <div className="aviso info">Por ahora no está disponible. Escríbenos y te ayudamos.</div>}
        {correoPorCodigo && fase === 'correo' && (
          <form className="tarjeta formulario" onSubmit={pedir}>
            <Error>{error}</Error>
            <div className="campo">
              <label htmlFor="rec-correo">Correo</label>
              <input id="rec-correo" type="email" autoComplete="username" placeholder="tucorreo@gmail.com" value={correo} onChange={(e) => setCorreo(e.target.value)} />
            </div>
            <BotonCarga cargando={enviando}>Enviar código</BotonCarga>
          </form>
        )}
        {correoPorCodigo && fase === 'codigo' && (
          <PasoCodigo
            correo={correo.trim()}
            alConfirmar={async (t) => {
              setToken(t)
              setFase('clave')
            }}
            alVolver={() => setFase('correo')}
          />
        )}
        {correoPorCodigo && fase === 'clave' && (
          <form className="tarjeta formulario" onSubmit={guardar}>
            <Error>{error}</Error>
            <CampoClave id="rec-clave" valor={password} alCambiar={setPassword} etiqueta="Nueva contraseña (mínimo 6)" nueva />
            <BotonCarga cargando={enviando}>Guardar contraseña</BotonCarga>
          </form>
        )}
        {fase === 'listo' && (
          <div className="tarjeta columna">
            <div className="aviso info">Listo, tu contraseña quedó cambiada.</div>
            <Link to="/ingresar" className="boton">Entrar</Link>
          </div>
        )}
        <p className="sub centrado">
          <Link to="/ingresar">Volver a ingresar</Link>
        </p>
      </div>
    </div>
  )
}
