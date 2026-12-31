import { fallar } from './errores'
import { UMBRALES } from './propuesta'
import { canonica, juntarSesiones } from './sesiones'
import type { Archivo, Decision, Ejercicio, Plan, Sesion } from './tipos'
import * as validar from './validacion'

const ACCIONES = ['SUBIR', 'REPETIR', 'SUMAR_REPETICIONES', 'BAJAR', 'DECIDE_EL_ENTRENADOR']
const MAXIMO_CARACTERES = 5_000_000
const MAXIMO_ANTERIORES = 200

function plan(v: unknown): Plan {
  const o = validar.objeto(v, 'plan', ['id', 'nombre', 'revision', 'anteriores', 'umbrales', 'ejercicios'])
  validar.texto(o.id, 'plan.id', 80)
  validar.texto(o.nombre, 'plan.nombre', 80)
  validar.entero(o.revision, 'plan.revision', 1, validar.TOPE)
  validar.umbrales(o.umbrales, 'plan.umbrales')
  validar.lista(o.anteriores, 'plan.anteriores', MAXIMO_ANTERIORES).forEach((h, i) => validar.texto(h, `plan.anteriores[${i}]`, 16))
  const ids = new Set<string>()
  validar.lista(o.ejercicios, 'plan.ejercicios', 50).forEach((e, i) => {
    const { id } = validar.ejercicio(e, `plan.ejercicios[${i}]`)
    if (ids.has(id)) fallar(`plan.ejercicios[${i}].id`, `está repetido; cada ejercicio necesita el suyo`)
    ids.add(id)
  })
  return v as Plan
}

function decision(v: unknown, dato: string): Decision {
  const o = validar.objeto(v, dato, ['numero', 'ejercicioId', 'fecha', 'tipo', 'carga', 'motivoCorreccion',
    'accionPropuesta', 'cargaPropuesta', 'motivoPropuesta', 'regla', 'sesionBase'])
  validar.entero(o.numero, `${dato}.numero`, 1, validar.TOPE)
  validar.texto(o.ejercicioId, `${dato}.ejercicioId`, 80)
  validar.fecha(o.fecha, `${dato}.fecha`)
  if (o.tipo !== 'APROBADA' && o.tipo !== 'CORREGIDA') fallar(`${dato}.tipo`, 'no es un tipo de decisión que la aplicación conozca')
  if (typeof o.carga !== 'number' || !(o.carga > 0)) fallar(`${dato}.carga`, 'debe ser un número mayor que 0')
  if (o.tipo === 'CORREGIDA') validar.texto(o.motivoCorreccion, `${dato}.motivoCorreccion`, 500)
  else if (o.motivoCorreccion !== null) fallar(`${dato}.motivoCorreccion`, 'una aprobación no lleva motivo de corrección')
  if (!ACCIONES.includes(o.accionPropuesta as string)) fallar(`${dato}.accionPropuesta`, 'no es una acción que la aplicación conozca')
  if (o.cargaPropuesta !== null && !(typeof o.cargaPropuesta === 'number' && o.cargaPropuesta > 0)) {
    fallar(`${dato}.cargaPropuesta`, 'debe ser un número mayor que 0 o quedar vacía')
  }
  validar.texto(o.motivoPropuesta, `${dato}.motivoPropuesta`, 500)
  validar.texto(o.regla, `${dato}.regla`, 80)
  if (o.sesionBase !== null) {
    const base = validar.objeto(o.sesionBase, `${dato}.sesionBase`, ['fecha', 'version'])
    validar.fecha(base.fecha, `${dato}.sesionBase.fecha`)
    validar.entero(base.version, `${dato}.sesionBase.version`, 1, validar.TOPE)
  }
  return v as Decision
}

function juntarDecisiones(a: readonly Decision[], b: readonly Decision[]): Decision[] {
  const clave = (d: Decision) => JSON.stringify([d.numero, d.fecha, d.ejercicioId, d.tipo, d.carga, d.motivoCorreccion,
    d.accionPropuesta, d.cargaPropuesta, d.motivoPropuesta, d.regla, d.sesionBase?.fecha, d.sesionBase?.version])
  const unicas = new Map([...a, ...b].map((d) => [clave(d), d]))
  return [...unicas].sort(([x, p], [y, q]) => p.numero - q.numero || (x < y ? -1 : 1)).map(([, d]) => d)
}

