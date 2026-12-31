import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicacion, serviceWorker } from '../complemento-publicacion'
import {
  AVISO_DOLOR, aprobar, armar, cambiarPlan, cargasPosibles, corregir, decisionVigente, ErrorDeEntrada, escribirArchivo,
  estimar1RM, juntar, leerArchivo, nuevoArchivo, proponer, proponerEnPlan, registrarSesion, type Archivo, type Ejercicio,
} from '../src/nucleo'
import { Alumno } from '../src/pantalla/Alumno'
import { Cruce } from '../src/pantalla/Cruce'
import { Historial } from '../src/pantalla/Detalle'
import { Entrenador } from '../src/pantalla/Entrenador'
import { cargar, guardar, intacto, olvidar, vieneDeOtraPestana } from '../src/pantalla/guardado'
import { hayAlgoPropio } from '../src/pantalla/importar'
import { ejercicio } from './apoyo'

/** Botones que pintó la última pantalla, para tocarlos sin navegador. */
const botones = vi.hoisted(() => [] as { className?: string; onClick?: () => void }[])
vi.mock('react/jsx-dev-runtime', async (original) => {
  const real = await original<typeof import('react/jsx-dev-runtime')>()
  const jsxDEV: typeof real.jsxDEV = (tipo, props, ...resto) => {
    if (tipo === 'button') botones.push(props as (typeof botones)[number])
    return real.jsxDEV(tipo, props, ...resto)
  }
  return { ...real, jsxDEV }
})

const hoy = '2026-03-10'
const nada = () => {}
const bloqueado = () => { throw new DOMException('Access is denied for this document.', 'SecurityError') }
const con = (a: Archivo, fecha: string, repeticiones: number[], dolor = false): Archivo => ({
  ...a,
  sesiones: registrarSesion(a.sesiones, a.plan.ejercicios[0]!, {
    fecha, carga: a.plan.ejercicios[0]!.cargaActual, repeticiones, dolor,
  }),
})
const vacio = nuevoArchivo('plan-1', 'Fuerza', [ejercicio()])
const listo = con(vacio, '2026-03-09', [8, 8, 8])
const propuesta = (a: Archivo) => proponerEnPlan(a, 'sentadilla', hoy)
const aprobado = aprobar(listo, propuesta(listo), hoy)
const poner = (a: Archivo, carga: number) => corregir(a, propuesta(a), hoy, carga, 'La cambio yo')
/** El archivo aprobado, escrito, con otra carga en su decisión. */
const conCargaEscrita = (carga: string) => escribirArchivo(aprobado)
  .replace(/("tipo": "APROBADA",\s+"carga": )62\.5/, (_, antes: string) => antes + carga)
const vale = (a: Archivo, dia = hoy) => decisionVigente(a, 'sentadilla', dia)?.carga ?? null

afterEach(() => vi.unstubAllGlobals())

