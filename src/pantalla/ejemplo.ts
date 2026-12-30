import type { Archivo } from '../nucleo'

const DIA = 86_400_000
const DIAS_DESDE_LA_ULTIMA = 4

/** Fecha AAAA-MM-DD del calendario local de un instante. */
export function fechaLocal(instante: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${instante.getFullYear()}-${dos(instante.getMonth() + 1)}-${dos(instante.getDate())}`
}

/** Corre todas las fechas del ejemplo para que su última sesión quede cuatro días antes de `hoy`. */
export function desplazarEjemplo(archivo: Archivo, hoy: string): Archivo {
  const ultima = archivo.sesiones.map((s) => s.fecha).sort().at(-1)
  if (!ultima) return archivo
  const salto = Date.parse(hoy) - DIAS_DESDE_LA_ULTIMA * DIA - Date.parse(ultima)
  const correr = (fecha: string) => new Date(Date.parse(fecha) + salto).toISOString().slice(0, 10)
  return {
    ...archivo,
    sesiones: archivo.sesiones.map((s) => ({ ...s, fecha: correr(s.fecha) })),
    decisiones: archivo.decisiones.map((d) => ({
      ...d,
      fecha: correr(d.fecha),
      sesionBase: d.sesionBase && { ...d.sesionBase, fecha: correr(d.sesionBase.fecha) },
    })),
  }
}
