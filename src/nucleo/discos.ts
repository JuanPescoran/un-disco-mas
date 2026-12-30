import { fallar, num } from './errores'

export interface Disco {
  peso: number
  pares: number
}

export const PASO_GRAMOS = 5
export const CARGA_MAXIMA = 1000

/** Pasa kilos a gramos enteros, para que las sumas sean exactas. Rechaza lo que no sea múltiplo de 0,005 kg. */
export function gramos(kg: unknown, dato: string): number {
  if (typeof kg !== 'number' || !Number.isFinite(kg) || kg <= 0 || kg > CARGA_MAXIMA) {
    fallar(dato, `debe ser un número de kilos mayor que 0 y de ${CARGA_MAXIMA} como máximo`)
  }
  const g = Math.round(kg * 1000)
  if (Math.abs(kg * 1000 - g) > 1e-6 || g % PASO_GRAMOS !== 0) {
    fallar(dato, `${num(kg, 6)} kg es demasiado fino; usa múltiplos de 0,005 kg`)
  }
  return g
}

interface EnGramos {
  barra: number
  discos: { g: number; pares: number }[]
}

function revisar(barra: unknown, discos: unknown): EnGramos {
  const base = gramos(barra, 'barra')
  if (!Array.isArray(discos) || discos.length > 20) fallar('discos', 'debe ser una lista de 20 tipos de disco como máximo')
  const vistos = new Set<number>()
  let total = base
  const lista = discos.map((d: Disco | null | undefined, i) => {
    const g = gramos(d?.peso, `discos[${i}].peso`)
    const pares = d?.pares
    if (typeof pares !== 'number' || !Number.isInteger(pares) || pares < 1 || pares > 20) {
      fallar(`discos[${i}].pares`, 'debe ser un entero de 1 a 20 (un par es un disco por lado)')
    }
    if (vistos.has(g)) fallar(`discos[${i}].peso`, `el disco de ${num(g / 1000)} kg está repetido; junta sus pares`)
    vistos.add(g)
    total += 2 * g * pares
    return { g, pares }
  })
  if (lista.reduce((n, d) => n + d.pares, 0) > 100) fallar('discos', 'pasan de 100 pares en total; deja solo los que se usan')
  if (total > CARGA_MAXIMA * 1000) fallar('discos', `la barra con todos los discos pasa de ${CARGA_MAXIMA} kg; quita pares`)
  return { barra: base, discos: lista.sort((a, b) => b.g - a.g) }
}

/** Mínimo de discos por lado para cada suma alcanzable, recorriendo de los discos grandes a los chicos. */
function combinar({ discos }: EnGramos): Map<number, number[]> {
  let sumas = new Map<number, number[]>([[0, []]])
  for (const { g, pares } of discos) {
    const nuevas = new Map(sumas)
    for (const [suma, lado] of sumas) {
      for (let k = 1; k <= pares; k++) {
        const total = suma + k * g
        const previa = nuevas.get(total)
        if (!previa || previa.length > lado.length + k) nuevas.set(total, [...lado, ...Array<number>(k).fill(g)])
      }
    }
    sumas = nuevas
  }
  return sumas
}

const memoria = new Map<string, Map<number, number[]>>()

function tabla(barra: unknown, discos: unknown): { base: number; sumas: Map<number, number[]> } {
  const datos = revisar(barra, discos)
  const clave = JSON.stringify(datos.discos)
  let sumas = memoria.get(clave)
  if (!sumas) {
    sumas = combinar(datos)
    if (memoria.size >= 20) memoria.clear()
    memoria.set(clave, sumas)
  }
  return { base: datos.barra, sumas }
}

/** Todas las cargas totales, en kilos y de menor a mayor, que se pueden armar con la barra y los pares de discos. */
export function cargasPosibles(barra: number, discos: readonly Disco[]): number[] {
  const { base, sumas } = tabla(barra, discos)
  return [...sumas.keys()].map((s) => base + 2 * s).sort((a, b) => a - b).map((g) => g / 1000)
}

/** Discos que van en cada lado, del más pesado al más liviano, usando la menor cantidad posible. */
export function armar(carga: number, barra: number, discos: readonly Disco[]): number[] {
  const objetivo = gramos(carga, 'carga')
  const { base, sumas } = tabla(barra, discos)
  const lado = sumas.get((objetivo - base) / 2)
  if (!lado) {
    const todas = cargasPosibles(barra, discos)
    const cercanas = [todas.filter((c) => c < carga).at(-1), todas.find((c) => c > carga)]
      .filter((c) => c !== undefined)
      .map((c) => `${num(c)} kg`)
    fallar('carga', `${num(carga)} kg no se puede armar con esa barra y esos discos; usa ${cercanas.join(' o ')}`)
  }
  return lado.map((g) => g / 1000)
}