/** Cada una falla hoy por un error del código. Al corregirlo, `it.fails` se pone en rojo: cámbialo por `it`. */
describe('errores reales', () => {
  it.fails('una sesión del alumno con dolor y fecha de mañana frena la carga', () => {
    const r = juntar(listo, con(listo, '2026-03-11', [3], true), 'alumno', hoy)
    expect(propuesta(r.archivo!).accion).toBe('DECIDE_EL_ENTRENADOR')
  })

  it.fails('una carga aprobada deja de valer si hay dolor con fecha posterior', () => {
    expect(vale(con(aprobado, '2026-03-12', [3], true))).toBeNull()
  })

  it.fails.each(['2026-03-17', '2026-04-10'])('lo decidido tras un dolor se vuelve a pedir con la pausa del %s', (dia) => {
    expect(vale(poner(con(vacio, '2026-03-09', [8, 8, 8], true), 50), dia)).toBeNull()
  })

  it.fails('volver a importar el plan descartado no trae sus decisiones', () => {
    const otro = poner(poner(listo, 65), 60)
    const mio = juntar(aprobado, otro, 'entrenador', hoy, 'propio').archivo!
    expect(juntar(mio, otro, 'entrenador', hoy).archivo!.decisiones).toEqual(mio.decisiones)
  })

  it.fails('al elegir el plan del archivo, la carga que ese plan traía aprobada sigue aprobada', () => {
    const otro = poner(poner(listo, 65), 60)
    expect(vale(juntar(otro, aprobado, 'entrenador', hoy, 'recibido').archivo!)).toBe(62.5)
  })

  it.fails('si cada equipo se quedó con el suyo, juntarlos no los intercambia en silencio', () => {
    const [a, b] = [cambiarPlan(listo, { nombre: 'A' }), cambiarPlan(listo, { nombre: 'B' })]
    const enA = juntar(a, b, 'entrenador', hoy, 'propio').archivo!
    const enB = juntar(b, a, 'entrenador', hoy, 'propio').archivo!
    expect(juntar(enA, enB, 'entrenador', hoy).archivo?.plan.nombre).not.toBe('B')
  })

  it.fails('dos planes cruzados siempre muestran en qué se diferencian', () => {
    const press = (id: string) => cambiarPlan(listo, { ejercicios: [ejercicio(), ejercicio({ id, nombre: 'Press' })] })
    const { conflicto } = juntar(press('ejercicio-1'), press('ejercicio-2'), 'entrenador', hoy)
    const html = renderToStaticMarkup(createElement(Cruce, { ...conflicto!, elegir: nada, cancelar: nada }))
    expect(html.match(/No tiene nada que el otro no tenga/g) ?? []).not.toHaveLength(2)
  })

  it.fails('no se lee una decisión con carga infinita, que al guardarse deja el archivo dañado', () => {
    expect(() => leerArchivo(conCargaEscrita('1e999'))).toThrow('Decisión 1, carga')
  })

  it.fails('no se corrige sobre una propuesta vieja que no mostraba el dolor', () => {
    const antes = con(vacio, '2026-02-01', [8, 8, 8])
    expect(() => corregir(con(antes, '2026-03-09', [8], true), propuesta(antes), hoy, 62.5, 'Vuelve bien')).toThrow('cambió')
  })

  it.fails('con el almacenamiento bloqueado se puede importar o empezar un plan', () => {
    vi.stubGlobal('localStorage', { getItem: bloqueado })
    expect(intacto).not.toThrow()
  })

  it.fails('con el almacenamiento bloqueado el alumno puede guardar su sesión', () => {
    const cambiar = tocarGuardar(bloqueado)
    expect(cambiar).toHaveBeenCalledOnce()
  })
})

/** Pinta la vista del alumno con tres series anotadas y toca «Guardar sesión». */
function tocarGuardar(removeItem: () => void) {
  const borrador = JSON.stringify({ fecha: hoy, carga: 60, repeticiones: [8, 8, 7], dolor: false })
  vi.stubGlobal('localStorage', { getItem: () => borrador, setItem: nada, removeItem })
  const cambiar = vi.fn<(archivo: Archivo, aviso: string) => void>()
  botones.length = 0
  renderToStaticMarkup(createElement(Alumno, { archivo: vacio, ejercicio: ejercicio(), aviso: null, hoy, cambiar }))
  botones.find((b) => b.className === 'principal')!.onClick!()
  return cambiar
}

describe('lo que prepara a las pruebas de arriba', () => {
  it('sin bloqueo, el mismo toque guarda la sesión', () => {
    const cambiar = tocarGuardar(nada)
    expect(cambiar.mock.calls[0]![0].sesiones).toMatchObject([{ fecha: hoy, carga: 60, repeticiones: [8, 8, 7], dolor: false }])
  })

  it('una decisión con carga cero sí se rechaza', () => {
    expect(() => leerArchivo(conCargaEscrita('0'))).toThrow('Decisión 1, carga')
  })
})

