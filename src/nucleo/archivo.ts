import { fallar } from './errores'
import { UMBRALES } from './propuesta'
import { juntarSesiones } from './sesiones'
import type { Archivo, Decision, Ejercicio, Plan } from './tipos'
import * as validar from './validacion'

const ACCIONES = ['SUBIR', 'REPETIR', 'SUMAR_REPETICIONES', 'BAJAR', 'DECIDE_EL_ENTRENADOR']
const MAXIMO_CARACTERES = 5_000_000

function plan(v: unknown): Plan {
  const o = validar.objeto(v, 'plan', ['id', 'nombre', 'revision', 'umbrales', 'ejercicios'])
  validar.texto(o.id, 'plan.id', 80)
  validar.texto(o.nombre, 'plan.nombre', 80)
  validar.entero(o.revision, 'plan.revision', 1, validar.TOPE)
  validar.umbrales(o.umbrales, 'plan.umbrales')
  const ids = new Set<string>()
  validar.lista(o.ejercicios, 'plan.ejercicios', 50).forEach((e, i) => {
    const { id } = validar.ejercicio(e, `plan.ejercicios[${i}]`)
    if (ids.has(id)) fallar(`plan.ejercicios[${i}].id`, `«${id}» está repetido; usa un id distinto`)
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
  if (o.tipo !== 'APROBADA' && o.tipo !== 'CORREGIDA') fallar(`${dato}.tipo`, 'debe ser APROBADA o CORREGIDA')
  if (typeof o.carga !== 'number' || !(o.carga > 0)) fallar(`${dato}.carga`, 'debe ser un número mayor que 0')
  if (o.tipo === 'CORREGIDA') validar.texto(o.motivoCorreccion, `${dato}.motivoCorreccion`, 500)
  else if (o.motivoCorreccion !== null) fallar(`${dato}.motivoCorreccion`, 'debe ser null en una aprobación')
  if (!ACCIONES.includes(o.accionPropuesta as string)) fallar(`${dato}.accionPropuesta`, `debe ser ${ACCIONES.join(', ')}`)
  if (o.cargaPropuesta !== null && !(typeof o.cargaPropuesta === 'number' && o.cargaPropuesta > 0)) {
    fallar(`${dato}.cargaPropuesta`, 'debe ser un número mayor que 0 o null')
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
  const ids = new Set(datos.ejercicios.map((e) => e.id))
  const conEjercicio = <T extends { ejercicioId: string }>(x: T, dato: string): T => {
    if (!ids.has(x.ejercicioId)) fallar(`${dato}.ejercicioId`, `«${x.ejercicioId}» no está en el plan; agrega ese ejercicio antes de borrar su historial`)
    return x
  }
  const sesiones = validar.lista(o.sesiones, 'sesiones', 20000)
    .map((s, i) => conEjercicio(validar.sesion(s, `sesiones[${i}]`), `sesiones[${i}]`))
  const decisiones = validar.lista(o.decisiones, 'decisiones', 20000)
    .map((d, i) => conEjercicio(decision(d, `decisiones[${i}]`), `decisiones[${i}]`))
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
    fallar('archivo', 'no se puede leer como JSON; pide que lo exporten otra vez')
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
    plan: { id, nombre, revision: 1, umbrales: { ...UMBRALES }, ejercicios },
    sesiones: [],
    decisiones: [],
  })
}

/** Guarda un cambio del entrenador en el plan y sube su revisión. */
export function cambiarPlan(archivo: Archivo, cambios: Partial<Pick<Plan, 'nombre' | 'umbrales' | 'ejercicios'>>): Archivo {
  return revisarArchivo({ ...archivo, plan: { ...archivo.plan, ...cambios, revision: validar.siguiente(archivo.plan.revision) } })
}

/**
 * Junta dos archivos del mismo plan, por ejemplo el del entrenador y el que devuelve el alumno.
 * Vale el plan con la revisión más alta; las sesiones y decisiones se unen sin duplicar.
 */
export function juntar(a: Archivo, b: Archivo): Archivo {
  const [x, y] = [revisarArchivo(a), revisarArchivo(b)]
  if (x.plan.id !== y.plan.id) {
    fallar('plan.id', `son planes distintos («${x.plan.nombre}» y «${y.plan.nombre}»); importa el de este plan`)
  }
  const texto = (p: Plan) => JSON.stringify([p.nombre, p.umbrales.diasParaRepetir, p.umbrales.diasMaximos,
    p.ejercicios.map((e) => [e.id, e.nombre, e.series, e.repeticionesMinimas, e.repeticionesMaximas, e.cargaActual,
      e.barra, e.discos.map((d) => [d.peso, d.pares])])])
  if (x.plan.revision === y.plan.revision && texto(x.plan) !== texto(y.plan)) {
    fallar('plan.revision', 'los dos archivos cambiaron el plan por separado; usa uno solo para editarlo')
  }
  return revisarArchivo({
    ...x,
    ejemplo: x.ejemplo || y.ejemplo,
    plan: x.plan.revision >= y.plan.revision ? x.plan : y.plan,
    sesiones: juntarSesiones(x.sesiones, y.sesiones),
    decisiones: juntarDecisiones(x.decisiones, y.decisiones),
  })
}
