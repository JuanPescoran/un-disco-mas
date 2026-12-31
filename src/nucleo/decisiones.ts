import { cambiarPlan } from './archivo'
import { armar } from './discos'
import { fallar } from './errores'
import { proponer } from './propuesta'
import { sesionesVigentes } from './sesiones'
import type { Archivo, Decision, Ejercicio, Propuesta } from './tipos'
import * as validar from './validacion'

function buscar(archivo: Archivo, ejercicioId: string): Ejercicio {
  return archivo.plan.ejercicios.find((e) => e.id === ejercicioId)
    ?? fallar('ejercicioId', 'ya no está en el plan')
}

function base(archivo: Archivo, ejercicioId: string, hoy?: string): Decision['sesionBase'] {
  const ultima = sesionesVigentes(archivo.sesiones)
    .filter((s) => s.ejercicioId === ejercicioId && (hoy === undefined || s.fecha <= hoy))
    .at(-1)
  return ultima ? { fecha: ultima.fecha, version: ultima.version } : null
}

/** La propuesta de un ejercicio del archivo, con los umbrales de su plan. */
export function proponerEnPlan(archivo: Archivo, ejercicioId: string, hoy: string): Propuesta {
  return proponer(buscar(archivo, ejercicioId), archivo.sesiones, hoy, archivo.plan.umbrales)
}

const PAUSAS = ['ausencia-corta', 'ausencia-larga']

/**
 * La decisión del entrenador que todavía vale para este ejercicio, o null si hay una propuesta por revisar.
 * Con `hoy` no se miran las sesiones con fecha posterior, y una pausa que empezó después de decidir se vuelve a revisar.
 */
export function decisionVigente(archivo: Archivo, ejercicioId: string, hoy?: string): Decision | null {
  const { cargaActual } = buscar(archivo, ejercicioId)
  const ultima = archivo.decisiones.filter((d) => d.ejercicioId === ejercicioId).at(-1)
  const actual = base(archivo, ejercicioId, hoy)
  const igual = ultima && ultima.carga === cargaActual
    && ultima.sesionBase?.fecha === actual?.fecha && ultima.sesionBase?.version === actual?.version
  if (!igual) return null
  if (hoy === undefined) return ultima
  const { regla } = proponerEnPlan(archivo, ejercicioId, hoy)
  return PAUSAS.includes(regla.id) && regla.id !== ultima.regla ? null : ultima
}

function anotar(archivo: Archivo, vista: Propuesta, hoy: string, carga: number, motivo: string | null): Archivo {
  if (!vista) fallar('propuesta', 'falta; pide la propuesta del ejercicio y decide sobre ella')
  const actual = proponerEnPlan(archivo, vista.ejercicioId, hoy)
  if (actual.accion !== vista.accion || actual.carga !== vista.carga) {
    fallar('propuesta', 'cambió desde que se mostró; vuelve a revisarla')
  }
  const ejercicio = buscar(archivo, vista.ejercicioId)
  armar(carga, ejercicio.barra, ejercicio.discos)
  const decision: Decision = {
    numero: validar.siguiente(archivo.decisiones.reduce((n, d) => Math.max(n, d.numero), 0)),
    ejercicioId: ejercicio.id,
    fecha: validar.fecha(hoy, 'hoy'),
    tipo: motivo === null ? 'APROBADA' : 'CORREGIDA',
    carga,
    motivoCorreccion: motivo,
    accionPropuesta: actual.accion,
    cargaPropuesta: actual.carga,
    motivoPropuesta: actual.motivo,
    regla: actual.regla.id,
    sesionBase: base(archivo, ejercicio.id, hoy),
  }
  const cambiado = cambiarPlan(archivo, {
    ejercicios: archivo.plan.ejercicios.map((e) => (e.id === ejercicio.id ? { ...e, cargaActual: carga } : e)),
  })
  return { ...cambiado, decisiones: [...cambiado.decisiones, decision] }
}

/** El entrenador aprueba la propuesta que vio. Devuelve un archivo nuevo; no modifica el anterior. */
export function aprobar(archivo: Archivo, propuesta: Propuesta, hoy: string): Archivo {
  if (propuesta?.carga == null) {
    fallar('propuesta', 'no trae carga; decide tú con «Corregir», indicando carga y motivo')
  }
  if (decisionVigente(archivo, propuesta.ejercicioId, hoy)) {
    fallar('propuesta', 'ya está decidida; para cambiarla usa «Corregir» y di el motivo')
  }
  return anotar(archivo, propuesta, hoy, propuesta.carga, null)
}

/** El entrenador pone otra carga y dice por qué. Se agrega al historial, sin borrar lo anterior. */
export function corregir(archivo: Archivo, propuesta: Propuesta, hoy: string, carga: number, motivo: string): Archivo {
  return anotar(archivo, propuesta, hoy, carga, validar.texto(motivo, 'motivo', 500))
}
