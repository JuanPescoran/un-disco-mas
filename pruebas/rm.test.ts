import { describe, expect, it } from 'vitest'
import { estimar1RM } from '../src/nucleo/rm'

describe('estimar1RM', () => {
  it('da los valores del ejemplo de 100 lb', () => {
    const diez = estimar1RM(100, 10)
    expect(diez.epley.toFixed(0)).toBe('133')
    expect(diez.brzycki?.toFixed(0)).toBe('133')
    expect(diez.avisos).toEqual([])
    const seis = estimar1RM(100, 6)
    expect(seis.epley.toFixed(1)).toBe('120.0')
    expect(seis.brzycki?.toFixed(2)).toBe('116.13')
  })

  it('con 1 repetición devuelve la carga', () => {
    expect(estimar1RM(100, 1)).toMatchObject({ epley: 100, brzycki: 100, esEstimacion: true })
  })

  it('avisa sobre 10 y no calcula Brzycki desde 37', () => {
    expect(estimar1RM(100, 11).avisos).toHaveLength(1)
    expect(estimar1RM(100, 36).brzycki).toBe(3600)
    expect(estimar1RM(100, 37).brzycki).toBeNull()
  })

  it('rechaza datos sin sentido', () => {
    expect(() => estimar1RM(100, 0)).toThrow('repeticiones')
    expect(() => estimar1RM(100, 2.5)).toThrow('repeticiones')
    expect(() => estimar1RM(-1, 5)).toThrow('carga')
    expect(() => estimar1RM(Number.POSITIVE_INFINITY, 5)).toThrow('carga')
  })
})
