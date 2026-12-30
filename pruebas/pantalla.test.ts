import { describe, expect, it } from 'vitest'
import ejemplo from '../src/datos/ejemplo.json'
import { proponerEnPlan, revisarArchivo } from '../src/nucleo'
import { desplazarEjemplo, fechaLocal } from '../src/pantalla/ejemplo'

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