/** Valida un archivo ya leído y lo devuelve sin sesiones ni decisiones duplicadas. */
export function revisarArchivo(v: unknown): Archivo {
  const cabecera = v as Partial<Record<'formato' | 'version', unknown>> | null
  if (cabecera?.formato !== 'un-disco-mas') {
    fallar('formato', 'no es un archivo de Un disco más; elige el que exportó la aplicación')
  }
  if (cabecera.version !== 1) {
    fallar('version', 'esta aplicación solo lee la versión 1; actualízala o pide el archivo otra vez')
  }
  const o = validar.objeto(v, 'archivo', ['formato', 'version', 'ejemplo', 'plan', 'sesiones', 'decisiones'])
  validar.booleano(o.ejemplo, 'ejemplo')
  const datos = plan(o.plan)
  const sesiones = validar.lista(o.sesiones, 'sesiones', 20000).map((s, i) => validar.sesion(s, `sesiones[${i}]`))
  const decisiones = validar.lista(o.decisiones, 'decisiones', 20000).map((d, i) => decision(d, `decisiones[${i}]`))
  return {
    formato: 'un-disco-mas',
    version: 1,
    ejemplo: o.ejemplo as boolean,
    plan: datos,
    sesiones: juntarSesiones(sesiones, []),
    decisiones: juntarDecisiones(decisiones, []),
  }
}

/** Lee el texto de un archivo importado, con validación estricta. */
export function leerArchivo(texto: string): Archivo {
  if (typeof texto !== 'string') fallar('archivo', 'no llegó el contenido; elige el archivo otra vez')
  if (texto.length > MAXIMO_CARACTERES) fallar('archivo', 'pesa demasiado para ser de Un disco más')
  let datos: unknown
  try {
    datos = JSON.parse(texto.replace(/^\uFEFF/, ''))
  } catch {
    fallar('archivo', 'está dañado o no es un archivo de datos; pide que lo exporten otra vez')
  }
  return revisarArchivo(datos)
}

/** Texto del archivo que se exporta. No escribe nada que leerArchivo rechace. */
export function escribirArchivo(archivo: Archivo): string {
  const texto = `${JSON.stringify(revisarArchivo(archivo), null, 2)}\n`
  if (texto.length > MAXIMO_CARACTERES) fallar('archivo', 'el historial ya no cabe en un archivo; empieza un plan nuevo')
  return texto
}

/** Archivo vacío para un plan nuevo. El id lo elige quien llama y distingue un plan de otro. */
export function nuevoArchivo(id: string, nombre: string, ejercicios: Ejercicio[] = []): Archivo {
  return revisarArchivo({
    formato: 'un-disco-mas',
    version: 1,
    ejemplo: false,
    plan: { id, nombre, revision: 1, anteriores: [], umbrales: { ...UMBRALES }, ejercicios },
    sesiones: [],
    decisiones: [],
  })
}

/** Resumen de una revisión del plan (FNV-1a). No depende del orden en que estén escritos los discos. */
function huella(p: Plan): string {
  const datos = JSON.stringify([p.revision, contenido(p)])
  let h = 0xcbf29ce484222325n
  for (let i = 0; i < datos.length; i++) h = BigInt.asUintN(64, (h ^ BigInt(datos.charCodeAt(i))) * 0x100000001b3n)
  return h.toString(16)
}

function contenido(p: Plan): string {
  return JSON.stringify([p.nombre, p.umbrales.diasParaRepetir, p.umbrales.diasMaximos,
    p.ejercicios.map((e) => [e.id, e.nombre, e.series, e.repeticionesMinimas, e.repeticionesMaximas, e.cargaActual,
      e.barra, e.discos.map((d) => [d.peso, d.pares]).sort(([a = 0], [b = 0]) => a - b)])])
}

function conAnteriores(p: Plan, huellas: string[]): Plan {
  return { ...p, anteriores: [...new Set([...huellas, ...p.anteriores])].slice(-MAXIMO_ANTERIORES) }
}

/** Guarda un cambio del entrenador en el plan y anota de qué revisión salió. */
export function cambiarPlan(archivo: Archivo, cambios: Partial<Pick<Plan, 'nombre' | 'umbrales' | 'ejercicios'>>): Archivo {
  const { plan } = archivo
  return revisarArchivo({
    ...archivo,
    plan: {
      ...plan,
      ...cambios,
      revision: validar.siguiente(plan.revision),
      anteriores: [...plan.anteriores, huella(plan)].slice(-MAXIMO_ANTERIORES),
    },
  })
}

export type Origen = 'alumno' | 'entrenador'

