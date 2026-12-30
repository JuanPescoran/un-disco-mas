import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { cargasPosibles } from '../src/nucleo/discos'
import { AVISO_DOLOR, proponer } from '../src/nucleo/propuesta'
import { registrarSesion } from '../src/nucleo/sesiones'
import type { Ejercicio, Sesion } from '../src/nucleo/tipos'
import { discosArbitrarios, ejercicio, historial } from './apoyo'

const hoy = '2026-03-10'
const una = (e: Ejercicio, repeticiones: number[], dolor = false, carga = e.cargaActual, fecha = '2026-03-09') =>
  registrarSesion([], e, { fecha, carga, repeticiones, dolor })

describe('proponer', () => {
  it('sube de 60 a 62.5 cuando todas las series llegan al máximo', () => {
    const p = proponer(ejercicio(), una(ejercicio(), [8, 8, 8]), hoy)
    expect(p).toMatchObject({ accion: 'SUBIR', carga: 62.5, discosPorLado: [20, 1.25], regla: { id: 'subir' } })
    expect(p.motivo).toBe('Con 60 kg hizo 8-8-8: sube a 62.5 kg (+4.2 %).')
  })

  it('con 20 kg el salto de 2.5 es 12.5 %: suma repeticiones y dice qué disco falta', () => {
    const e = ejercicio({ cargaActual: 20, barra: 15 })
    const p = proponer(e, una(e, [8, 8, 8]), hoy)
    expect(p).toMatchObject({ accion: 'SUMAR_REPETICIONES', carga: 20, discoQueFalta: 0.25 })
    expect(p.motivo).toContain('+12.5 %')
  })

  it('acepta justo 2 % y justo 10 %', () => {
    const dos = ejercicio({ cargaActual: 50, barra: 20, discos: [{ peso: 15, pares: 1 }, { peso: 0.5, pares: 1 }] })
    expect(proponer(dos, una(dos, [8, 8, 8]), hoy)).toMatchObject({ accion: 'SUBIR', carga: 51 })
    const diez = ejercicio({ cargaActual: 50, barra: 20, discos: [{ peso: 15, pares: 1 }, { peso: 2.5, pares: 1 }] })
    expect(proponer(diez, una(diez, [8, 8, 8]), hoy)).toMatchObject({ accion: 'SUBIR', carga: 55 })
  })

  it('salta las cargas que suben menos de 2 %', () => {
    const e = ejercicio({ discos: [...ejercicio().discos, { peso: 0.25, pares: 1 }] })
    expect(proponer(e, una(e, [8, 8, 8]), hoy)).toMatchObject({ accion: 'SUBIR', carga: 62.5 })
  })

  it('con otra carga o sin datos del registro, dice qué falta', () => {
    expect(() => registrarSesion([], ejercicio(), undefined as never)).toThrow('Sesión')
  })

  it('no sube si el primer salto es de 11 %', () => {
    const e = ejercicio({ cargaActual: 50, discos: [{ peso: 15, pares: 1 }, { peso: 2.75, pares: 1 }] })
    expect(proponer(e, una(e, [8, 8, 8]), hoy)).toMatchObject({ accion: 'SUMAR_REPETICIONES', carga: 50 })
  })

  it('sin discos más pesados no sube', () => {
    const e = ejercicio({ cargaActual: 20, discos: [] })
    expect(proponer(e, una(e, [8, 8, 8]), hoy)).toMatchObject({ accion: 'SUMAR_REPETICIONES', carga: 20 })
  })

  it('dentro del rango repite y busca una repetición más', () => {
    expect(proponer(ejercicio(), una(ejercicio(), [8, 7, 6]), hoy)).toMatchObject({ accion: 'SUMAR_REPETICIONES', carga: 60 })
  })

  it('bajo el mínimo o con series de menos, repite', () => {
    expect(proponer(ejercicio(), una(ejercicio(), [8, 8, 5]), hoy)).toMatchObject({ accion: 'REPETIR', carga: 60 })
    expect(proponer(ejercicio(), una(ejercicio(), [8, 8]), hoy)).toMatchObject({ accion: 'REPETIR', carga: 60 })
  })

  it('al tercer fallo seguido baja a 52.5', () => {
    const e = ejercicio()
    const dos = historial(e, [['2026-03-01', [5, 5, 5]], ['2026-03-04', [5, 5, 5]]])
    expect(proponer(e, dos, '2026-03-05').accion).toBe('REPETIR')
    const tres = historial(e, [['2026-03-01', [5, 5, 5]], ['2026-03-04', [5, 5, 5]], ['2026-03-09', [6, 6, 5]]])
    const p = proponer(e, tres, hoy)
    expect(p).toMatchObject({ accion: 'BAJAR', carga: 52.5, datos: { fallosSeguidos: 3 } })
    expect(p.motivo).toContain('54 kg')
  })

  it('baja a un 90 % exacto cuando se puede armar', () => {
    const e = ejercicio({ discos: [{ peso: 20, pares: 1 }, { peso: 17, pares: 1 }] })
    const h = historial(e, [['2026-03-01', [5]], ['2026-03-04', [5]], ['2026-03-09', [5]]])
    expect(proponer(e, h, hoy)).toMatchObject({ accion: 'BAJAR', carga: 54 })
  })

  it('un acierto corta la racha de fallos', () => {
    const e = ejercicio()
    const h = historial(e, [['2026-03-01', [5, 5, 5]], ['2026-03-04', [7, 7, 7]], ['2026-03-09', [5, 5, 5]]])
    expect(proponer(e, h, hoy).accion).toBe('REPETIR')
  })

  it('tercer fallo sin carga menor lo decide el entrenador', () => {
    const e = ejercicio({ cargaActual: 20 })
    const h = historial(e, [['2026-03-01', [1]], ['2026-03-04', [1]], ['2026-03-09', [1]]])
    expect(proponer(e, h, hoy)).toMatchObject({ accion: 'DECIDE_EL_ENTRENADOR', carga: null })
  })

  it.each([[7, 'SUBIR'], [8, 'REPETIR'], [14, 'REPETIR'], [15, 'DECIDE_EL_ENTRENADOR']])(
    'tras %i días: %s', (dias, accion) => {
      const e = ejercicio()
      const fecha = new Date(Date.parse(hoy) - dias * 86_400_000).toISOString().slice(0, 10)
      expect(proponer(e, una(e, [8, 8, 8], false, 60, fecha), hoy).accion).toBe(accion)
    })

  it('los umbrales se configuran', () => {
    const e = ejercicio()
    const p = proponer(e, una(e, [8, 8, 8]), '2026-03-12', { diasParaRepetir: 2, diasMaximos: 30 })
    expect(p.regla.id).toBe('ausencia-corta')
    expect(() => proponer(e, [], hoy, { diasParaRepetir: 20, diasMaximos: 14 })).toThrow('días para repetir')
  })

  it('con dolor nunca propone y avisa', () => {
    const p = proponer(ejercicio(), una(ejercicio(), [8, 8, 8], true), hoy)
    expect(p).toMatchObject({ accion: 'DECIDE_EL_ENTRENADOR', carga: null, discosPorLado: null, aviso: AVISO_DOLOR })
  })

  it('con otra carga distinta de la pedida decide el entrenador', () => {
    expect(proponer(ejercicio(), una(ejercicio(), [8, 8, 8], false, 70), hoy).regla.id).toBe('otra-carga')
  })

  it('si el plan cambió, no usa la sesión anterior', () => {
    const p = proponer(ejercicio({ cargaActual: 62.5 }), una(ejercicio(), [8, 8, 8]), hoy)
    expect(p).toMatchObject({ accion: 'REPETIR', carga: 62.5 })
  })

  it('sin sesiones empieza con la carga del plan', () => {
    expect(proponer(ejercicio(), [], hoy)).toMatchObject({ accion: 'REPETIR', carga: 60 })
  })

  it('rechaza datos malos diciendo cuál', () => {
    const e = ejercicio()
    expect(() => proponer(e, [], '2026-02-30')).toThrow('Fecha de hoy')
    expect(() => proponer({ ...e, cargaActual: 61 }, [], hoy)).toThrow('no se puede armar')
    expect(() => proponer({ ...e, repeticionesMaximas: 5 }, [], hoy)).toThrow('repeticiones máximas')
    expect(() => proponer(e, [{ ...una(e, [8])[0] as Sesion, repeticiones: [-1] }], hoy)).toThrow('serie 1')
  })

  const casos = fc
    .record({
      discos: discosArbitrarios,
      barra: fc.constantFrom(10, 15, 20),
      elegir: fc.nat(),
      reps: fc.array(fc.array(fc.integer({ min: 0, max: 12 }), { minLength: 1, maxLength: 4 }), { maxLength: 4 }),
      dolor: fc.boolean(),
    })
    .map(({ discos, barra, elegir, reps, dolor }) => {
      const posibles = cargasPosibles(barra, discos)
      const e = ejercicio({ discos, barra, cargaActual: posibles[elegir % posibles.length] as number })
      const h = historial(e, reps.map((r, i) => [`2026-03-0${i + 1}`, r]))
      const ultima = h.at(-1)
      if (ultima) ultima.dolor = dolor
      return { e, h, dolor: dolor && ultima !== undefined }
    })

  it('toda propuesta se puede armar y con dolor nunca hay carga', () => {
    fc.assert(
      fc.property(casos, ({ e, h, dolor }) => {
        const p = proponer(e, h, '2026-03-05')
        if (dolor) expect(p).toMatchObject({ accion: 'DECIDE_EL_ENTRENADOR', carga: null })
        if (p.carga !== null) expect(cargasPosibles(e.barra, e.discos)).toContain(p.carga)
        if (p.accion === 'SUBIR') {
          expect((p.carga as number) / e.cargaActual).toBeGreaterThanOrEqual(1.02 - 1e-9)
          expect((p.carga as number) / e.cargaActual).toBeLessThanOrEqual(1.1 + 1e-9)
        }
        if (p.accion === 'BAJAR') expect(p.carga as number).toBeLessThanOrEqual(e.cargaActual * 0.9 + 1e-9)
      }),
      { numRuns: 200 },
    )
  })
})

