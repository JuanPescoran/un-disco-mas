import { describe, expect, it } from 'vitest'
import ejemplo from '../src/datos/ejemplo.json'
import { ErrorDeEntrada, leerArchivo } from '../src/nucleo'

const CAMPOS = /[a-z][A-Z]|\.\w+\b(?<!\.json)(?<=[a-z\]]\.\w+)|\[\d+\]/

function mensajeDe(cambio: (a: any) => void): ErrorDeEntrada {
  const copia = structuredClone(ejemplo) as any
  cambio(copia)
  try {
    leerArchivo(JSON.stringify(copia))
  } catch (e) {
    return e as ErrorDeEntrada
  }
  throw new Error('no falló')
}

describe('los mensajes no nombran campos internos', () => {
  it.each([
    ['la carga del plan', (a: any) => { a.plan.ejercicios[0].cargaActual = 61 }],
    ['las repeticiones', (a: any) => { a.plan.ejercicios[1].repeticionesMaximas = 2 }],
    ['una sesión', (a: any) => { a.sesiones[2].repeticiones[1] = -1 }],
    ['lo pedido', (a: any) => { a.sesiones[0].pedido.repeticionesMinimas = 0 }],
    ['una decisión', (a: any) => { a.decisiones[0].motivoCorreccion = 'x' }],
    ['los días de pausa', (a: any) => { a.plan.umbrales.diasParaRepetir = 40 }],
  ])('en %s', (_, cambio) => {
    const error = mensajeDe(cambio)
    expect(error.message).not.toMatch(CAMPOS)
    expect(error.dato).toBeTruthy()
  })

  it('dice dónde está el problema en palabras', () => {
    expect(mensajeDe((a) => { a.sesiones[2].repeticiones[1] = -1 }).message)
      .toBe('Sesión 3, serie 2: debe ser un número entero de 0 a 100')
  })
})