describe('cada dato del archivo se valida', () => {
  const malo = (cambio: (a: any) => void) => {
    const a = JSON.parse(escribirArchivo(aprobado))
    cambio(a)
    return () => leerArchivo(JSON.stringify(a))
  }
  const largo = 'x'.repeat(81)

  it.each<[string, (a: any) => void]>([
    ['Marca de ejemplo', (a) => { a.ejemplo = 'no' }],
    ['Plan, identificador', (a) => { a.plan.id = '' }],
    ['Plan, nombre', (a) => { a.plan.nombre = largo }],
    ['Plan, cuenta de cambios', (a) => { a.plan.revision = 0 }],
    ['Plan, cambios anteriores 1', (a) => { a.plan.anteriores = ['x'.repeat(17)] }],
    ['Plan, ejercicio 1, identificador', (a) => { a.plan.ejercicios[0].id = largo }],
    ['Plan, ejercicio 1, nombre', (a) => { a.plan.ejercicios[0].nombre = ' ' }],
    ['Plan, ejercicio 1, series', (a) => { a.plan.ejercicios[0].series = 21 }],
    ['Sesión 1, ejercicio', (a) => { a.sesiones[0].ejercicioId = '' }],
    ['Sesión 1, fecha', (a) => { a.sesiones[0].fecha = '2026-02-30' }],
    ['Sesión 1, versión', (a) => { a.sesiones[0].version = 0 }],
    ['Sesión 1, carga', (a) => { a.sesiones[0].carga = 60.001 }],
    ['Sesión 1, repeticiones: anota al menos una serie', (a) => { a.sesiones[0].repeticiones = [] }],
    ['Sesión 1, repeticiones: debe ser una lista', (a) => { a.sesiones[0].repeticiones = Array(31).fill(8) }],
    ['Sesión 1, lo que se pedía, carga', (a) => { a.sesiones[0].pedido.carga = 0 }],
    ['Sesión 1, lo que se pedía, series', (a) => { a.sesiones[0].pedido.series = 0 }],
    ['Sesión 1, lo que se pedía, repeticiones máximas', (a) => { a.sesiones[0].pedido.repeticionesMaximas = 5 }],
    ['Decisión 1, número', (a) => { a.decisiones[0].numero = 0 }],
    ['Decisión 1, ejercicio', (a) => { a.decisiones[0].ejercicioId = largo }],
    ['Decisión 1, fecha', (a) => { a.decisiones[0].fecha = 'ayer' }],
    ['Decisión 1, tipo', (a) => { a.decisiones[0].tipo = 'OTRA' }],
    ['Decisión 1, motivo', (a) => { a.decisiones[0].tipo = 'CORREGIDA' }],
    ['Decisión 1, acción propuesta', (a) => { a.decisiones[0].accionPropuesta = 'VOLAR' }],
    ['Decisión 1, carga propuesta', (a) => { a.decisiones[0].cargaPropuesta = -1 }],
    ['Decisión 1, motivo de la propuesta', (a) => { a.decisiones[0].motivoPropuesta = 'x'.repeat(501) }],
    ['Decisión 1, regla', (a) => { a.decisiones[0].regla = '' }],
    ['Decisión 1, sesión de partida, fecha', (a) => { a.decisiones[0].sesionBase.fecha = '' }],
    ['Decisión 1, sesión de partida, versión', (a) => { a.decisiones[0].sesionBase.version = 0 }],
    ['Decisión 1, regla: falta', (a) => { delete a.decisiones[0].regla }],
  ])('%s', (mensaje, cambio) => {
    expect(malo(cambio)).toThrow(mensaje)
    expect(malo(cambio)).toThrow(ErrorDeEntrada)
  })

  it('acepta una decisión sin carga propuesta y sin sesión de partida', () => {
    const cambio = (a: any) => Object.assign(a.decisiones[0], { cargaPropuesta: null, sesionBase: null })
    expect(malo(cambio)().decisiones).toMatchObject([{ cargaPropuesta: null, sesionBase: null }])
  })

  it('los días para repetir pueden ser uno más que los máximos, no dos', () => {
    const con15 = cambiarPlan(vacio, { umbrales: { diasParaRepetir: 15, diasMaximos: 14 } })
    expect(con15.plan.umbrales.diasParaRepetir).toBe(15)
    expect(() => cambiarPlan(vacio, { umbrales: { diasParaRepetir: 16, diasMaximos: 14 } })).toThrow('no puede pasar de 15')
  })
})

