export interface Aspecto {
  color: string
  tinta: string
  radio: number
  grosor: number
}

const BLANCA = '#ffffff'
const OSCURA = '#15171a'
const REGLAMENTO: Record<number, Aspecto> = {
  25: { color: '#c8201c', tinta: BLANCA, radio: 0.225, grosor: 0.072 },
  20: { color: '#1450b8', tinta: BLANCA, radio: 0.225, grosor: 0.062 },
  15: { color: '#f2bd00', tinta: OSCURA, radio: 0.2, grosor: 0.056 },
  10: { color: '#137a3f', tinta: BLANCA, radio: 0.172, grosor: 0.05 },
  5: { color: '#eeece6', tinta: OSCURA, radio: 0.132, grosor: 0.044 },
  2.5: { color: '#c8201c', tinta: BLANCA, radio: 0.11, grosor: 0.036 },
  1.25: { color: '#3a4048', tinta: BLANCA, radio: 0.092, grosor: 0.032 },
}

/** Color y tamaño con que se pinta un disco; los pesos sin color reglamentario van en gris. */
export function aspecto(peso: number): Aspecto {
  return REGLAMENTO[peso] ?? {
    color: '#6b7078',
    tinta: BLANCA,
    radio: Math.min(0.225, 0.065 + 0.033 * Math.sqrt(peso)),
    grosor: Math.min(0.07, 0.024 + 0.008 * Math.sqrt(peso)),
  }
}

/** Discos de `despues` que no están en `antes`, contando repetidos. */
export function faltan(antes: readonly number[], despues: readonly number[]): number[] {
  const quedan = [...antes]
  return despues.filter((d) => {
    const i = quedan.indexOf(d)
    if (i < 0) return true
    quedan.splice(i, 1)
    return false
  })
}

/** Cierto si un lado se obtiene del otro solo poniendo o sacando discos por la punta. */
export function soloPorLaPunta(antes: readonly number[], despues: readonly number[]): boolean {
  return antes.slice(0, despues.length).every((d, i) => d === despues[i])
}
