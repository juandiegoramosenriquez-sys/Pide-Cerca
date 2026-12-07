import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Home, ReceiptText, ShoppingBag, User } from 'lucide-react'
import { api } from '../../api'
import { useAviso } from '../../contexto/Aviso'
import { useSesion } from '../../contexto/Sesion'
import { Marco } from '../../componentes/Marco'
import { notificarSistema, pedirPermisoNotificaciones, sonarAviso } from '../../util/sonido'
import { soles } from '../../util/formato'
import { useAjustes } from '../../util/ajustes'

const ClienteContexto = createContext(null)

function leerCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem('pidecerca_carrito') || 'null')
    if (guardado && Array.isArray(guardado.items)) return guardado
  } catch {
    return { negocio: null, items: [], notas: '' }
  }
  return { negocio: null, items: [], notas: '' }
}

export function useCliente() {
  return useContext(ClienteContexto)
}

export default function ClienteArea() {
  const { usuario } = useSesion()
  const ajustes = useAjustes()
  const mostrar = useAviso()
  const navegar = useNavigate()
  const ruta = useLocation().pathname
  const [carrito, setCarrito] = useState(leerCarrito)
  const [noLeidas, setNoLeidas] = useState(0)
  const [favoritos, setFavoritos] = useState([])
  const [version, setVersion] = useState(0)
  const anterior = useRef(null)
  const doble = usuario?.rol === 'NEGOCIO'
  const [ventas, setVentas] = useState(0)
  const ventasVistas = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem('pidecerca_carrito', JSON.stringify(carrito))
    } catch {
      return
    }
  }, [carrito])

  const revisar = useCallback(async () => {
    try {
      let cuenta
      if (doble) {
        const sinLeer = (await api('/notificaciones')).filter((n) => !n.leida)
        cuenta = sinLeer.filter((n) => !n.pedido || n.compra).length
        const deVenta = sinLeer.filter((n) => n.pedido && !n.compra)
        if (ventasVistas.current !== null && deVenta.length > ventasVistas.current) {
          sonarAviso()
          mostrar(`En tu puesto: ${deVenta[0].titulo}`)
          notificarSistema(deVenta[0].titulo, deVenta[0].mensaje)
        }
        ventasVistas.current = deVenta.length
        setVentas(deVenta.length)
      } else {
        cuenta = (await api('/notificaciones/no-leidas')).noLeidas
      }
      if (anterior.current !== null && cuenta > anterior.current) {
        const lista = await api('/notificaciones')
        const nueva = lista.find((n) => !n.leida && (!n.pedido || n.compra))
        if (nueva) {
          sonarAviso()
          mostrar(nueva.titulo)
          notificarSistema(nueva.titulo, nueva.mensaje)
        }
        setVersion((v) => v + 1)
      }
      anterior.current = cuenta
      setNoLeidas(cuenta)
    } catch {
      return
    }
  }, [mostrar, doble])

  useEffect(() => {
    revisar()
    const intervalo = setInterval(revisar, 10000)
    return () => clearInterval(intervalo)
  }, [revisar])

  const cantidad = carrito.items.reduce((s, i) => s + i.cantidad, 0)
  const total = carrito.items.reduce((s, i) => s + i.producto.precio * i.cantidad, 0)

  function agregar(negocio, producto, cuantos = 1) {
    const mismo = carrito.negocio && carrito.negocio.id === negocio.id
    const actual = mismo ? carrito.items.find((i) => i.producto.id === producto.id)?.cantidad || 0 : 0
    const agregado = Math.max(0, Math.min(cuantos, ajustes.maxPorProducto - actual, ajustes.maxPorPedido - (mismo ? cantidad : 0)))
    if (agregado === 0) return 0
    setCarrito((c) => {
      const igual = c.negocio && c.negocio.id === negocio.id
      const items = igual ? [...c.items] : []
      const posicion = items.findIndex((i) => i.producto.id === producto.id)
      if (posicion >= 0) items[posicion] = { ...items[posicion], cantidad: items[posicion].cantidad + agregado }
      else items.push({ producto, cantidad: agregado })
      return { negocio: { id: negocio.id, nombre: negocio.nombre }, items, notas: igual ? c.notas : '' }
    })
    return agregado
  }

  function agregarVarios(negocio, lineas) {
    setCarrito((c) => {
      const igual = c.negocio && c.negocio.id === negocio.id
      const items = igual ? [...c.items] : []
      let total = items.reduce((s, i) => s + i.cantidad, 0)
      for (const { producto, cantidad: cuantas } of lineas) {
        const posicion = items.findIndex((i) => i.producto.id === producto.id)
        const actual = posicion >= 0 ? items[posicion].cantidad : 0
        const sumar = Math.max(0, Math.min(cuantas, ajustes.maxPorProducto - actual, ajustes.maxPorPedido - total))
        if (sumar === 0) continue
        total += sumar
        if (posicion >= 0) items[posicion] = { ...items[posicion], cantidad: actual + sumar }
        else items.push({ producto, cantidad: sumar })
      }
      return { negocio: { id: negocio.id, nombre: negocio.nombre }, items, notas: igual ? c.notas : '' }
    })
  }

  useEffect(() => {
    api('/favoritos')
      .then(setFavoritos)
      .catch(() => {})
  }, [])

  async function alternarFavorito(negocioId) {
    const es = favoritos.includes(negocioId)
    if (!es) pedirPermisoNotificaciones()
    try {
      setFavoritos(await api(`/favoritos/${negocioId}`, { metodo: es ? 'DELETE' : 'PUT' }))
      mostrar(es ? 'Quitado de tus favoritos' : 'En tus favoritos. Te avisaremos cuando abra')
    } catch (e) {
      mostrar(e.message)
    }
  }

  function cambiar(productoId, cambio) {
    setCarrito((c) => {
      const libre = ajustes.maxPorPedido - c.items.reduce((s, i) => s + i.cantidad, 0)
      const items = c.items
        .map((i) => {
          if (i.producto.id !== productoId) return i
          const nueva = i.cantidad + cambio
          return { ...i, cantidad: cambio > 0 ? Math.min(nueva, ajustes.maxPorProducto, i.cantidad + Math.max(0, libre)) : nueva }
        })
        .filter((i) => i.cantidad > 0)
      return items.length ? { ...c, items } : { negocio: null, items: [], notas: '' }
    })
  }

  function vaciar() {
    setCarrito({ negocio: null, items: [], notas: '' })
  }

  function setNotas(notas) {
    setCarrito((c) => ({ ...c, notas }))
  }

  const enlaces = [
    { ruta: '/', texto: 'Inicio', icono: Home, exacto: true },
    { ruta: '/pedidos', texto: 'Pedidos', icono: ReceiptText },
    { ruta: '/avisos', texto: 'Avisos', icono: Bell, globo: noLeidas },
    { ruta: '/perfil', texto: 'Perfil', icono: User }
  ]

  const verBarraCarrito = cantidad > 0 && (ruta === '/' || ruta.startsWith('/puesto'))

  return (
    <ClienteContexto.Provider value={{ carrito, cantidad, total, ajustes, favoritos, alternarFavorito, agregar, agregarVarios, cambiar, vaciar, setNotas, version, revisar }}>
      <Marco
        rol="cliente"
        avisoCambio={ventas}
        enlaces={enlaces}
        titulo="PideCerca"
        angosto={!(ruta === '/' || ruta.startsWith('/puesto'))}
        sub={`Hola, ${usuario?.nombre || ''}`}
        extra={
          verBarraCarrito && (
            <button className="barra-carrito" onClick={() => navegar('/carrito')}>
              <span className="fila">
                <ShoppingBag size={22} />
                Ver carrito ·{' '}
                <b key={cantidad} className="salto">
                  {cantidad}
                </b>
              </span>
              <span>{soles(total)}</span>
            </button>
          )
        }
      />
    </ClienteContexto.Provider>
  )
}
