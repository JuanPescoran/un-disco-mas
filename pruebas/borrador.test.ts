import { describe, expect, it } from 'vitest'
import { aRepeticiones, desdeSesion, leerBorrador } from '../src/pantalla/borrador'
import { ejercicio, historial } from './apoyo'

const hoy = '2026-03-10'
const leer = (guardado: unknown) => leerBorrador(JSON.stringify(guardado), hoy, 60)
const vacio = { fecha: hoy, carga: 60, repeticiones: [], dolor: false }

describe('lo que está a medio anotar', () => {
  it('se recupera entero, con el dolor', () => {
    const b = { fecha: hoy, carga: 55, repeticiones: [8, 7], dolor: true }
    expect(leer(b)).toEqual(b)
  })

  it('uno guardado antes de anotar el dolor sigue sirviendo', () => {
    expect(leer({ fecha: hoy, carga: 55, repeticiones: [8] })).toEqual({ fecha: hoy, carga: 55, repeticiones: [8], dolor: false })
  })

  it('el de otro día, el ilegible y el que no existe empiezan de nuevo', () => {
    expect(leer({ fecha: '2026-03-09', carga: 55, repeticiones: [8], dolor: true })).toEqual(vacio)
    expect(leerBorrador('{', hoy, 60)).toEqual(vacio)
    expect(leerBorrador(null, hoy, 60)).toEqual(vacio)
  })

  it('corregir parte de lo que se guardó: carga, series y dolor', () => {
    const [s] = historial(ejercicio(), [[hoy, [8, 8, 5]]])
    expect(desdeSesion({ ...s!, carga: 55, dolor: true })).toEqual({ fecha: hoy, carga: 55, repeticiones: [8, 8, 5], dolor: true })
  })
})

describe('repeticiones escritas en «Otra»', () => {
  it('solo acepta un entero de 0 a 100', () => {
    expect(['0', '12', '100'].map(aRepeticiones)).toEqual([0, 12, 100])
    expect(['', '101', '-1', '7.5', '1e2'].map(aRepeticiones)).toEqual([null, null, null, null, null])
  })
})
