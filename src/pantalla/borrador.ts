import type { Sesion } from '../nucleo'

/** Una sesión a medio anotar. */
export interface Borrador {
  fecha: string
  carga: number
  repeticiones: number[]
  dolor: boolean
}

/** Lee lo que quedó a medio anotar hoy. Si es de otro día o no se puede leer, empieza de nuevo. */
export function leerBorrador(texto: string | null, hoy: string, carga: number): Borrador {
  const nuevo = { fecha: hoy, carga, repeticiones: [], dolor: false }
  try {
    const b = JSON.parse(texto ?? 'null') as Borrador | null
    if (b?.fecha !== hoy || !Array.isArray(b.repeticiones) || typeof b.carga !== 'number') return nuevo
    return { fecha: hoy, carga: b.carga, repeticiones: b.repeticiones, dolor: b.dolor === true }
  } catch {
    return nuevo
  }
}

/** El borrador para corregir una sesión ya guardada: parte de todo lo que se anotó. */
export function desdeSesion({ fecha, carga, repeticiones, dolor }: Sesion): Borrador {
  return { fecha, carga, repeticiones: [...repeticiones], dolor }
}

/** Las repeticiones escritas a mano, o null si no es un entero de 0 a 100. */
export function aRepeticiones(texto: string): number | null {
  return /^\d{1,3}$/.test(texto) && Number(texto) <= 100 ? Number(texto) : null
}
