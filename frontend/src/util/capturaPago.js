import { comprimir } from './imagen'

const LIMITE = 380 * 1024

export function extraerDatos(texto) {
  const plano = (texto || '').replace(/[|]/g, ' ')
  const candidatos = [
    plano.match(/oper[^\s\d]{2,9}[^\d]{0,25}?(\d[\d -]{3,22}\d)/i),
    plano.match(/(?:transac[^\s\d]{2,9}|c[^\s\d]{1,2}digo)[^\d]{0,25}?(\d[\d -]{3,22}\d)/i)
  ]
  let referencia = null
  for (const c of candidatos) {
    const limpio = c ? c[1].replace(/[\s-]/g, '') : ''
    if (limpio.length >= 4 && limpio.length <= 20) {
      referencia = limpio
      break
    }
  }
  const montos = [...plano.matchAll(/S\s*\/\s*\.?\s*(\d{1,5}(?:[.,]\d{1,2})?)/g)].map((m) => Number(m[1].replace(',', '.')))
  return { referencia, montos }
}

const sinTildes = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function nombreAparece(texto, nombre) {
  const plano = sinTildes(texto || '')
  if (plano.length < 40) return true
  const partes = sinTildes(nombre || '')
    .split(/\s+/)
    .filter((p) => p.length >= 3)
  return partes.length === 0 || partes.some((p) => plano.includes(p))
}

function pesoDe(datos) {
  return Math.round(((datos.length - datos.indexOf(',') - 1) * 3) / 4)
}

export async function leerCaptura(archivo) {
  let datos = await comprimir(archivo, 1400, 0.7)
  if (pesoDe(datos) > LIMITE) datos = await comprimir(archivo, 1000, 0.6)
  if (pesoDe(datos) > LIMITE) throw new Error('La captura es muy pesada. Prueba con otra')

  let texto = ''
  try {
    const { createWorker } = await import('tesseract.js')
    const lector = await createWorker('eng')
    try {
      texto = (await lector.recognize(datos)).data.text
    } finally {
      await lector.terminate()
    }
  } catch {
    texto = ''
  }

  return { datos, texto, ...extraerDatos(texto) }
}
