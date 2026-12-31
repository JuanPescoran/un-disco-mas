import ejemplo from '../datos/ejemplo.json'
import { escribirArchivo, leerArchivo, revisarArchivo, type Archivo } from '../nucleo'
import { desplazarEjemplo } from './ejemplo'
import type { Vista } from './importar'

const CLAVE = 'un-disco-mas:archivo'
const CLAVE_VISTA = 'un-disco-mas:vista'

export function archivoDeEjemplo(hoy: string): Archivo {
  return revisarArchivo(desplazarEjemplo(revisarArchivo(ejemplo), hoy))
}

export function cargar(hoy: string): { archivo: Archivo; danado: null } | { archivo: null; danado: { texto: string; motivo: string } } {
  let texto: string | null = null
  try {
    texto = localStorage.getItem(CLAVE)
    return { archivo: texto === null ? archivoDeEjemplo(hoy) : leerArchivo(texto), danado: null }
  } catch (error) {
    if (texto === null) return { archivo: archivoDeEjemplo(hoy), danado: null }
    return { archivo: null, danado: { texto, motivo: (error as Error).message } }
  }
}

export function guardar(archivo: Archivo): void {
  localStorage.setItem(CLAVE, escribirArchivo(archivo))
}

/** Cierto mientras nadie haya cambiado el ejemplo en este equipo. */
export function intacto(): boolean {
  return localStorage.getItem(CLAVE) === null
}

/** Avisa cuando otra pestaña de este equipo guarda algo. Devuelve cómo dejar de escuchar. */
export function alGuardarEnOtraPestana(hacer: () => void): () => void {
  const oir = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) hacer()
  }
  window.addEventListener('storage', oir)
  return () => window.removeEventListener('storage', oir)
}

/** La última vista que se usó en este equipo; la primera vez, la del entrenador. */
export function vistaGuardada(): Vista {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'alumno' ? 'alumno' : 'entrenador'
  } catch {
    return 'entrenador'
  }
}

export function recordarVista(vista: Vista): void {
  try {
    localStorage.setItem(CLAVE_VISTA, vista)
  } catch (e) {
    console.warn(e)
  }
}

export function olvidar(): void {
  localStorage.removeItem(CLAVE)
}

export function descargar(nombre: string, texto: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
