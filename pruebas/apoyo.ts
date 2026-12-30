import * as fc from 'fast-check'
import { registrarSesion } from '../src/nucleo/sesiones'
import type { Ejercicio, Sesion } from '../src/nucleo/tipos'

export const discosArbitrarios = fc.uniqueArray(
  fc.record({ peso: fc.constantFrom(0.25, 0.5, 1.25, 2.5, 5, 10, 15, 20, 25), pares: fc.integer({ min: 1, max: 3 }) }),
  { selector: (d) => d.peso, maxLength: 5 },
)

export function ejercicio(cambios: Partial<Ejercicio> = {}): Ejercicio {
  return {
    id: 'sentadilla',
    nombre: 'Sentadilla',
    series: 3,
    repeticionesMinimas: 6,
    repeticionesMaximas: 8,
    cargaActual: 60,
    barra: 20,
    discos: [{ peso: 20, pares: 2 }, { peso: 10, pares: 1 }, { peso: 5, pares: 1 }, { peso: 2.5, pares: 1 }, { peso: 1.25, pares: 1 }],
    ...cambios,
  }
}

export function historial(e: Ejercicio, dias: [string, number[]][]): Sesion[] {
  return dias.reduce<Sesion[]>(
    (todas, [fecha, repeticiones]) =>
      registrarSesion(todas, e, { fecha, carga: e.cargaActual, repeticiones, dolor: false }),
    [],
  )
}
