import type { Disco } from './discos'

export interface Ejercicio {
  id: string
  nombre: string
  series: number
  repeticionesMinimas: number
  repeticionesMaximas: number
  cargaActual: number
  barra: number
  discos: Disco[]
}

export interface Pedido {
  carga: number
  series: number
  repeticionesMinimas: number
  repeticionesMaximas: number
}

export interface Sesion {
  ejercicioId: string
  fecha: string
  version: number
  carga: number
  repeticiones: number[]
  dolor: boolean
  pedido: Pedido
}

export interface Umbrales {
  diasParaRepetir: number
  diasMaximos: number
}

export type Accion = 'SUBIR' | 'REPETIR' | 'SUMAR_REPETICIONES' | 'BAJAR' | 'DECIDE_EL_ENTRENADOR'

export interface Regla {
  id: string
  texto: string
  origen: string
}

export interface Datos {
  hoy: string
  ultimaSesion: Sesion | null
  diasSinSesion: number | null
  fallosSeguidos: number
  cambioPorcentual: number | null
}

export interface Propuesta {
  ejercicioId: string
  accion: Accion
  carga: number | null
  discosPorLado: number[] | null
  discoQueFalta: number | null
  motivo: string
  regla: Regla
  datos: Datos
  aviso: string | null
}

export interface Plan {
  id: string
  nombre: string
  revision: number
  anteriores: string[]
  umbrales: Umbrales
  ejercicios: Ejercicio[]
}

export interface Decision {
  numero: number
  ejercicioId: string
  fecha: string
  tipo: 'APROBADA' | 'CORREGIDA'
  carga: number
  motivoCorreccion: string | null
  accionPropuesta: Accion
  cargaPropuesta: number | null
  motivoPropuesta: string
  regla: string
  sesionBase: { fecha: string; version: number } | null
}

export interface Archivo {
  formato: 'un-disco-mas'
  version: 1
  ejemplo: boolean
  plan: Plan
  sesiones: Sesion[]
  decisiones: Decision[]
}