export type Union =
  | { archivo: Archivo; conflicto: null; avisos: string[] }
  | { archivo: null; conflicto: { propio: Plan; recibido: Plan }; avisos: string[] }

/** El plan que corresponde cuando ambos son del entrenador, o null si se editaron por separado. */
function elegirPlan(propio: Plan, recibido: Plan): Plan | null {
  if (contenido(propio) === contenido(recibido)) {
    const [mayor, menor] = recibido.revision > propio.revision ? [recibido, propio] : [propio, recibido]
    return conAnteriores(mayor, mayor.revision === menor.revision ? menor.anteriores : [...menor.anteriores, huella(menor)])
  }
  if (recibido.anteriores.includes(huella(propio))) return recibido
  return propio.anteriores.includes(huella(recibido)) ? propio : null
}

/**
 * Junta el archivo de este equipo con uno recibido del mismo plan. `de` dice quién lo envía:
 * del `alumno` solo entran sesiones; del `entrenador` entran plan y decisiones, sin pisar las sesiones propias.
 * Si dos planes del entrenador se editaron por separado devuelve `conflicto`; se vuelve a llamar con `elegir`.
 * `avisos` dice lo que no entró.
 */
export function juntar(
  propio: Archivo,
  recibido: Archivo,
  de: Origen,
  hoy: string,
  elegir?: 'propio' | 'recibido',
): Union {
  const [x, y] = [revisarArchivo(propio), revisarArchivo(recibido)]
  if (de !== 'alumno' && de !== 'entrenador') fallar('origen', 'di si el archivo es de tu alumno o de tu entrenador')
  validar.fecha(hoy, 'hoy')
  if (x.plan.id !== y.plan.id) {
    fallar('plan', `son planes distintos («${x.plan.nombre}» y «${y.plan.nombre}»); importa el de este plan`)
  }
  const avisos: string[] = []
  const futuras = y.sesiones.filter((s) => s.fecha > hoy)
  if (futuras.length) {
    avisos.push(`Se apartaron sesiones con fecha posterior a hoy (${futuras.map((s) => s.fecha).join(', ')}).`)
  }
  let llegan = y.sesiones.filter((s) => s.fecha <= hoy)

  if (de === 'alumno') {
    if (contenido(x.plan) !== contenido(y.plan)) avisos.push('El plan del archivo no es igual al tuyo: se ignoró.')
    const tuyas = new Set(x.decisiones.map((d) => JSON.stringify(d)))
    const ajenas = y.decisiones.filter((d) => !tuyas.has(JSON.stringify(d))).length
    if (ajenas) avisos.push(`Se ignoraron las decisiones del archivo que no tienes (${ajenas === 1 ? '1 decisión' : `${ajenas} decisiones`}).`)
    return { archivo: revisarArchivo({ ...x, sesiones: juntarSesiones(x.sesiones, llegan) }), conflicto: null, avisos }
  }

  const dia = (s: Sesion) => JSON.stringify([s.ejercicioId, s.fecha])
  const dias = new Set(x.sesiones.map(dia))
  const iguales = new Set(x.sesiones.map(canonica))
  if (llegan.some((s) => dias.has(dia(s)) && !iguales.has(canonica(s)))) {
    avisos.push('Se mantuvieron tus sesiones en los días en que el archivo traía otras.')
  }
  llegan = llegan.filter((s) => !dias.has(dia(s)))

  const directo = elegirPlan(x.plan, y.plan)
  let plan = directo
  if (!plan) {
    if (elegir !== 'propio' && elegir !== 'recibido') {
      return { archivo: null, conflicto: { propio: x.plan, recibido: y.plan }, avisos }
    }
    const [queda, sale] = elegir === 'propio' ? [x.plan, y.plan] : [y.plan, x.plan]
    plan = conAnteriores(queda, [...sale.anteriores, huella(sale)])
    avisos.push(`Quedó el plan ${elegir === 'propio' ? 'que ya tenías' : 'del archivo'}.`)
  } else if (contenido(plan) !== contenido(y.plan)) {
    avisos.push('El plan del archivo es anterior al tuyo: se mantuvo el tuyo.')
  }
  const sinLoSuyo = !directo && elegir === 'propio'
  return {
    archivo: revisarArchivo({
      ...x,
      ejemplo: x.ejemplo || y.ejemplo,
      plan,
      sesiones: juntarSesiones(x.sesiones, llegan),
      decisiones: sinLoSuyo ? x.decisiones : juntarDecisiones(x.decisiones, y.decisiones),
    }),
    conflicto: null,
    avisos,
  }
}
