import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { cambiarPlan, escribirArchivo, juntar, leerArchivo, nuevoArchivo } from '../src/nucleo/archivo'
import { aprobar, corregir, decisionVigente, proponerEnPlan } from '../src/nucleo/decisiones'
import { registrarSesion } from '../src/nucleo/sesiones'
import type { Archivo } from '../src/nucleo/tipos'
import ejemplo from '../src/datos/ejemplo.json'
import { ejercicio } from './apoyo'

const hoy = '2026-03-10'
const plan = () => nuevoArchivo('plan-1', 'Fuerza', [ejercicio()])
const con = (a: Archivo, fecha: string, repeticiones: number[], dolor = false): Archivo => ({
  ...a,
  sesiones: registrarSesion(a.sesiones, a.plan.ejercicios[0]!, {
    fecha, carga: a.plan.ejercicios[0]!.cargaActual, repeticiones, dolor,
  }),
})

describe('decisiones', () => {
  const listo = () => con(plan(), '2026-03-09', [8, 8, 8])

  it('la carga no cambia hasta que el entrenador aprueba', () => {
    const a = listo()
    const p = proponerEnPlan(a, 'sentadilla', hoy)
    expect(a.plan.ejercicios[0]!.cargaActual).toBe(60)
    const b = aprobar(a, p, hoy)
    expect(b.plan).toMatchObject({ revision: 2, ejercicios: [{ cargaActual: 62.5 }] })
    expect(b.decisiones).toMatchObject([{ numero: 1, tipo: 'APROBADA', carga: 62.5 }])
    expect(a.decisiones).toEqual([])
    expect(decisionVigente(b, 'sentadilla')?.carga).toBe(62.5)
    expect(() => aprobar(b, proponerEnPlan(b, 'sentadilla', hoy), hoy)).toThrow('ya está decidida')
  })

  it('al corregir pide motivo, exige una carga armable y agrega al historial', () => {
    const a = listo()
    const p = proponerEnPlan(a, 'sentadilla', hoy)
    expect(() => corregir(a, p, hoy, 60, ' ')).toThrow('motivo')
    expect(() => corregir(a, p, hoy, 61, 'x')).toThrow('no se puede armar')
    const b = corregir(a, p, hoy, 60, 'Durmió poco')
    const c = corregir(b, proponerEnPlan(b, 'sentadilla', hoy), hoy, 62.5, 'Se ve bien')
    expect(c.decisiones.map((d) => d.numero)).toEqual([1, 2])
    expect(c.decisiones[0]).toEqual(b.decisiones[0])
  })

  it('no aprueba una propuesta vieja ni una sin carga', () => {
    const a = listo()
    const p = proponerEnPlan(a, 'sentadilla', hoy)
    expect(() => aprobar(a, p, '2026-03-30')).toThrow('cambió')
    const b = con(plan(), '2026-03-09', [8, 8, 8], true)
    expect(() => aprobar(b, proponerEnPlan(b, 'sentadilla', hoy), hoy)).toThrow('corregir')
  })

  it('sin propuesta lo dice', () => {
    expect(() => aprobar(listo(), null as never, hoy)).toThrow('propuesta')
    expect(() => corregir(listo(), null as never, hoy, 60, 'x')).toThrow('propuesta')
  })

  it('una sesión nueva vuelve a dejar la propuesta por revisar', () => {
    const a = listo()
    const b = aprobar(a, proponerEnPlan(a, 'sentadilla', hoy), hoy)
    expect(decisionVigente(con(b, '2026-03-11', [7, 7, 7]), 'sentadilla')).toBeNull()
  })
})

describe('archivos', () => {
  it('va y vuelve sin perder nada', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    expect(leerArchivo(escribirArchivo(a))).toEqual(a)
  })

  it('juntar dos veces no duplica sesiones', () => {
    const a = plan()
    const alumno = con(a, '2026-03-09', [8, 8, 8])
    const una = juntar(a, alumno)
    expect(juntar(una, alumno).sesiones).toHaveLength(1)
  })

  it('el plan aprobado gana al que devuelve el alumno', () => {
    const enviado = con(plan(), '2026-03-09', [8, 8, 8])
    const entrenador = aprobar(enviado, proponerEnPlan(enviado, 'sentadilla', hoy), hoy)
    for (const junto of [juntar(entrenador, enviado), juntar(enviado, entrenador)]) {
      expect(junto.plan.ejercicios[0]!.cargaActual).toBe(62.5)
      expect(junto.decisiones).toHaveLength(1)
    }
  })

  it('una corrección del alumno reemplaza a la anterior', () => {
    const primero = con(plan(), '2026-03-09', [8, 8, 8])
    const corregido = con(primero, '2026-03-09', [8, 8, 5])
    const junto = juntar(corregido, primero)
    expect(proponerEnPlan(junto, 'sentadilla', hoy).accion).toBe('REPETIR')
  })

  it('dos versiones iguales en número y distintas en datos no se mezclan en silencio', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    const b = con(plan(), '2026-03-09', [8, 8, 7])
    expect(() => juntar(a, b)).toThrow('dos versiones')
  })

  it('rechaza lo que no es válido diciendo qué es', () => {
    const malo = (cambio: (a: any) => void) => {
      const a = JSON.parse(escribirArchivo(con(plan(), '2026-03-09', [8, 8, 8])))
      cambio(a)
      return () => leerArchivo(JSON.stringify(a))
    }
    expect(() => leerArchivo('{')).toThrow('JSON')
    expect(() => leerArchivo('null')).toThrow('formato')
    expect(malo((a) => (a.version = 2))).toThrow('versión 1')
    expect(malo((a) => (a.extra = 1))).toThrow('archivo.extra')
    expect(malo((a) => delete a.plan.umbrales)).toThrow('plan.umbrales')
    expect(malo((a) => (a.sesiones[0].dolor = 'no'))).toThrow('sesiones[0].dolor')
    expect(malo((a) => a.plan.ejercicios.push(a.plan.ejercicios[0]))).toThrow('repetido')
    expect(malo((a) => (a.plan.ejercicios[0].discos[0].color = 'rojo'))).toThrow('discos[0].color')
  })

  it('no junta planes distintos ni ediciones paralelas', () => {
    expect(() => juntar(plan(), nuevoArchivo('plan-2', 'Otro'))).toThrow('planes distintos')
    expect(() => juntar(plan(), nuevoArchivo('plan-1', 'Fuerza', [ejercicio({ series: 4 })]))).toThrow('por separado')
  })

  it('el orden de importación no cambia el resultado', () => {
    const dias = fc.uniqueArray(
      fc.record({ dia: fc.integer({ min: 1, max: 9 }), reps: fc.array(fc.integer({ min: 0, max: 10 }), { minLength: 1, maxLength: 3 }) }),
      { selector: (d) => d.dia, maxLength: 6 },
    )
    fc.assert(
      fc.property(dias, fc.array(fc.subarray([0, 1, 2, 3, 4, 5]), { minLength: 3, maxLength: 3 }), (todas, repartos) => {
        const completo = todas.reduce((a, d) => con(a, `2026-03-0${d.dia}`, d.reps), plan())
        const [a, b, c] = repartos.map((indices) => ({
          ...completo,
          sesiones: completo.sesiones.filter((_, i) => indices.includes(i)),
        })) as [Archivo, Archivo, Archivo]
        const esperado = escribirArchivo(juntar(juntar(a, b), c))
        expect(escribirArchivo(juntar(juntar(c, a), b))).toBe(esperado)
        expect(escribirArchivo(juntar(b, juntar(c, a)))).toBe(esperado)
      }),
    )
  })
})

