import { describe, expect, it } from 'vitest'
import ejemplo from '../src/datos/ejemplo.json'
import { proponerEnPlan, revisarArchivo } from '../src/nucleo'
import { desplazarEjemplo, fechaLocal } from '../src/pantalla/ejemplo'
import { aspecto, faltan, soloPorLaPunta } from '../src/pantalla/discos'

const base = revisarArchivo(ejemplo)

describe('ejemplo siempre reciente', () => {
  it.each(['2026-03-01', '2027-07-15', '2030-01-02'])('en %s deja la última sesión hace 4 días y propone lo mismo', (hoy) => {
    const corrido = revisarArchivo(desplazarEjemplo(base, hoy))
    const ultima = corrido.sesiones.map((s) => s.fecha).sort().at(-1)!
    expect((Date.parse(hoy) - Date.parse(ultima)) / 86_400_000).toBe(4)
    for (const e of base.plan.ejercicios) {
      expect(proponerEnPlan(corrido, e.id, hoy).accion).toBe(proponerEnPlan(base, e.id, '2026-12-28').accion)
    }
    expect(corrido.decisiones[0]!.sesionBase!.fecha).toBe(corrido.decisiones[0]!.fecha)
  })

  it('usa el calendario local', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('discos en pantalla', () => {
  it('usa los colores reglamentarios', () => {
    expect([25, 20, 15, 10].map((p) => aspecto(p).color)).toEqual(['#c8201c', '#1450b8', '#f2bd00', '#137a3f'])
    expect(aspecto(7.5).color).toBe('#6b7078')
  })

  it('dice qué discos entran y cuáles salen, contando repetidos', () => {
    expect(faltan([20], [20, 1.25])).toEqual([1.25])
    expect(faltan([10, 10], [10])).toEqual([])
    expect(faltan([10], [10, 10])).toEqual([10])
  })
})

describe('discos en la punta', () => {
  it('distingue agregar al final de cambiar uno de adentro, que no se puede atravesar', () => {
    expect(soloPorLaPunta([20], [20, 1.25])).toBe(true)
    expect(soloPorLaPunta([20, 10], [20])).toBe(true)
    expect(soloPorLaPunta([20, 10], [15, 10])).toBe(false)
  })
})
