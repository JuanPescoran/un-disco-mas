import { armar, gramos } from './discos'
import { fallar, num } from './errores'
import type { Ejercicio, Pedido, Sesion, Umbrales } from './tipos'

export function objeto<T extends string>(v: unknown, dato: string, claves: readonly T[]): Record<T, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fallar(dato, 'no tiene la forma que se espera; pide que lo exporten otra vez')
  const sobra = Object.keys(v).find((k) => !(claves as readonly string[]).includes(k))
  if (sobra !== undefined) fallar(dato, `trae un dato que la aplicación no conoce («${sobra}»); bórralo`)
  const falta = claves.find((k) => !Object.hasOwn(v, k))
  if (falta) fallar(`${dato}.${falta}`, 'falta; agrégalo')
  return v as Record<T, unknown>
}

export function lista(v: unknown, dato: string, maximo: number): unknown[] {
  if (!Array.isArray(v) || v.length > maximo) fallar(dato, `debe ser una lista de ${num(maximo)} elementos como máximo`)
  return v
}

export function texto(v: unknown, dato: string, maximo = 200): string {
  if (typeof v !== 'string' || v.trim() === '' || v.length > maximo) {
    fallar(dato, `debe ser un texto de 1 a ${num(maximo)} caracteres`)
  }
  return v
}

export function entero(v: unknown, dato: string, minimo: number, maximo: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < minimo || v > maximo) {
    fallar(dato, `debe ser un número entero de ${num(minimo)} a ${num(maximo)}`)
  }
  return v
}

export const TOPE = 1_000_000

/** El siguiente número de un contador, sin pasarse del tope que se acepta al leer. */
export function siguiente(n: number): number {
  return Math.min(n + 1, TOPE)
}

export function booleano(v: unknown, dato: string): boolean {
  if (typeof v !== 'boolean') fallar(dato, 'debe ser sí o no (true o false)')
  return v
}

/** Valida una fecha AAAA-MM-DD que exista en el calendario. */
export function fecha(v: unknown, dato: string): string {
  const real = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
    && new Date(Date.parse(v)).toISOString().startsWith(v)
  if (!real) fallar(dato, 'debe ser una fecha que exista, escrita AAAA-MM-DD (por ejemplo 2026-03-05)')
  return v as string
}

export function diasEntre(desde: string, hasta: string): number {
  return (Date.parse(hasta) - Date.parse(desde)) / 86_400_000
}

export function ejercicio(v: unknown, dato = 'ejercicio'): Ejercicio {
  const o = objeto(v, dato, ['id', 'nombre', 'series', 'repeticionesMinimas', 'repeticionesMaximas', 'cargaActual', 'barra', 'discos'])
  texto(o.id, `${dato}.id`, 80)
  texto(o.nombre, `${dato}.nombre`, 80)
  entero(o.series, `${dato}.series`, 1, 20)
  const minimo = entero(o.repeticionesMinimas, `${dato}.repeticionesMinimas`, 1, 100)
  entero(o.repeticionesMaximas, `${dato}.repeticionesMaximas`, minimo, 100)
  for (const [i, d] of lista(o.discos, `${dato}.discos`, 20).entries()) objeto(d, `${dato}.discos[${i}]`, ['peso', 'pares'])
  const e = v as Ejercicio
  try {
    armar(e.cargaActual, e.barra, e.discos)
  } catch (error) {
    fallar(dato, (error as Error).message)
  }
  return e
}

function pedido(v: unknown, dato: string): Pedido {
  const o = objeto(v, dato, ['carga', 'series', 'repeticionesMinimas', 'repeticionesMaximas'])
  gramos(o.carga, `${dato}.carga`)
  entero(o.series, `${dato}.series`, 1, 20)
  const minimo = entero(o.repeticionesMinimas, `${dato}.repeticionesMinimas`, 1, 100)
  entero(o.repeticionesMaximas, `${dato}.repeticionesMaximas`, minimo, 100)
  return v as Pedido
}

export function sesion(v: unknown, dato = 'sesion'): Sesion {
  const o = objeto(v, dato, ['ejercicioId', 'fecha', 'version', 'carga', 'repeticiones', 'dolor', 'pedido'])
  texto(o.ejercicioId, `${dato}.ejercicioId`, 80)
  fecha(o.fecha, `${dato}.fecha`)
  entero(o.version, `${dato}.version`, 1, TOPE)
  gramos(o.carga, `${dato}.carga`)
  const reps = lista(o.repeticiones, `${dato}.repeticiones`, 30)
  if (reps.length === 0) fallar(`${dato}.repeticiones`, 'anota al menos una serie (0 si no salió ninguna repetición)')
  reps.forEach((r, i) => entero(r, `${dato}.repeticiones[${i}]`, 0, 100))
  booleano(o.dolor, `${dato}.dolor`)
  pedido(o.pedido, `${dato}.pedido`)
  return v as Sesion
}

export function umbrales(v: unknown, dato = 'umbrales'): Umbrales {
  const o = objeto(v, dato, ['diasParaRepetir', 'diasMaximos'])
  const maximos = entero(o.diasMaximos, `${dato}.diasMaximos`, 1, 365)
  const repetir = entero(o.diasParaRepetir, `${dato}.diasParaRepetir`, 1, 365)
  if (repetir > maximos + 1) {
    fallar(`${dato}.diasParaRepetir`, `no puede pasar de ${num(maximos + 1)}, que es uno más que los días máximos`)
  }
  return v as Umbrales
}
