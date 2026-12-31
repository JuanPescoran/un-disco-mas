import { num, type Plan } from '../nucleo'

export const fechaCorta = (f: string) =>
  new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${f}T00:00:00Z`))

/** Cambia las fechas AAAA-MM-DD de un texto por la forma corta en que se dicen. */
export function enPalabras(texto: string): string {
  return texto.replace(/(\d{4}-\d{2}-\d{2})(\.?)/g, (_, f: string, punto: string) => {
    const corta = f.startsWith('9999') ? f : fechaCorta(f)
    return corta.endsWith('.') ? corta : corta + punto
  })
}

/** Lee un número escrito en el Perú: punto decimal y coma de miles. Una coma suelta se toma como decimal. */
export function aNumero(texto: string): number {
  const limpio = texto.trim()
  if (!limpio) return Number.NaN
  return Number(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(limpio) ? limpio.replaceAll(',', '') : limpio.replace(',', '.'))
}

/** Nombre del archivo que se exporta. Lleva el del plan, porque quien entrena a varios exporta uno por alumno. */
export function nombreDeArchivo(plan: string, hoy: string): string {
  const corto = plan.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z0-9]+/g)?.join('-').slice(0, 40)
  return `${['un-disco-mas', corto, hoy].filter(Boolean).join('-')}.json`
}

/** Un plan en líneas que una persona puede comparar. */
export function lineasDelPlan(plan: Plan): string[] {
  return [
    `Nombre: ${plan.nombre}`,
    `Se repite tras ${num(plan.umbrales.diasParaRepetir)} días de pausa; desde más de ${num(plan.umbrales.diasMaximos)} decide el entrenador`,
    ...plan.ejercicios.flatMap((e) => [
      `${e.nombre}: ${num(e.cargaActual)} kg, ${num(e.series)} series de ${num(e.repeticionesMinimas)} a ${num(e.repeticionesMaximas)}`,
      `${e.nombre}: barra de ${num(e.barra)} kg; pares ${[...e.discos].sort((a, b) => b.peso - a.peso)
        .map((d) => `${num(d.pares)} de ${num(d.peso)} kg`).join(', ')}`,
    ]),
  ]
}
