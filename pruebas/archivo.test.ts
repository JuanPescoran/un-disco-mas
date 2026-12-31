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
    expect(() => corregir(a, p, hoy, 60, ' ')).toThrow('Motivo')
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
    expect(() => aprobar(b, proponerEnPlan(b, 'sentadilla', hoy), hoy)).toThrow('Corregir')
  })

  it('no aprueba una carga distinta de la que se mostró', () => {
    const a = listo()
    const vista = { ...proponerEnPlan(a, 'sentadilla', hoy), carga: 70 }
    expect(() => aprobar(a, vista, hoy)).toThrow('cambió')
  })

  it('corregir la sesión deja la propuesta por revisar otra vez', () => {
    const a = listo()
    const b = corregir(a, proponerEnPlan(a, 'sentadilla', hoy), hoy, 60, 'x')
    expect(decisionVigente(b, 'sentadilla')).not.toBeNull()
    expect(decisionVigente(con(b, '2026-03-09', [8, 8, 7]), 'sentadilla')).toBeNull()
  })

  it('sin propuesta lo dice', () => {
    expect(() => aprobar(listo(), null as never, hoy)).toThrow('Propuesta')
    expect(() => corregir(listo(), null as never, hoy, 60, 'x')).toThrow('Propuesta')
  })

  it('una sesión nueva vuelve a dejar la propuesta por revisar', () => {
    const a = listo()
    const b = aprobar(a, proponerEnPlan(a, 'sentadilla', hoy), hoy)
    expect(decisionVigente(con(b, '2026-03-11', [7, 7, 7]), 'sentadilla')).toBeNull()
  })
})

describe('pausas después de decidir', () => {
  const a = con(plan(), '2026-03-09', [8, 8, 8])
  const aprobado = aprobar(a, proponerEnPlan(a, 'sentadilla', hoy), hoy)
  const vale = (x: Archivo, dia: string) => decisionVigente(x, 'sentadilla', dia)

  it('una pausa vuelve a pedir decisión aunque la carga ya estuviera aprobada', () => {
    expect(vale(aprobado, '2026-03-16')?.carga).toBe(62.5)
    expect(vale(aprobado, '2026-03-17')).toBeNull()
    expect(proponerEnPlan(aprobado, 'sentadilla', '2026-03-17')).toMatchObject({ accion: 'REPETIR', carga: 60 })
    expect(vale(aprobado, '2026-04-10')).toBeNull()
    expect(proponerEnPlan(aprobado, 'sentadilla', '2026-04-10').accion).toBe('DECIDE_EL_ENTRENADOR')
  })

  it('lo decidido durante la pausa vale hasta que la pausa pasa a ser larga', () => {
    const vuelta = aprobar(aprobado, proponerEnPlan(aprobado, 'sentadilla', '2026-03-17'), '2026-03-17')
    expect(vale(vuelta, '2026-03-20')?.carga).toBe(60)
    expect(vale(vuelta, '2026-03-24')).toBeNull()
    const larga = corregir(vuelta, proponerEnPlan(vuelta, 'sentadilla', '2026-03-24'), '2026-03-24', 50, 'Vuelve de viaje')
    expect(vale(larga, '2026-04-30')?.carga).toBe(50)
  })
})

