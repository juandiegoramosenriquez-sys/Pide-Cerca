import { useEffect, useState } from 'react'
import { metrosEntre, minutosDeCamino, puntoGuardado } from './ubicacion'

const SERVICIO = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/'
const METROS_PARA_RECALCULAR = 30

function seMovio(antes, ahora) {
  return !antes || metrosEntre(antes.lat, antes.lng, ahora.lat, ahora.lng) > METROS_PARA_RECALCULAR
}

export async function buscarRuta(desde, hasta, senal) {
  const url = `${SERVICIO}${desde.lng},${desde.lat};${hasta.lng},${hasta.lat}?overview=full&geometries=geojson`
  const respuesta = await fetch(url, { signal: senal })
  if (!respuesta.ok) throw new Error('Sin ruta')
  const datos = await respuesta.json()
  const ruta = datos.routes?.[0]
  if (!ruta) throw new Error('Sin ruta')
  return {
    camino: ruta.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    metros: ruta.distance
  }
}

function ubicacionActual() {
  return new Promise((resolver) => {
    if (!navigator.geolocation) return resolver(puntoGuardado())
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolver({ lat: coords.latitude, lng: coords.longitude }),
      () => resolver(puntoGuardado()),
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60000 }
    )
  })
}

export async function minutosHasta(puesto) {
  if (puesto?.latitud == null || puesto?.longitud == null) return null
  const desde = await ubicacionActual()
  if (!desde) return null
  const control = new AbortController()
  const limite = setTimeout(() => control.abort(), 5000)
  try {
    const ruta = await buscarRuta(desde, { lat: puesto.latitud, lng: puesto.longitud }, control.signal)
    return minutosDeCamino(ruta.metros)
  } catch {
    return null
  } finally {
    clearTimeout(limite)
  }
}

export function useRutaAPie(desde, hasta) {
  const [puntos, setPuntos] = useState(null)
  const [resultado, setResultado] = useState({ ruta: null, fallo: false })

  const listo = Boolean(desde && hasta && hasta.lat != null && hasta.lng != null)

  useEffect(() => {
    if (!listo) return
    setPuntos((antes) => (!antes || seMovio(antes.desde, desde) || seMovio(antes.hasta, hasta) ? { desde, hasta } : antes))
  }, [listo, desde?.lat, desde?.lng, hasta?.lat, hasta?.lng])

  useEffect(() => {
    if (!puntos) return
    const control = new AbortController()
    const espera = setTimeout(() => {
      buscarRuta(puntos.desde, puntos.hasta, control.signal)
        .then((ruta) => setResultado({ ruta, fallo: false }))
        .catch(() => {
          if (!control.signal.aborted) setResultado({ ruta: null, fallo: true })
        })
    }, 1000)
    return () => {
      clearTimeout(espera)
      control.abort()
    }
  }, [puntos])

  return resultado
}
