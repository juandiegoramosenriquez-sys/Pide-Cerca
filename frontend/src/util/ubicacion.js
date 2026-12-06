import { useEffect, useState } from 'react'

export const AVISO_METROS = 3000

export function puntoGuardado() {
  try {
    const p = JSON.parse(localStorage.getItem('pidecerca_punto'))
    return p && p.nombre === 'Mi ubicación' ? p : null
  } catch {
    return null
  }
}

export function metrosEntre(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function useMiUbicacion() {
  const [yo, setYo] = useState(null)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Tu navegador no permite usar el GPS')
      return
    }
    setError('')
    const vigilancia = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const lat = Number(coords.latitude.toFixed(4))
        const lng = Number(coords.longitude.toFixed(4))
        setYo((antes) => (antes && antes.lat === lat && antes.lng === lng ? antes : { lat, lng }))
        setError('')
      },
      (e) =>
        setError(
          e.code === 1
            ? 'No diste permiso de ubicación. Actívalo junto a la dirección de la página'
            : 'No pudimos obtener tu ubicación. Revisa que el GPS esté encendido'
        ),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 }
    )
    return () => navigator.geolocation.clearWatch(vigilancia)
  }, [intento])

  return { yo, error, reintentar: () => setIntento((n) => n + 1) }
}

export function metrosAlPuesto(negocio) {
  const yo = puntoGuardado()
  if (!yo || negocio?.latitud == null || negocio?.longitud == null) return null
  return metrosEntre(yo.lat, yo.lng, negocio.latitud, negocio.longitud)
}

const METROS_POR_MINUTO = 75
const RODEO_POR_CALLES = 1.3

export function aPie(metrosEnLineaRecta) {
  return tiempoCaminando(metrosEnLineaRecta * RODEO_POR_CALLES)
}

export function minutosDeCamino(metrosPorCalle) {
  return Math.max(1, Math.ceil(metrosPorCalle / METROS_POR_MINUTO))
}

export function tiempoCaminando(metrosPorCalle) {
  const minutos = minutosDeCamino(metrosPorCalle)
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return resto ? `${horas} h ${resto} min` : `${horas} h`
}
