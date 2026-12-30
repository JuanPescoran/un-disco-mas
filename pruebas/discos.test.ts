import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { armar, cargasPosibles } from '../src/nucleo/discos'
import { discosArbitrarios } from './apoyo'

const juego = [{ peso: 10, pares: 2 }, { peso: 5, pares: 1 }, { peso: 1.25, pares: 1 }]

describe('discos', () => {
  it('lista solo cargas armables y en orden', () => {
    expect(cargasPosibles(20, [{ peso: 1.25, pares: 2 }])).toEqual([20, 22.5, 25])
    expect(cargasPosibles(20, [])).toEqual([20])
  })

  it('dice qué va a cada lado con la menor cantidad de discos', () => {
    expect(armar(62.5, 20, juego)).toEqual([10, 10, 1.25])
    expect(armar(52.5, 20, juego)).toEqual([10, 5, 1.25])
    expect(armar(20, 20, juego)).toEqual([])
    expect(armar(80, 20, [{ peso: 20, pares: 2 }, { peso: 15, pares: 2 }])).toEqual([15, 15])
  })

  it('prefiere un disco antes que dos que suman lo mismo', () => {
    expect(armar(40, 20, [{ peso: 10, pares: 1 }, { peso: 5, pares: 2 }])).toEqual([10])
  })

  it('explica cómo corregir una carga que no se arma', () => {
    expect(() => armar(21, 20, juego)).toThrow('usa 20 kg o 22.5 kg')
    expect(() => armar(19, 20, juego)).toThrow('usa 20 kg')
  })

  it('rechaza barra y discos malos', () => {
    expect(() => cargasPosibles(Number.NaN, [])).toThrow('Peso de la barra')
    expect(() => cargasPosibles(20, [{ peso: -5, pares: 1 }])).toThrow('Disco 1, peso')
    expect(() => cargasPosibles(20, [{ peso: 5, pares: 0.5 }])).toThrow('Disco 1, pares')
    expect(() => cargasPosibles(20, [{ peso: 1.001, pares: 1 }])).toThrow('0.005')
    expect(() => cargasPosibles(20, [{ peso: 5, pares: 1 }, { peso: 5, pares: 1 }])).toThrow('repetido')
  })

  it('toda carga posible se arma y suma justo', () => {
    fc.assert(
      fc.property(discosArbitrarios, fc.constantFrom(10, 15, 20), (discos, barra) => {
        for (const carga of cargasPosibles(barra, discos)) {
          const lado = armar(carga, barra, discos)
          expect(barra + 2 * lado.reduce((a, b) => a + b, 0)).toBeCloseTo(carga, 9)
          for (const d of discos) expect(lado.filter((p) => p === d.peso).length).toBeLessThanOrEqual(d.pares)
        }
      }),
      { numRuns: 50 },
    )
  })
})
