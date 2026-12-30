/** Error por un dato de entrada malo. El mensaje dice qué dato es y cómo corregirlo. */
export class ErrorDeEntrada extends Error {
  override name = 'ErrorDeEntrada'
}

/** Lanza un ErrorDeEntrada con el nombre del dato y la forma de corregirlo. */
export function fallar(dato: string, problema: string): never {
  throw new ErrorDeEntrada(`${dato}: ${problema}`)
}

/** Escribe un número como se muestra en pantalla, con coma decimal y como mucho `decimales`. */
export function num(valor: number, decimales = 3): string {
  return String(Number(valor.toFixed(decimales))).replace('.', ',')
}