describe('topes que promete el README', () => {
  const disco = (peso: number, pares = 1) => ({ peso, pares })

  it('5 millones de caracteres, 50 ejercicios y 20,000 sesiones', () => {
    expect(() => leerArchivo(' '.repeat(5_000_001))).toThrow('pesa demasiado')
    const muchos = (n: number) => Array.from({ length: n }, (_, i) => ejercicio({ id: `e${i}` }))
    expect(nuevoArchivo('p', 'p', muchos(50)).plan.ejercicios).toHaveLength(50)
    expect(() => nuevoArchivo('p', 'p', muchos(51))).toThrow('50 elementos')
    expect(() => escribirArchivo({ ...listo, sesiones: Array(20_001).fill(listo.sesiones[0]) })).toThrow('20,000 elementos')
  })

  it('no exporta un archivo que después no podría leer', () => {
    const sesiones = Array.from({ length: 15_000 }, (_, i) => ({ ...listo.sesiones[0]!, version: i + 1, repeticiones: Array(20).fill(100) }))
    expect(() => escribirArchivo({ ...listo, sesiones })).toThrow('ya no cabe')
  })

  it('20 pesos de disco, 100 pares y 1,000 kg', () => {
    const pesos = (n: number) => Array.from({ length: n }, (_, i) => disco(i + 1))
    expect(() => cargasPosibles(20, pesos(21))).toThrow('20 tipos')
    expect(() => cargasPosibles(20, [1, 2, 3, 4, 5].map((p) => disco(p, 20)))).not.toThrow()
    expect(() => cargasPosibles(20, [1, 2, 3, 4, 5, 6].map((p) => disco(p, p === 6 ? 1 : 20)))).toThrow('100 pares')
    expect(() => cargasPosibles(20, [disco(1, 21)])).toThrow('entero de 1 a 20')
    expect(cargasPosibles(20, [disco(49, 10)]).at(-1)).toBe(1000)
    expect(() => cargasPosibles(20, [disco(49.5, 10)])).toThrow('pasa de 1,000 kg')
  })

  it('después de usar más de 60 juegos de discos el primero sale igual', () => {
    const primero = armar(62.5, 20, ejercicio().discos)
    for (let i = 1; i <= 70; i++) cargasPosibles(20, [disco(i / 4)])
    expect(armar(62.5, 20, ejercicio().discos)).toEqual(primero)
  })
})

