import { describe, expect, it } from 'vitest'
import ejemplo from '../src/datos/ejemplo.json'
import { aprobar, cambiarPlan, decisionVigente, nuevoArchivo, num, proponerEnPlan, registrarSesion, revisarArchivo, type Archivo } from '../src/nucleo'
import { hayAlgoPropio, quienEnvia, recibir } from '../src/pantalla/importar'
import { aNumero, enPalabras, lineasDelPlan, nombreDeArchivo } from '../src/pantalla/texto'

const hoy = '2026-12-28'
const base = { ...revisarArchivo(ejemplo), ejemplo: false }
const conCarga = (a: Archivo, carga: number) =>
  cambiarPlan(a, { ejercicios: a.plan.ejercicios.map((e) => (e.id === 'sentadilla' ? { ...e, cargaActual: carga } : e)) })
const anotar = (a: Archivo): Archivo => ({
  ...a,
  sesiones: registrarSesion(a.sesiones, a.plan.ejercicios[0]!, { fecha: hoy, carga: 60, repeticiones: [8, 8, 8], dolor: false }),
})
const abrir = (actual: Archivo, llega: Archivo, de: 'alumno' | 'entrenador', elegir?: 'propio' | 'recibido') =>
  recibir(actual, llega, { de, hoy, intacto: false, ...(elegir && { elegir }) })

describe('importar en pantalla', () => {
  it('sabe quién envía según la vista, y deja al entrenador traer lo de su otro equipo', () => {
    expect(quienEnvia('entrenador', false)).toBe('alumno')
    expect(quienEnvia('entrenador', true)).toBe('entrenador')
    expect(quienEnvia('alumno', false)).toBe('entrenador')
  })

  it('del alumno entran sesiones, y lo que no entró se dice', () => {
    const r = abrir(base, anotar(conCarga(base, 100)), 'alumno')
    expect(r.tipo).toBe('listo')
    if (r.tipo !== 'listo') return
    expect(r.archivo.plan.ejercicios[0]!.cargaActual).toBe(60)
    expect(r.archivo.sesiones.length).toBe(base.sesiones.length + 1)
    expect(r.avisos.join(' ')).toContain('se ignoró')
  })

  it('dos planes cruzados se muestran y quedan como se elija', () => {
    const [mio, otro] = [conCarga(base, 62.5), conCarga(base, 65)]
    const r = abrir(mio, otro, 'entrenador')
    expect(r.tipo).toBe('conflicto')
    if (r.tipo !== 'conflicto') return
    expect(lineasDelPlan(r.propio).join()).toContain('Sentadilla: 62.5 kg')
    expect(lineasDelPlan(r.recibido).join()).toContain('Sentadilla: 65 kg')
    const elegido = abrir(mio, otro, 'entrenador', 'recibido')
    expect(elegido.tipo === 'listo' && elegido.archivo.plan.ejercicios[0]!.cargaActual).toBe(65)
  })

  it('pide confirmar antes de cambiar un plan propio por otro, pero no el ejemplo sin tocar', () => {
    const ajeno = { ...base, plan: { ...base.plan, id: 'otro' } }
    expect(abrir(base, ajeno, 'entrenador').tipo).toBe('reemplazo')
    expect(recibir(base, ajeno, { de: 'entrenador', hoy, intacto: true }).tipo).toBe('listo')
  })

  it('un ejemplo ya usado también pide confirmar; uno intacto o un plan vacío, no', () => {
    const usado = { ...anotar(base), ejemplo: true }
    expect(abrir(usado, { ...base, plan: { ...base.plan, id: 'otro' } }, 'entrenador').tipo).toBe('reemplazo')
    expect([hayAlgoPropio(usado, false), hayAlgoPropio(usado, true), hayAlgoPropio(nuevoArchivo('p', 'Mi plan'), false)])
      .toEqual([true, false, false])
  })

  it('tras aprobar sigue valiendo la decisión aunque la propuesta recalculada diga otra cosa', () => {
    const despues = aprobar(base, proponerEnPlan(base, 'sentadilla', hoy), hoy)
    expect(decisionVigente(despues, 'sentadilla', hoy)?.motivoPropuesta).toContain('sube a')
  })
})

describe('texto de la pantalla', () => {
  it('dice las fechas como se hablan', () => {
    expect(enPalabras('Se anotó dolor el 2026-12-26.')).toBe('Se anotó dolor el 26 dic.')
  })

  it('el archivo lleva el nombre del plan, para no mandar el de un alumno a otro', () => {
    expect(nombreDeArchivo('José Ñahui / lunes', hoy)).toBe('un-disco-mas-jose-nahui-lunes-2026-12-28.json')
    expect(nombreDeArchivo('💪', hoy)).toBe('un-disco-mas-2026-12-28.json')
  })

  it('lee punto decimal y coma de miles', () => {
    expect(['62.5', '1,024.70', '1,250', '62,5', ''].map(aNumero)).toEqual([62.5, 1024.7, 1250, 62.5, Number.NaN])
  })
})

describe('números como en el Perú', () => {
  it('punto decimal y coma de miles', () => {
    expect([num(62.5), num(1024.7), num(20000), num(0.005), num(-1234.5)]).toEqual(['62.5', '1,024.7', '20,000', '0.005', '-1,234.5'])
  })
})
