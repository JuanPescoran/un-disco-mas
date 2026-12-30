import { fallar } from './errores'
import type { Ejercicio, Sesion } from './tipos'
import * as validar from './validacion'

/** Texto que identifica el contenido de una sesión, para compararlas. */
export function canonica(s: Sesion): string {
  const { carga, series, repeticionesMinimas, repeticionesMaximas } = s.pedido
  return JSON.stringify([s.fecha, s.ejercicioId, s.version, s.carga, s.repeticiones, s.dolor,
    carga, series, repeticionesMinimas, repeticionesMaximas])
}

/** Une dos listas de sesiones sin duplicar. El orden de las listas no cambia el resultado. */
export function juntarSesiones(a: readonly Sesion[], b: readonly Sesion[]): Sesion[] {
  const porClave = new Map<string, Sesion>()
  for (const s of [...a, ...b]) {
    const clave = JSON.stringify([s.fecha, s.ejercicioId, s.version])
    const previa = porClave.get(clave)
    if (previa && canonica(previa) !== canonica(s)) {
      fallar('sesiones', `hay dos versiones ${s.version} distintas de «${s.ejercicioId}» del ${s.fecha}; `
        + 'deja una sola o sube el número de versión de la correcta')
    }
    porClave.set(clave, s)
  }
  return [...porClave].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, s]) => s)
}

/** La última versión de cada sesión (una por ejercicio y día), de la más antigua a la más nueva. */
export function sesionesVigentes(sesiones: readonly Sesion[]): Sesion[] {
  const porDia = new Map<string, Sesion>()
  for (const s of juntarSesiones(sesiones, [])) {
    const clave = JSON.stringify([s.fecha, s.ejercicioId])
    const previa = porDia.get(clave)
    if (!previa || previa.version < s.version) porDia.set(clave, s)
  }
  return [...porDia.values()]
}

export interface Registro {
  fecha: string
  carga: number
  repeticiones: number[]
  dolor: boolean
}

/** Crea la sesión con lo que se pedía ese día. Registrar otra vez el mismo día la corrige con una versión nueva. */
export function registrarSesion(sesiones: readonly Sesion[], ejercicio: Ejercicio, registro: Registro): Sesion[] {
  const e = validar.ejercicio(ejercicio)
  validar.objeto(registro, 'registro', ['fecha', 'carga', 'repeticiones', 'dolor'])
  const anterior = sesionesVigentes(sesiones).find((s) => s.ejercicioId === e.id && s.fecha === registro.fecha)
  const nueva = validar.sesion({
    ejercicioId: e.id,
    fecha: registro.fecha,
    version: anterior ? validar.siguiente(anterior.version) : 1,
    carga: registro.carga,
    repeticiones: Array.isArray(registro.repeticiones) ? [...registro.repeticiones] : registro.repeticiones,
    dolor: registro.dolor,
    pedido: anterior?.pedido ?? {
      carga: e.cargaActual,
      series: e.series,
      repeticionesMinimas: e.repeticionesMinimas,
      repeticionesMaximas: e.repeticionesMaximas,
    },
  })
  const demas = sesiones.filter((s) => !(s.ejercicioId === e.id && s.fecha === nueva.fecha && s.version === nueva.version))
  return juntarSesiones(demas, [nueva])
}
