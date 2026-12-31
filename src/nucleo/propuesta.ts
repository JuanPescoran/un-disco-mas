import { armar, cargasPosibles } from './discos'
import { num } from './errores'
import { sesionesVigentes } from './sesiones'
import type { Accion, Ejercicio, Propuesta, Regla, Sesion, Umbrales } from './tipos'
import * as validar from './validacion'

export const UMBRALES: Umbrales = { diasParaRepetir: 8, diasMaximos: 14 }

export const AVISO_DOLOR = 'Para el ejercicio y consulta a un profesional de salud.'

const DISENO = 'decisión de diseño'

const REGLAS = {
  dolor: { id: 'dolor', texto: 'Con dolor no se propone carga.', origen: DISENO },
  ausenciaLarga: { id: 'ausencia-larga', texto: 'Si pasaron demasiados días, decide el entrenador.', origen: DISENO },
  ausenciaCorta: { id: 'ausencia-corta', texto: 'Tras una pausa corta se repite, sin castigo, desde lo último que se hizo si fue menos que el plan.', origen: DISENO },
  sinSesiones: { id: 'sin-sesiones', texto: 'Sin sesiones con el plan actual, se hace la carga del plan.', origen: DISENO },
  otraCarga: { id: 'otra-carga', texto: 'Si se hizo una carga distinta de la pedida, decide el entrenador.', origen: DISENO },
  subir: {
    id: 'subir',
    texto: 'Todas las series al máximo del rango: se sube entre 2 % y 10 %.',
    origen: 'porcentaje de ACSM 2009; la condición para subir es una decisión de diseño',
  },
  saltoGrande: { id: 'salto-grande', texto: 'Sin un salto de 2 % a 10 %, se suman repeticiones.', origen: DISENO },
  entre: { id: 'dentro-del-rango', texto: 'Dentro del rango: misma carga y una repetición más.', origen: DISENO },
  fallo: { id: 'bajo-el-minimo', texto: 'Alguna serie no llegó al mínimo: se repite.', origen: DISENO },
  tercerFallo: { id: 'tercer-fallo', texto: 'Tres fallos seguidos con la misma carga: se baja 10 %.', origen: DISENO },
  sinMenor: { id: 'sin-carga-menor', texto: 'No se puede bajar con esa barra y esos discos.', origen: DISENO },
} satisfies Record<string, Regla>

/** Los pesos que se consiguen en cualquier tienda; de aquí sale el disco que se sugiere comprar. */
export const DISCOS_COMUNES = [0.25, 0.5, 1, 1.25, 2.5, 5, 10, 15, 20, 25]

function hechas(s: Sesion): number[] {
  return s.repeticiones.slice(0, s.pedido.series)
}

function fallo(s: Sesion): boolean {
  return s.repeticiones.length < s.pedido.series || hechas(s).some((r) => r < s.pedido.repeticionesMinimas)
}

function alMaximo(s: Sesion): boolean {
  return hechas(s).every((r) => r >= s.pedido.repeticionesMaximas)
}

function mismoPedido(s: Sesion, e: Ejercicio): boolean {
  return s.pedido.carga === e.cargaActual && s.pedido.series === e.series
    && s.pedido.repeticionesMinimas === e.repeticionesMinimas && s.pedido.repeticionesMaximas === e.repeticionesMaximas
}

function detalle(s: Sesion): string {
  const reps = hechas(s).join('-')
  return s.repeticiones.length < s.pedido.series
    ? `hizo ${s.repeticiones.length} de ${s.pedido.series} series (${reps})`
    : `hizo ${reps}`
}

function discoNecesario(carga: number): number | null {
  return DISCOS_COMUNES.find((d) => d >= carga * 0.01 && d <= carga * 0.05) ?? null
}

/**
 * Propone la próxima carga de un ejercicio. No cambia nada: la carga vale cuando el entrenador decide.
 * `hoy` es la fecha AAAA-MM-DD en que se pregunta; `historial` puede traer sesiones de otros ejercicios.
 */
