import ejemplo from '../datos/ejemplo.json'
import { escribirArchivo, leerArchivo, revisarArchivo, type Archivo } from '../nucleo'
import { desplazarEjemplo } from './ejemplo'

const CLAVE = 'un-disco-mas:archivo'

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
