import { juntar, type Archivo, type Origen, type Plan } from '../nucleo'

export type Vista = 'entrenador' | 'alumno'

export type Recibido =
  | { tipo: 'listo'; archivo: Archivo; avisos: string[] }
  | { tipo: 'conflicto'; propio: Plan; recibido: Plan; avisos: string[] }
  | { tipo: 'reemplazo' }

/** Quién envió el archivo, según quién lo recibe o si viene de otro equipo del mismo entrenador. */
export function quienEnvia(vista: Vista, deMiOtroEquipo: boolean): Origen {
  return vista === 'alumno' || deMiOtroEquipo ? 'entrenador' : 'alumno'
}

interface Opciones {
  de: Origen
  hoy: string
  intacto: boolean
  elegir?: 'propio' | 'recibido'
}

/** Cierto si en este equipo hay algo que se perdería al reemplazarlo: no es el ejemplo intacto ni un plan vacío. */
export function hayAlgoPropio(actual: Archivo, intacto: boolean): boolean {
  return !intacto && (actual.plan.ejercicios.length > 0 || actual.sesiones.length > 0)
}

/**
 * Decide qué hacer con un archivo importado. `reemplazo` pide confirmar que se cambia un plan propio por otro.
 * El ejemplo que nadie tocó y un plan sin nada se reemplazan sin preguntar.
 */
export function recibir(actual: Archivo, llega: Archivo, { de, hoy, intacto, elegir }: Opciones): Recibido {
  if (!hayAlgoPropio(actual, intacto)) return { tipo: 'listo', archivo: llega, avisos: [] }
  if (llega.plan.id !== actual.plan.id) return { tipo: 'reemplazo' }
  const union = juntar(actual, llega, de, hoy, elegir)
  return union.conflicto
    ? { tipo: 'conflicto', ...union.conflicto, avisos: union.avisos }
    : { tipo: 'listo', archivo: union.archivo, avisos: union.avisos }
}