describe('propuesta', () => {
  const ocho = (e: Ejercicio) => registrarSesion([], e, { fecha: '2026-03-09', carga: e.cargaActual, repeticiones: [8, 8, 8], dolor: false })
  const solaBarra = (kg: number) => ejercicio({ cargaActual: kg, barra: kg, discos: [] })

  it.each([[5, 0.25], [25, 0.25], [30, 0.5], [60, 1], [110, 1.25], [130, 2.5], [260, 5], [600, 10]])(
    'para subir desde %d kg sugiere el disco común más chico que sirve: %d kg', (carga, falta) => {
      const e = solaBarra(carga)
      expect(proponer(e, ocho(e), hoy).discoQueFalta).toBe(falta)
      expect((2 * falta) / carga).toBeGreaterThanOrEqual(0.02)
      expect((2 * falta) / carga).toBeLessThanOrEqual(0.1)
    })

  it('si ningún disco común sirve, dice entre qué pesos buscar', () => {
    const p = proponer(solaBarra(4), ocho(solaBarra(4)), hoy)
    expect(p.discoQueFalta).toBeNull()
    expect(p.motivo).toContain('entre 0.04 y 0.2 kg')
  })

  it('dice cuánto cambia la carga, y nada si decide el entrenador', () => {
    expect(propuesta(listo).datos.cambioPorcentual).toBeCloseTo(4.1667, 3)
    expect(propuesta(con(vacio, '2026-03-09', [8], true)).datos.cambioPorcentual).toBeNull()
  })

  it('cuenta la sesión de hoy', () => {
    expect(propuesta(con(vacio, hoy, [8, 8, 8]))).toMatchObject({ accion: 'SUBIR', datos: { diasSinSesion: 0 }, aviso: null })
  })

  it('con series de menos dice cuántas se hicieron, y las de más no cuentan', () => {
    expect(propuesta(con(vacio, '2026-03-09', [8, 8])).motivo).toContain('hizo 2 de 3 series (8-8)')
    expect(propuesta(con(vacio, '2026-03-09', [8, 8, 8, 2]))).toMatchObject({ accion: 'SUBIR' })
  })

  it('desde 37 repeticiones avisa que Brzycki no se calcula', () => {
    expect(estimar1RM(100, 36).avisos).toHaveLength(1)
    expect(estimar1RM(100, 37).avisos.join(' ')).toContain('Brzycki no se calcula')
  })
})

describe('juntar', () => {
  it('la sesión de hoy del alumno entra sin aviso', () => {
    const r = juntar(vacio, con(vacio, hoy, [8, 8, 8]), 'alumno', hoy)
    expect(r.archivo!.sesiones).toHaveLength(1)
    expect(r.avisos).toEqual([])
  })

  it('ordena las decisiones por número y dice qué plan quedó', () => {
    const dos = poner(poner(listo, 65), 60)
    const r = juntar(aprobado, dos, 'entrenador', hoy, 'recibido')
    expect(r.archivo!.decisiones.map((d) => d.numero)).toEqual([1, 1, 2])
    expect(r.avisos).toContain('Quedó el plan del archivo.')
    expect(juntar(aprobado, dos, 'entrenador', hoy, 'propio').avisos).toContain('Quedó el plan que ya tenías.')
  })

  it('dos equipos que decidieron la misma carga quedan iguales, lo junte quien lo junte', () => {
    const otro = cambiarPlan(poner(listo, 62.5), {})
    const [a, b] = [juntar(aprobado, otro, 'entrenador', hoy).archivo!, juntar(otro, aprobado, 'entrenador', hoy).archivo!]
    expect(a.decisiones.map((d) => d.tipo)).toEqual(['APROBADA', 'CORREGIDA'])
    expect(b.decisiones).toEqual(a.decisiones)
    expect([a.plan.revision, b.plan.revision]).toEqual([3, 3])
  })

  it('pide una fecha de hoy que exista', () => {
    expect(() => juntar(vacio, vacio, 'alumno', '2026-02-30')).toThrow('Fecha de hoy')
  })

  it('un plan sin ejercicios pero con historial no se reemplaza sin preguntar', () => {
    expect(hayAlgoPropio(cambiarPlan(listo, { ejercicios: [] }), false)).toBe(true)
  })
})

describe('lo guardado en el equipo', () => {
  const CLAVE = 'un-disco-mas:archivo'
  const equipo = (inicial: [string, string][] = []) => {
    const datos = new Map(inicial)
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => { datos.set(k, v) },
      removeItem: (k: string) => { datos.delete(k) },
    })
  }

  it('sin nada guardado, o sin permiso para leer, abre el ejemplo', () => {
    equipo()
    expect(cargar(hoy).archivo?.ejemplo).toBe(true)
    vi.stubGlobal('localStorage', { getItem: bloqueado })
    expect(cargar(hoy).archivo?.ejemplo).toBe(true)
  })

  it('guarda, abre lo mismo y deja de estar intacto hasta que se olvida', () => {
    equipo()
    expect(intacto()).toBe(true)
    guardar(aprobado)
    expect([intacto(), cargar(hoy)]).toEqual([false, { archivo: aprobado, danado: null }])
    olvidar()
    expect(intacto()).toBe(true)
  })

  it('si lo guardado está dañado, lo devuelve tal cual con el motivo', () => {
    equipo([[CLAVE, '{roto']])
    expect(cargar(hoy)).toMatchObject({ archivo: null, danado: { texto: '{roto', motivo: expect.stringContaining('dañado') } })
  })

  it('solo atiende a otra pestaña si cambió el plan o se borró todo', () => {
    const cambio = (key: string | null) => vieneDeOtraPestana({ key } as StorageEvent)
    expect([CLAVE, null, 'un-disco-mas:vista'].map(cambio)).toEqual([true, true, false])
  })
})