describe('ejemplo', () => {
  it('es válido, está marcado y muestra las cuatro salidas', () => {
    const a = leerArchivo(JSON.stringify(ejemplo))
    expect(a.ejemplo).toBe(true)
    expect(a.plan.ejercicios.map((e) => proponerEnPlan(a, e.id, '2026-12-28').accion)).toEqual(
      ['SUBIR', 'SUMAR_REPETICIONES', 'SUMAR_REPETICIONES', 'BAJAR', 'DECIDE_EL_ENTRENADOR'],
    )
  })
})

describe('fechas futuras', () => {
  const futura = (dolor: boolean) => con(con(plan(), '2026-03-09', [8, 8, 8]), '9999-12-31', [1, 1, 1], dolor)

  it('no bloquean la propuesta y se avisa', () => {
    const p = proponerEnPlan(futura(false), 'sentadilla', hoy)
    expect(p).toMatchObject({ accion: 'SUBIR', carga: 62.5 })
    expect(p.aviso).toContain('9999-12-31')
  })

  it('si traen dolor, decide el entrenador', () => {
    expect(proponerEnPlan(futura(true), 'sentadilla', hoy)).toMatchObject({ accion: 'DECIDE_EL_ENTRENADOR', carga: null })
  })

  it('no dejan la decisión pegada', () => {
    const a = futura(false)
    const b = aprobar(a, proponerEnPlan(a, 'sentadilla', hoy), hoy)
    expect(decisionVigente(b, 'sentadilla', hoy)?.sesionBase?.fecha).toBe('2026-03-09')
    expect(decisionVigente(con(b, '2026-03-11', [7, 7, 7]), 'sentadilla', '2026-03-11')).toBeNull()
  })
})

describe('contadores al tope', () => {
  const tope = 1_000_000

  it('un número de decisión o una revisión al tope no impiden decidir ni exportar', () => {
    const limpio = con(plan(), '2026-03-09', [8, 8, 8])
    const b = aprobar(limpio, proponerEnPlan(limpio, 'sentadilla', hoy), hoy)
    const a: Archivo = { ...b, plan: { ...b.plan, revision: tope }, decisiones: [{ ...b.decisiones[0]!, numero: tope }] }
    const c = corregir(a, proponerEnPlan(a, 'sentadilla', hoy), hoy, 60, 'x')
    expect(() => escribirArchivo(c)).not.toThrow()
    expect(c.decisiones).toHaveLength(2)
  })

  it('una versión de sesión al tope todavía se puede corregir', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    const lleno = { ...a, sesiones: [{ ...a.sesiones[0]!, version: tope }] }
    const b = con(lleno, '2026-03-09', [8, 8, 5])
    expect(b.sesiones).toMatchObject([{ version: tope, repeticiones: [8, 8, 5] }])
    expect(() => escribirArchivo(b)).not.toThrow()
  })
})

describe('topes de lectura', () => {
  const finos = (i: number) => Array.from({ length: 20 }, (_, k) => ({ peso: ((200 + k * 37 - (k === 0 ? i : 0)) * 5) / 1000, pares: 5 }))

  it('rechaza enseguida un juego de discos con demasiadas combinaciones', () => {
    const base = plan()
    const a = {
      ...base,
      plan: { ...base.plan, ejercicios: Array.from({ length: 50 }, (_, i) => ejercicio({ id: `e${i}`, cargaActual: 20, discos: finos(i) })) },
    }
    const antes = performance.now()
    expect(() => leerArchivo(JSON.stringify(a))).toThrow('combinaciones')
    expect(performance.now() - antes).toBeLessThan(1000)
  })
})

describe('quitar un ejercicio', () => {
  it('su historial queda guardado y el archivo sigue siendo válido', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    const b = cambiarPlan(a, { ejercicios: [] })
    expect(leerArchivo(escribirArchivo(b)).sesiones).toHaveLength(1)
  })
})
