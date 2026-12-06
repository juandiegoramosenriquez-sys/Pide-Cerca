export const ESTILOS = [
  { clave: 'salvia', nombre: 'Salvia', claro: ['#FFFFFF', '#4F8A6B', '#E1EFE7', '#1F2A24'], oscuro: ['#1F2622', '#7CC3A0', '#26362E', '#E6EDE8'] },
  { clave: 'cielo', nombre: 'Cielo', claro: ['#FFFFFF', '#3F7FBF', '#E1ECF8', '#1B2733'], oscuro: ['#1E252E', '#7FB2E6', '#25344A', '#E5ECF3'] },
  { clave: 'lavanda', nombre: 'Lavanda', claro: ['#FFFFFF', '#7A62C2', '#ECE6F8', '#251F33'], oscuro: ['#231F2B', '#B2A0EA', '#322B45', '#ECE8F4'] },
  { clave: 'turquesa', nombre: 'Turquesa', claro: ['#FFFFFF', '#2A8C8C', '#DCF0F0', '#17292B'], oscuro: ['#1B2627', '#5CC0BE', '#20393A', '#E2EFEF'] },
  { clave: 'grafito', nombre: 'Grafito', claro: ['#FFFFFF', '#4A5560', '#E9EBED', '#222222'], oscuro: ['#212121', '#C3CBD3', '#2E3338', '#EDEDED'] },
  { clave: 'rojito', nombre: 'Rojito', claro: ['#FFFFFF', '#D14B5A', '#FBE3E6', '#2B2024'], oscuro: ['#282125', '#F0808D', '#3A2429', '#F2E9EB'] }
]

export const ESTILO_INICIAL = 'salvia'

export const DISENOS = [{ clave: 'clasico', nombre: 'Clásico', detalle: 'El de ahora, con tarjetas' }]

export const DISENO_INICIAL = 'clasico'

export function barraDe(estilo, modo) {
  const e = ESTILOS.find((x) => x.clave === estilo) || ESTILOS[0]
  return e[modo][0]
}