describe('conteo de fallos', () => {
  const e = ejercicio()
  const con = (previo: Ejercicio, dolorSegundo = false) => {
    let h = registrarSesion([], previo, { fecha: '2026-03-01', carga: previo.cargaActual, repeticiones: [1, 1, 1], dolor: false })
    h = registrarSesion(h, previo, { fecha: '2026-03-04', carga: previo.cargaActual, repeticiones: [1, 1, 1], dolor: dolorSegundo })
    return registrarSesion(h, e, { fecha: '2026-03-09', carga: 60, repeticiones: [5, 5, 5], dolor: false })
  }

  it.each([
    ['la carga', { cargaActual: 62.5 }],
    ['las series', { series: 5 }],
    ['el mínimo', { repeticionesMinimas: 5 }],
    ['el máximo', { repeticionesMaximas: 10 }],
  ])('empieza de nuevo si cambia %s', (_, cambio) => {
    expect(proponer(e, con(ejercicio(cambio)), hoy)).toMatchObject({ accion: 'REPETIR', datos: { fallosSeguidos: 1 } })
  })
})

describe('dolor y fallos', () => {
  const e = ejercicio()
  const registrar = (h: Sesion[], fecha: string, repeticiones: number[], dolor = false) =>
    registrarSesion(h, e, { fecha, carga: 60, repeticiones, dolor })

  it('un día con dolor no cuenta como fallo ni corta la racha', () => {
    let h = registrar([], '2026-03-01', [5, 5, 5])
    h = registrar(h, '2026-03-03', [2, 0, 0], true)
    h = registrar(h, '2026-03-05', [5, 5, 5])
    expect(proponer(e, h, hoy)).toMatchObject({ accion: 'REPETIR', datos: { fallosSeguidos: 2 } })
    expect(proponer(e, registrar(h, '2026-03-07', [5, 5, 5]), hoy)).toMatchObject({ accion: 'BAJAR', datos: { fallosSeguidos: 3 } })
  })
})

describe('vuelta de una pausa', () => {
  const e = ejercicio()
  const hizo = (carga: number) => registrarSesion([], e, { fecha: '2026-03-01', carga, repeticiones: [3, 3, 3], dolor: false })

  it('parte de la última carga hecha si fue menor que la del plan', () => {
    const p = proponer(e, hizo(25), '2026-03-09')
    expect(p).toMatchObject({ accion: 'REPETIR', carga: 25, regla: { id: 'ausencia-corta' } })
    expect(p.motivo).toContain('25 kg')
    expect(proponer(e, hizo(70), '2026-03-09').carga).toBe(60)
  })

  it('si esa carga ya no se arma, toma la de abajo; si no hay, decide el entrenador', () => {
    expect(proponer(e, hizo(26), '2026-03-09').carga).toBe(25)
    expect(proponer(e, hizo(10), '2026-03-09')).toMatchObject({ accion: 'DECIDE_EL_ENTRENADOR', carga: null })
  })
})
