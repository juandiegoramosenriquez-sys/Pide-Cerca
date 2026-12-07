import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, configurarExpiracion, guardarToken, leerToken } from '../api'
import { quitarPushSilencioso } from '../util/push'
import { olvidarVista } from '../util/vista'

const SesionContexto = createContext(null)

export function inicioDe(rol) {
  if (rol === 'ADMIN') return '/admin'
  if (rol === 'NEGOCIO') return '/elegir'
  return '/'
}

export function SesionProveedor({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)

  const expirar = useCallback(() => {
    olvidarVista()
    guardarToken(null)
    setUsuario(null)
  }, [])

  const salir = useCallback(() => {
    olvidarVista()
    setUsuario(null)
    quitarPushSilencioso().finally(() => guardarToken(null))
  }, [])

  useEffect(() => {
    configurarExpiracion(expirar)
  }, [expirar])

  useEffect(() => {
    async function iniciar() {
      if (!leerToken()) {
        setCargando(false)
        return
      }
      try {
        setUsuario(await api('/auth/me'))
      } catch {
        expirar()
      } finally {
        setCargando(false)
      }
    }
    iniciar()
  }, [expirar])

  function entrar(respuesta) {
    guardarToken(respuesta.token)
    setUsuario(respuesta.usuario)
    return respuesta.usuario
  }

  async function ingresar(correo, password) {
    return entrar(await api('/auth/login', { metodo: 'POST', cuerpo: { correo, password } }))
  }

  async function ingresarConGoogle(accessToken) {
    return entrar(await api('/auth/supabase', { metodo: 'POST', cuerpo: { accessToken, aceptoPrivacidad: true } }))
  }

  async function registrarCliente(datos) {
    return entrar(await api('/auth/registro', { metodo: 'POST', cuerpo: datos }))
  }

  async function registrarNegocio(datos) {
    return entrar(await api('/auth/registro-negocio', { metodo: 'POST', cuerpo: datos }))
  }

  async function registrarPuestoConCuenta(datos) {
    return entrar(await api('/auth/puesto/existente', { metodo: 'POST', cuerpo: datos }))
  }

  return (
    <SesionContexto.Provider value={{ usuario, setUsuario, cargando, ingresar, ingresarConGoogle, registrarCliente, registrarNegocio, registrarPuestoConCuenta, salir }}>
      {children}
    </SesionContexto.Provider>
  )
}

export function useSesion() {
  return useContext(SesionContexto)
}