describe('lo que la persona ve', () => {
  it('con dolor no hay botón de aprobar', () => {
    const a = con(vacio, '2026-03-09', [8, 8, 8], true)
    const html = renderToStaticMarkup(createElement(Entrenador, {
      archivo: a, ejercicio: ejercicio(), propuesta: propuesta(a), decision: null, hoy, cambiar: nada,
    }))
    expect(html).toContain('Sin carga')
    expect(html).toContain(AVISO_DOLOR)
    expect(html).not.toContain('Aprobar')
  })

  it('el historial va del más nuevo al más viejo y el 1RM no usa sesiones futuras', () => {
    const a = con(con(con(vacio, '2026-03-05', [6, 6, 6], true), '2026-03-09', [8, 8, 8]), '2026-03-20', [20])
    const html = renderToStaticMarkup(createElement(Historial, { archivo: a, ejercicio: ejercicio(), hoy }))
    expect([...html.matchAll(/<span>([\d-]+)(<em> dolor<\/em>)?<\/span><\/li>/g)].map((m) => m[1] + (m[2] ? ' dolor' : '')))
      .toEqual(['20', '8-8-8', '6-6-6 dolor'])
    expect(html).toContain('60 kg × 8 ')
  })
})

describe('publicación', () => {
  it('la política solo deja cargar lo propio, sin nada en línea', () => {
    const [meta] = (publicacion().transformIndexHtml as unknown as () => { attrs: { content: string } }[])()
    expect(meta!.attrs.content).toContain("default-src 'self'")
    expect(meta!.attrs.content).not.toMatch(/unsafe|https?:|\*/)
  })

  it('al activarse borra solo sus copias viejas, y lo que no tiene lo pide a la red', async () => {
    const oyentes: Record<string, (e: unknown) => void> = {}
    const borradas: string[] = []
    const caches = {
      open: async () => ({ match: async () => undefined }),
      keys: async () => ['un-disco-mas-v1', 'un-disco-mas-v2', 'otra-app'],
      delete: async (c: string) => borradas.push(c),
    }
    const self = {
      addEventListener: (n: string, f: (e: unknown) => void) => { oyentes[n] = f },
      clients: { claim: async () => {} },
      registration: { scope: 'https://x.test/un-disco-mas/' },
    }
    new Function('self', 'caches', 'fetch', serviceWorker([], 'v2'))(self, caches, async () => 'red')
    let listoYa: unknown
    oyentes.activate!({ waitUntil: (p: unknown) => { listoYa = p } })
    await listoYa
    expect(borradas).toEqual(['un-disco-mas-v1'])
    const pedir = async (method: string, url: string) => {
      let respuesta: unknown = 'no la atiende'
      oyentes.fetch!({ request: { method, mode: 'cors', url }, respondWith: (p: unknown) => { respuesta = p } })
      return respuesta
    }
    expect(await pedir('GET', 'https://x.test/un-disco-mas/nuevo.js')).toBe('red')
    expect(await pedir('POST', 'https://x.test/un-disco-mas/nuevo.js')).toBe('no la atiende')
    expect(await pedir('GET', 'https://x.test/otra/a.js')).toBe('no la atiende')
  })
})
