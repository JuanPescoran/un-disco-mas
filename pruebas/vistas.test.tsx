import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import ejemplo from '../src/datos/ejemplo.json'
import { AVISO_DOLOR, DISCOS_COMUNES, decisionVigente, proponerEnPlan, aprobar, registrarSesion, revisarArchivo, type Archivo } from '../src/nucleo'
import { Alumno } from '../src/pantalla/Alumno'
import { Cruce } from '../src/pantalla/Cruce'
import { Porque } from '../src/pantalla/Detalle'
import { Entrenador } from '../src/pantalla/Entrenador'
import { DatosDelPlan, Plan } from '../src/pantalla/Plan'

const hoy = '2026-12-28'
const base = revisarArchivo(ejemplo)
const sentadilla = base.plan.ejercicios[0]!
const nada = () => {}

function fichaDelEntrenador(a: Archivo): string {
  return renderToStaticMarkup(
    <Entrenador archivo={a} ejercicio={a.plan.ejercicios[0]!} propuesta={proponerEnPlan(a, 'sentadilla', hoy)}
      decision={decisionVigente(a, 'sentadilla', hoy)} hoy={hoy} cambiar={nada} />,
  )
}

const conFutura = (a: Archivo): Archivo => ({
  ...a,
  sesiones: registrarSesion(a.sesiones, sentadilla, { fecha: '2027-03-01', carga: 60, repeticiones: [8], dolor: false }),
})

describe('lo que la persona ve', () => {
  it('tras aprobar muestra la decisión y su motivo, no la propuesta recalculada', () => {
    const despues = aprobar(base, proponerEnPlan(base, 'sentadilla', hoy), hoy)
    const html = fichaDelEntrenador(despues)
    expect(html).toContain('Aprobada')
    expect(html).toContain('sube a 62.5 kg')
    expect(html).not.toContain('El plan cambió')
    const datos = renderToStaticMarkup(<Porque propuesta={proponerEnPlan(despues, 'sentadilla', hoy)} decidida />)
    expect(datos).toContain('Última sesión')
    expect(datos).not.toContain('Regla')
  })

  it('avisa de sesiones con fecha futura, con la propuesta por revisar o ya decidida', () => {
    expect(fichaDelEntrenador(conFutura(base))).toContain('fecha posterior a hoy (1 mar.)')
    const decidido = aprobar(base, proponerEnPlan(base, 'sentadilla', hoy), hoy)
    expect(fichaDelEntrenador(conFutura(decidido))).toContain('fecha posterior a hoy (1 mar.)')
  })

  it('el alumno también ve el aviso', () => {
    const html = renderToStaticMarkup(
      <Alumno archivo={base} ejercicio={sentadilla} aviso={AVISO_DOLOR} hoy={hoy} cambiar={nada} />,
    )
    expect(html).toContain(AVISO_DOLOR)
  })

  it('el plan deja anotar todo disco que la propuesta puede pedir, y su nombre y sus días', () => {
    const html = renderToStaticMarkup(<><Plan archivo={base} ejercicio={sentadilla} cambiar={nada} /><DatosDelPlan archivo={base} cambiar={nada} /></>)
    for (const peso of DISCOS_COMUNES) expect(html).toContain(`name="disco-${peso}"`)
    expect(html).toMatch(/name="plan"[^>]*value="[^"]+"/)
    expect(html).toMatch(/name="maximos"[^>]*value="14"/)
  })

  it('en un cruce solo lista lo que no coincide', () => {
    const otro = { ...base.plan, ejercicios: base.plan.ejercicios.map((e, i) => (i ? e : { ...e, cargaActual: 65 })) }
    const html = renderToStaticMarkup(<Cruce propio={base.plan} recibido={otro} elegir={nada} cancelar={nada} />)
    expect(html).toContain('65 kg')
    expect(html).not.toContain('Press de banca')
  })
})