describe('archivos', () => {
  it('va y vuelve sin perder nada', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    expect(leerArchivo(escribirArchivo(a))).toEqual(a)
  })

  const delAlumno = (propio: Archivo, recibido: Archivo) => juntar(propio, recibido, 'alumno', hoy)
  const delEntrenador = (propio: Archivo, recibido: Archivo, elegir?: 'propio' | 'recibido') =>
    juntar(propio, recibido, 'entrenador', hoy, elegir)
  const decidir = (a: Archivo, id = 'sentadilla') => aprobar(a, proponerEnPlan(a, id, hoy), hoy)

  it('juntar dos veces no duplica sesiones', () => {
    const a = plan()
    const alumno = con(a, '2026-03-09', [8, 8, 8])
    const una = delAlumno(a, alumno).archivo!
    expect(delAlumno(una, alumno).archivo!.sesiones).toHaveLength(1)
  })

  it('del archivo del alumno solo entran sesiones, y lo dice', () => {
    const base = plan()
    const falso = structuredClone(decidir(con(base, '2026-03-09', [8, 8, 8])))
    falso.plan.revision = 999999
    falso.plan.ejercicios[0]!.cargaActual = 105
    const r = delAlumno(base, falso)
    expect(r.archivo!.plan).toEqual(base.plan)
    expect(r.archivo!.decisiones).toEqual([])
    expect(r.archivo!.sesiones).toHaveLength(1)
    expect(r.avisos.join(' ')).toMatch(/plan.*ignoró.*1 decisión/)
  })

  it('el alumno recibe plan y decisiones sin que le pisen sus sesiones', () => {
    const enviado = con(plan(), '2026-03-09', [8, 8, 8])
    const entrenador = decidir(enviado)
    const alumno = con(plan(), '2026-03-09', [8, 8, 5])
    const r = delEntrenador(alumno, entrenador)
    expect(r.archivo!.plan.ejercicios[0]!.cargaActual).toBe(62.5)
    expect(r.archivo!.decisiones).toHaveLength(1)
    expect(r.archivo!.sesiones).toEqual(alumno.sesiones)
    expect(r.avisos.join(' ')).toContain('tus sesiones')
  })

  it('un archivo viejo del entrenador no deshace el plan nuevo', () => {
    const enviado = con(plan(), '2026-03-09', [8, 8, 8])
    const r = delEntrenador(decidir(enviado), enviado)
    expect(r.archivo!.plan.ejercicios[0]!.cargaActual).toBe(62.5)
    expect(r.avisos.join(' ')).toContain('anterior')
  })

  it('dos ediciones cruzadas se muestran y se elige, con cualquier revisión', () => {
    let base = nuevoArchivo('p', 'p', ['a', 'b', 'c'].map((id) => ejercicio({ id })))
    for (const e of base.plan.ejercicios) {
      base = { ...base, sesiones: registrarSesion(base.sesiones, e, { fecha: '2026-03-09', carga: 60, repeticiones: [8, 8, 8], dolor: false }) }
    }
    const uno = decidir(decidir(base, 'a'), 'b')
    const dos = decidir(base, 'c')
    const duda = delEntrenador(uno, dos)
    expect(duda.archivo).toBeNull()
    expect(duda.conflicto).toEqual({ propio: uno.plan, recibido: dos.plan })
    const cargas = (a: Archivo) => a.plan.ejercicios.map((e) => e.cargaActual)
    const mio = delEntrenador(uno, dos, 'propio').archivo!
    expect(cargas(mio)).toEqual([62.5, 62.5, 60])
    expect(mio.decisiones).toEqual(uno.decisiones)
    const suyo = delEntrenador(uno, dos, 'recibido').archivo!
    expect(cargas(suyo)).toEqual([60, 60, 62.5])
    expect(delEntrenador(mio, dos).archivo!.plan).toEqual(mio.plan)
    expect(delEntrenador(suyo, uno).archivo!.plan).toEqual(suyo.plan)
  })

  it('al juntar dos planes iguales con distinta revisión, los dos quedan como anteriores', () => {
    const carga = (a: Archivo, cargaActual: number) => cambiarPlan(a, { ejercicios: [ejercicio({ cargaActual })] })
    const corto = carga(plan(), 62.5)
    const largo = carga(carga(plan(), 65), 62.5)
    const nuevo = carga(delEntrenador(corto, largo).archivo!, 70)
    expect(delEntrenador(corto, nuevo).archivo?.plan.ejercicios[0]!.cargaActual).toBe(70)
  })

  it('con tres archivos el orden no decide si hay conflicto', () => {
    const base = plan()
    const a = cambiarPlan(base, { nombre: 'A' })
    const b = cambiarPlan(base, { nombre: 'B' })
    const c = cambiarPlan(a, { nombre: 'C' })
    expect(delEntrenador(delEntrenador(a, c).archivo!, b).archivo).toBeNull()
    expect(delEntrenador(a, b).archivo).toBeNull()
  })

  it('los mismos discos en otro orden son el mismo plan', () => {
    const a = plan()
    const otro = structuredClone(a)
    otro.plan.ejercicios[0]!.discos.reverse()
    expect(delEntrenador(a, otro).conflicto).toBeNull()
  })

  it('aparta las sesiones con fecha futura y lo dice', () => {
    const r = delAlumno(plan(), con(plan(), '9999-12-31', [8, 8, 8]))
    expect(r.archivo!.sesiones).toEqual([])
    expect(r.avisos.join(' ')).toContain('9999-12-31')
  })

  it('pide saber de quién viene', () => {
    expect(() => juntar(plan(), plan(), undefined as never, hoy)).toThrow('Quién envía')
  })

  it('una corrección del alumno reemplaza a la anterior', () => {
    const primero = con(plan(), '2026-03-09', [8, 8, 8])
    const corregido = con(primero, '2026-03-09', [8, 8, 5])
    const junto = delAlumno(corregido, primero).archivo!
    expect(proponerEnPlan(junto, 'sentadilla', hoy).accion).toBe('REPETIR')
  })

  it('dos versiones iguales en número y distintas en datos no se mezclan en silencio', () => {
    const a = con(plan(), '2026-03-09', [8, 8, 8])
    const b = con(plan(), '2026-03-09', [8, 8, 7])
    expect(() => delAlumno(a, b)).toThrow('dos versiones')
  })

  it('rechaza lo que no es válido diciendo qué es', () => {
    const malo = (cambio: (a: any) => void) => {
      const a = JSON.parse(escribirArchivo(con(plan(), '2026-03-09', [8, 8, 8])))
      cambio(a)
      return () => leerArchivo(JSON.stringify(a))
    }
    expect(() => leerArchivo('{')).toThrow('dañado')
    expect(() => leerArchivo('null')).toThrow('no es un archivo')
    expect(malo((a) => (a.version = 2))).toThrow('versión 1')
    expect(malo((a) => (a.extra = 1))).toThrow('«extra»')
    expect(malo((a) => delete a.plan.umbrales)).toThrow('Plan, días de pausa')
    expect(malo((a) => (a.sesiones[0].dolor = 'no'))).toThrow('Sesión 1, dolor')
    expect(malo((a) => a.plan.ejercicios.push(a.plan.ejercicios[0]))).toThrow('repetido')
    expect(malo((a) => (a.plan.ejercicios[0].discos[0].color = 'rojo'))).toThrow('disco 1: trae un dato que la aplicación no conoce («color»)')
  })

  it('no junta planes distintos', () => {
    expect(() => delAlumno(plan(), nuevoArchivo('plan-2', 'Otro'))).toThrow('planes distintos')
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
        const todos = (orden: Archivo[]) => escribirArchivo(orden.reduce((x, y) => delAlumno(x, y).archivo!, plan()))
        const esperado = todos([a, b, c])
        expect(todos([c, a, b])).toBe(esperado)
        expect(todos([b, c, a])).toBe(esperado)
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
