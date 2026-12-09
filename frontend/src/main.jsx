import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import SinConexion from './componentes/SinConexion'
import { Cargando } from './componentes/Ui'
import { AvisoProveedor } from './contexto/Aviso'
import { SesionProveedor } from './contexto/Sesion'
import { TemaProveedor } from './contexto/Tema'
import './estilos.css'
import './util/instalar'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <TemaProveedor>
        <AvisoProveedor>
          <SesionProveedor>
            <SinConexion />
            <Suspense fallback={<Cargando />}>
              <App />
            </Suspense>
          </SesionProveedor>
        </AvisoProveedor>
      </TemaProveedor>
    </BrowserRouter>
  </StrictMode>
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
