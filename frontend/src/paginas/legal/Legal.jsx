import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useRolVisual } from '../../contexto/Tema'
import { Barra } from '../../componentes/Marco'
import { CORREO_CONTACTO, FECHA_LEGAL, NOMBRE_SERVICIO } from '../../util/legal'

function Pagina({ titulo, children }) {
  useRolVisual('neutro')
  const navegar = useNavigate()
  return (
    <div className="app">
      <Barra titulo={titulo} sub={NOMBRE_SERVICIO} />
      <main className="contenido angosto">
        <button type="button" className="boton secundario" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar('/'))}>
          <ArrowLeft size={20} />
          Volver
        </button>
        <section className="tarjeta columna" style={{ gap: 12 }}>
          <span className="mini">Última actualización: {FECHA_LEGAL}</span>
          {children}
        </section>
      </main>
    </div>
  )
}

function Parte({ titulo, children }) {
  return (
    <div className="columna" style={{ gap: 6 }}>
      <h2>{titulo}</h2>
      {children}
    </div>
  )
}

export function Privacidad() {
  return (
    <Pagina titulo="Aviso de privacidad">
      <p>
        {NOMBRE_SERVICIO} es una web para pedir comida a puestos cercanos y recogerla sin hacer cola. Este aviso explica qué datos
        personales guardamos, para qué los usamos y cómo puedes pedir que los corrijamos o los borremos, según la Ley N.° 29733,
        Ley de Protección de Datos Personales, y su Reglamento aprobado por el Decreto Supremo N.° 016-2024-JUS.
      </p>

      <Parte titulo="Qué datos guardamos">
        <ul className="lista-legal">
          <li>De tu cuenta: nombre, apellido, correo, teléfono (si lo das) y tu contraseña, que se guarda cifrada y nadie puede leerla.</li>
          <li>Si entras con Google: tu nombre y tu correo. No recibimos tu contraseña de Google.</li>
          <li>De tus pedidos: qué pediste, a qué puesto, el total, la hora, las notas que escribas y el estado del pedido.</li>
          <li>De tus pagos con Yape o Plin: el número de operación y, si la subes, la captura del comprobante. Las capturas se borran a los 30 días.</li>
          <li>Tus calificaciones, tus puestos favoritos y los reclamos que hagas.</li>
          <li>Tu ubicación, solo cuando tú das permiso, para mostrarte los puestos más cercanos. Esa ubicación se usa en el momento y no se guarda en tu perfil.</li>
          <li>Si tienes un puesto: su nombre, tipo de comida, dirección, horario, fotos, menú, datos para cobrar (nombre y número de Yape o Plin) y, mientras compartes tu ubicación en vivo, el lugar donde estás.</li>
          <li>Por seguridad: los intentos de ingreso con su hora y la dirección de internet desde donde se hicieron.</li>
          <li>Si activas los avisos al celular: el permiso de tu navegador para enviarte avisos.</li>
        </ul>
      </Parte>

      <Parte titulo="Para qué los usamos">
        <ul className="lista-legal">
          <li>Crear tu cuenta, dejarte entrar y mantener tu sesión.</li>
          <li>Procesar tus pedidos y avisarte cuando cambian de estado.</li>
          <li>Mostrarte los puestos cercanos y a cada puesto sus pedidos.</li>
          <li>Atender reclamos y evitar abusos, como pedidos falsos o que no se recogen.</li>
          <li>Proteger la web de intentos de entrar a cuentas ajenas.</li>
        </ul>
        <p>No vendemos tus datos ni los usamos para publicidad de otras empresas.</p>
      </Parte>

      <Parte titulo="Quién más ve tus datos">
        <ul className="lista-legal">
          <li>El puesto al que le pides ve tu nombre, tu teléfono si lo diste, y lo que pediste.</li>
          <li>Tú ves del puesto lo necesario para pedir: nombre, dirección, horario, menú y cómo pagar.</li>
          <li>Las personas que administran {NOMBRE_SERVICIO} pueden ver tu cuenta y tus pedidos para atender reclamos.</li>
          <li>Proveedores que hacen funcionar el servicio: Supabase (ingreso con Google y base de datos), el servicio donde está alojada la web y el mapa de OpenStreetMap, que recibe tu dirección de internet cuando cargas el mapa.</li>
        </ul>
        <p>Podemos entregar tus datos a una autoridad solo si una ley o una orden lo exige.</p>
      </Parte>

      <Parte titulo="Cuánto tiempo los guardamos">
        <p>
          Guardamos tus datos mientras tengas tu cuenta. Las capturas de pago se borran a los 30 días. Si pides borrar tu cuenta, la
          eliminamos, y podemos guardar solo lo que una ley nos obligue a conservar.
        </p>
      </Parte>

      <Parte titulo="Tus derechos">
        <p>
          Puedes pedir en cualquier momento ver tus datos, corregirlos, actualizarlos, borrarlos u oponerte a que los usemos. Escríbenos
          a <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a> y te respondemos dentro de los plazos que fija la ley.
          Si crees que no atendimos tu pedido, puedes acudir a la Autoridad Nacional de Protección de Datos Personales, del Ministerio de Justicia y Derechos Humanos.
        </p>
      </Parte>

      <Parte titulo="Menores de edad">
        <p>La web es para personas de 18 años o más. Si eres menor, usa la web con ayuda de un adulto responsable.</p>
      </Parte>

      <Parte titulo="Cambios en este aviso">
        <p>Si cambiamos este aviso, publicaremos aquí la versión nueva con su fecha.</p>
      </Parte>
    </Pagina>
  )
}