export function proponer(
  ejercicio: Ejercicio,
  historial: readonly Sesion[],
  hoy: string,
  umbrales: Umbrales = UMBRALES,
): Propuesta {
  const e = validar.ejercicio(ejercicio)
  validar.fecha(hoy, 'hoy')
  const u = validar.umbrales(umbrales)
  const todas = sesionesVigentes(
    validar.lista(historial, 'historial', 20000).map((s, i) => validar.sesion(s, `historial[${i}]`)),
  ).filter((s) => s.ejercicioId === e.id)
  const propias = todas.filter((s) => s.fecha <= hoy)
  const futuras = todas.slice(propias.length)
  const avisoFuturas = futuras.length
    ? `No se usaron sesiones con fecha posterior a hoy (${futuras.map((s) => s.fecha).join(', ')}); revisa la fecha del equipo.`
    : null
  const ultima = propias.at(-1) ?? null
  const dias = ultima ? validar.diasEntre(ultima.fecha, hoy) : null
  let fallos = 0
  for (let i = propias.length - 1; i >= 0; i--) {
    const s = propias[i] as Sesion
    if (s.dolor) continue
    if (!fallo(s) || s.carga !== e.cargaActual || !mismoPedido(s, e)) break
    fallos++
  }

  const proponerCarga = (
    accion: Accion,
    carga: number | null,
    regla: Regla,
    motivo: string,
    extra: { discoQueFalta?: number | null; aviso?: string } = {},
  ): Propuesta => ({
    ejercicioId: e.id,
    accion,
    carga,
    discosPorLado: carga === null ? null : armar(carga, e.barra, e.discos),
    discoQueFalta: extra.discoQueFalta ?? null,
    motivo,
    regla,
    datos: {
      hoy,
      ultimaSesion: ultima,
      diasSinSesion: dias,
      fallosSeguidos: fallos,
      cambioPorcentual: carga === null ? null : ((carga - e.cargaActual) / e.cargaActual) * 100,
    },
    aviso: [extra.aviso, avisoFuturas].filter(Boolean).join(' ') || null,
  })
  const decide = (regla: Regla, motivo: string, aviso?: string) =>
    proponerCarga('DECIDE_EL_ENTRENADOR', null, regla, motivo, aviso ? { aviso } : {})
  const actual = `${num(e.cargaActual)} kg`

  const dolorFuturo = futuras.find((s) => s.dolor)
  if (dolorFuturo) {
    return decide(REGLAS.dolor, `Se anotó dolor con fecha ${dolorFuturo.fecha}.`, AVISO_DOLOR)
  }
  if (!ultima || dias === null) {
    return proponerCarga('REPETIR', e.cargaActual, REGLAS.sinSesiones, `Aún no hay sesiones: se empieza con ${actual}.`)
  }
  if (ultima.dolor) {
    return decide(REGLAS.dolor, `Se anotó dolor el ${ultima.fecha}.`, AVISO_DOLOR)
  }
  if (dias > u.diasMaximos) {
    return decide(REGLAS.ausenciaLarga, `Pasaron ${dias} días desde la última sesión.`)
  }
  if (dias >= u.diasParaRepetir) {
    if (ultima.carga >= e.cargaActual) {
      return proponerCarga('REPETIR', e.cargaActual, REGLAS.ausenciaCorta, `Pasaron ${dias} días: se repite ${actual}.`)
    }
    const hecha = cargasPosibles(e.barra, e.discos).filter((c) => c <= ultima.carga).at(-1)
    const ultimaHecha = `Pasaron ${dias} días y lo último que se hizo fueron ${num(ultima.carga)} kg`
    return hecha === undefined
      ? decide(REGLAS.ausenciaCorta, `${ultimaHecha}, que no se puede armar con esa barra.`)
      : proponerCarga('REPETIR', hecha, REGLAS.ausenciaCorta, `${ultimaHecha}: se vuelve con ${num(hecha)} kg.`)
  }
  if (!mismoPedido(ultima, e)) {
    return proponerCarga('REPETIR', e.cargaActual, REGLAS.sinSesiones,
      `El plan cambió y todavía no hay una sesión con él: toca ${actual}.`)
  }
  if (ultima.carga !== ultima.pedido.carga) {
    return decide(REGLAS.otraCarga, `Se pedían ${actual} y se hicieron ${num(ultima.carga)} kg.`)
  }

  const resumen = `Con ${actual} ${detalle(ultima)}`
  if (fallo(ultima)) {
    if (fallos < 3) {
      return proponerCarga('REPETIR', e.cargaActual, REGLAS.fallo,
        `${resumen} y el mínimo es ${e.repeticionesMinimas}: se repite.`)
    }
    const objetivo = (Math.round(e.cargaActual * 1000) * 90) / 100_000
    const menor = cargasPosibles(e.barra, e.discos).filter((c) => c <= objetivo).at(-1)
    if (menor === undefined) {
      return decide(REGLAS.sinMenor,
        `Van ${fallos} fallos seguidos y no se puede armar ${num(objetivo)} kg ni menos.`)
    }
    return proponerCarga('BAJAR', menor, REGLAS.tercerFallo,
      `Van ${fallos} fallos seguidos con ${actual}: el objetivo es ${num(objetivo)} kg y se puede armar ${num(menor)} kg.`)
  }
  if (!alMaximo(ultima)) {
    return proponerCarga('SUMAR_REPETICIONES', e.cargaActual, REGLAS.entre,
      `${resumen}, dentro de ${e.repeticionesMinimas} a ${e.repeticionesMaximas}: busca una repetición más.`)
  }

  const base = Math.round(e.cargaActual * 1000)
  const mayores = cargasPosibles(e.barra, e.discos).filter((c) => c > e.cargaActual)
  const enGramos = (c: number) => Math.round(c * 1000)
  const siguiente = mayores.find((c) => enGramos(c) * 100 >= base * 102)
  const porcentaje = (c: number) => `${num(((c - e.cargaActual) / e.cargaActual) * 100, 1)} %`
  if (siguiente !== undefined && enGramos(siguiente) * 100 <= base * 110) {
    return proponerCarga('SUBIR', siguiente, REGLAS.subir,
      `${resumen}: sube a ${num(siguiente)} kg (+${porcentaje(siguiente)}).`)
  }
  const disco = discoNecesario(e.cargaActual)
  const salto = siguiente === undefined
    ? 'no hay discos para subir 2 % o más'
    : `el salto a ${num(siguiente)} kg es de +${porcentaje(siguiente)}`
  const falta = disco === null
    ? `entre ${num(e.cargaActual * 0.01, 2)} y ${num(e.cargaActual * 0.05, 2)} kg`
    : `de ${num(disco)} kg`
  return proponerCarga('SUMAR_REPETICIONES', e.cargaActual, REGLAS.saltoGrande,
    `${resumen}, pero ${salto}: suma repeticiones. Para subir haría falta un par de discos ${falta} más.`,
    { discoQueFalta: disco })
}
