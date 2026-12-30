/** Cómo llama una persona a cada dato. */
const NOMBRES: Record<string, string> = {
  archivo: 'Archivo', formato: 'Archivo', version: 'versión', ejemplo: 'marca de ejemplo', plan: 'Plan', id: 'identificador',
  nombre: 'nombre', revision: 'cuenta de cambios', anteriores: 'cambios anteriores', umbrales: 'días de pausa',
  diasParaRepetir: 'días para repetir', diasMaximos: 'días máximos', ejercicios: 'ejercicio', ejercicio: 'Ejercicio',
  ejercicioId: 'ejercicio', series: 'series', repeticiones: 'repeticiones', repeticionesMinimas: 'repeticiones mínimas',
  repeticionesMaximas: 'repeticiones máximas', cargaActual: 'carga actual', carga: 'carga', barra: 'peso de la barra',
  discos: 'discos', peso: 'peso', pares: 'pares', sesiones: 'sesión', sesion: 'sesión', historial: 'sesión',
  registro: 'sesión', fecha: 'fecha', hoy: 'fecha de hoy', dolor: 'dolor', pedido: 'lo que se pedía',
  decisiones: 'decisión', numero: 'número', tipo: 'tipo', motivo: 'motivo', motivoCorreccion: 'motivo',
  accionPropuesta: 'acción propuesta', cargaPropuesta: 'carga propuesta', motivoPropuesta: 'motivo de la propuesta',
  regla: 'regla', sesionBase: 'sesión de partida', propuesta: 'propuesta', origen: 'quién envía',
}

const UNO: Record<string, string> = { discos: 'disco', repeticiones: 'serie' }

/** Convierte la ruta de un dato, como `plan.ejercicios[0].barra`, en «Plan, ejercicio 1, peso de la barra». */
function enPalabras(dato: string): string {
  const partes = dato.split('.').map((parte) => {
    const [, clave = parte, indice] = /^(\w+)(?:\[(\d+)\])?$/.exec(parte) ?? []
    if (!Object.hasOwn(NOMBRES, clave)) return `dato «${parte}»`
    return indice === undefined ? NOMBRES[clave]! : `${UNO[clave] ?? NOMBRES[clave]} ${Number(indice) + 1}`
  })
  const frase = partes.join(', ')
  return frase.charAt(0).toUpperCase() + frase.slice(1)
}

/** Error por un dato de entrada malo. El mensaje dice qué dato es y cómo corregirlo. */
export class ErrorDeEntrada extends Error {
  override name = 'ErrorDeEntrada'

  constructor(mensaje: string, readonly dato: string) {
    super(mensaje)
  }
}

/** Lanza un ErrorDeEntrada. `dato` es la ruta interna; el mensaje la dice en palabras de la persona. */
export function fallar(dato: string, problema: string): never {
  throw new ErrorDeEntrada(`${enPalabras(dato)}: ${problema}`, dato)
}

/** Escribe un número como se usa en el Perú: punto decimal, coma de miles y como mucho `decimales`. */
export function num(valor: number, decimales = 3): string {
  const [entero = '', decimal] = String(Number(valor.toFixed(decimales))).split('.')
  const conMiles = entero.replace(/\B(?=(\d{3})+$)/g, ',')
  return decimal === undefined ? conMiles : `${conMiles}.${decimal}`
}
