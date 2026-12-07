import { useNavigate } from 'react-router-dom'
import ListaAvisos from '../../componentes/ListaAvisos'
import { useCliente } from './Cliente'

const deCompra = (n) => !n.pedido || n.compra

export default function Avisos() {
  const navegar = useNavigate()
  const { version, revisar } = useCliente()

  return (
    <ListaAvisos
      version={version}
      alActualizar={revisar}
      filtrar={deCompra}
      alAbrirPedido={(id) => navegar(`/pedido/${id}`)}
      alAbrirPuesto={(id) => navegar(`/puesto/${id}`)}
      textoVacio="Aquí te avisaremos cuando tu pedido avance o abra un puesto favorito."
    />
  )
}