export function Terminos() {
  return (
    <Pagina titulo="Términos de uso">
      <p>
        Al crear una cuenta o usar {NOMBRE_SERVICIO} aceptas estos términos. Si no estás de acuerdo, no uses la web.
      </p>

      <Parte titulo="Qué es PideCerca">
        <p>
          {NOMBRE_SERVICIO} conecta a clientes con puestos de comida cercanos para que el cliente pida antes y recoja en el puesto.
          Cada puesto es independiente: ellos preparan la comida y fijan sus precios y horarios. {NOMBRE_SERVICIO} no prepara ni
          entrega comida.
        </p>
      </Parte>

      <Parte titulo="Tu cuenta">
        <ul className="lista-legal">
          <li>Debes dar datos verdaderos y mantenerlos al día.</li>
          <li>Tú cuidas tu contraseña. Todo lo que se haga desde tu cuenta se considera hecho por ti.</li>
          <li>Cada persona puede tener una sola cuenta.</li>
        </ul>
      </Parte>

      <Parte titulo="Pedidos y pagos">
        <ul className="lista-legal">
          <li>Un pedido se confirma cuando el puesto lo acepta. El puesto puede rechazarlo.</li>
          <li>{NOMBRE_SERVICIO} no cobra ni guarda tu dinero. Pagas directamente al puesto, en efectivo al recoger o por Yape o Plin al número que el puesto te muestre.</li>
          <li>Si pagas por Yape o Plin, debes hacerlo dentro del tiempo que indica la web y registrar tu comprobante. Si no, el pedido vence.</li>
          <li>El cliente debe recoger su pedido a tiempo. Los pedidos que no se recogen o se piden sin intención de recogerlos cuentan como faltas.</li>
          <li>Hay un máximo de pedidos activos por cliente, que puede cambiar.</li>
        </ul>
      </Parte>

      <Parte titulo="Faltas y suspensiones">
        <p>
          Si acumulas faltas, la web puede quitarte el pago en efectivo, suspender tu cuenta o cerrarla. Las personas que administran
          {' '}{NOMBRE_SERVICIO} revisan los casos y pueden perdonar faltas o reactivar cuentas.
        </p>
      </Parte>

      <Parte titulo="Reclamos">
        <p>
          Como consumidor tienes los derechos del Código de Protección y Defensa del Consumidor (Ley N.° 29571). Si hay un problema con un pedido, puedes hacer un reclamo desde la web. El puesto y el administrador revisarán lo ocurrido.
          Los reclamos falsos o repetidos sin motivo pueden llevar a una suspensión.
        </p>
      </Parte>

      <Parte titulo="Si tienes un puesto">
        <ul className="lista-legal">
          <li>Tu puesto debe ser aprobado antes de recibir pedidos.</li>
          <li>Eres responsable de que tu menú, precios, horarios, ubicación y datos de cobro sean verdaderos, y de la calidad e higiene de lo que vendes.</li>
          <li>Debes cumplir las normas sanitarias y municipales que te correspondan, como la Ley de Inocuidad de los Alimentos (Decreto Legislativo N.° 1062) y las ordenanzas de tu municipalidad (Ley Orgánica de Municipalidades, Ley N.° 27972).</li>
          <li>No uses la web para cobrar de forma distinta a la que muestra tu puesto.</li>
        </ul>
      </Parte>

      <Parte titulo="Uso correcto">
        <p>
          No puedes usar la web para engañar, hacer pedidos falsos, molestar a otras personas, intentar entrar a cuentas ajenas ni
          dañar el servicio. Podemos suspender cuentas que lo hagan.
        </p>
      </Parte>

      <Parte titulo="Responsabilidad">
        <p>
          Hacemos lo posible para que la web funcione siempre, pero puede fallar o estar en mantenimiento. {NOMBRE_SERVICIO} no es
          responsable por la comida, los precios o los horarios de los puestos, ni por pérdidas causadas por el mal uso de tu cuenta.
        </p>
      </Parte>

      <Parte titulo="Cambios y contacto">
        <p>
          Podemos actualizar estos términos y publicaremos la versión nueva aquí. Si tienes dudas, escríbenos a{' '}
          <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>. Estos términos se rigen por las leyes del Perú.
        </p>
      </Parte>
    </Pagina>
  )
}
