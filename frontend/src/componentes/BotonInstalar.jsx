import { useState, useSyncExternalStore } from 'react'
import { Download } from 'lucide-react'
import { escuchar, esIphone, instalar, puedeOfrecer } from '../util/instalar'

export default function BotonInstalar() {
  const visible = useSyncExternalStore(escuchar, puedeOfrecer)
  const [pasos, setPasos] = useState(false)

  if (!visible) return null

  async function tocar() {
    if (!(await instalar())) setPasos(true)
  }

  return (
    <div className="columna" style={{ gap: 8 }}>
      <button type="button" className="boton secundario ancho" onClick={tocar}>
        <Download size={20} />
        Instalar app
      </button>
      {pasos && (
        <div className="aviso info" role="status">
          {esIphone()
            ? 'En Safari toca Compartir y luego "Agregar a inicio".'
            : 'En Chrome toca los tres puntos y luego "Instalar app". Si abriste el enlace desde WhatsApp o Facebook, ábrelo primero en Chrome.'}
        </div>
      )}
    </div>
  )
}
