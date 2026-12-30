import { fallar } from './errores'
import * as validar from './validacion'

export interface Estimacion1RM {
  esEstimacion: true
  epley: number
  brzycki: number | null
  avisos: string[]
}

/** Estima la repetición máxima con Epley y Brzycki. Sirve para cualquier unidad de peso y no decide la carga. */
export function estimar1RM(carga: number, repeticiones: number): Estimacion1RM {
  if (typeof carga !== 'number' || !Number.isFinite(carga) || carga <= 0 || carga > 5000) {
    fallar('carga', 'debe ser un número mayor que 0 y de 5,000 como máximo')
  }
  validar.entero(repeticiones, 'repeticiones', 1, 100)
  if (repeticiones === 1) return { esEstimacion: true, epley: carga, brzycki: carga, avisos: [] }
  const avisos: string[] = []
  if (repeticiones > 10) avisos.push('Con más de 10 repeticiones la estimación falla más.')
  if (repeticiones >= 37) avisos.push('Brzycki no se calcula desde 37 repeticiones.')
  return {
    esEstimacion: true,
    epley: carga * (1 + repeticiones / 30),
    brzycki: repeticiones < 37 ? (carga * 36) / (37 - repeticiones) : null,
    avisos,
  }
}
