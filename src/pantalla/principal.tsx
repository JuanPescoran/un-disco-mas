import '@fontsource-variable/archivo/wght.css'
import { StrictMode, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  armar, decisionVigente, escribirArchivo, leerArchivo, nuevoArchivo, num, proponerEnPlan,
  type Archivo, type Plan as PlanDatos, type Propuesta,
} from '../nucleo'
import { Alumno } from './Alumno'
import { Barra } from './Barra'
import { Cruce } from './Cruce'
import { Historial, Porque } from './Detalle'
import { faltan } from './discos'
import { fechaLocal } from './ejemplo'
import { Entrenador } from './Entrenador'
import './estilos.css'
import { hayAlgoPropio, quienEnvia, recibir, type Vista } from './importar'
import { archivoDeEjemplo, cargar, descargar, guardar, intacto, olvidar, recordado, recordar, vieneDeOtraPestana } from './guardado'
import { DatosDelPlan, Plan } from './Plan'
import { enPalabras, nombreDeArchivo } from './texto'

const VISTA = 'un-disco-mas:vista'

function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true">
      <path fillRule="evenodd" d="M32 1a31 31 0 1 1 0 62 31 31 0 0 1 0-62Zm0 6a25 25 0 1 0 0 50 25 25 0 0 0 0-50Zm0 3a22 22 0 1 1 0 44 22 22 0 0 1 0-44Zm-5 7v10H17v10h10v10h10V37h10V27H37V17Z" />
    </svg>
  )
}

function sumar(lado: number[]): string {
  return lado.length ? `${lado.map((p) => num(p)).join(' + ')} kg` : 'nada'
}

function Aplicacion({ inicial }: { inicial: Archivo }) {
  const [hoy, setHoy] = useState(() => fechaLocal(new Date()))
  const [archivo, setArchivo] = useState(inicial)
  const [vista, setVista] = useState<Vista>(() => (recordado(VISTA) === 'alumno' ? 'alumno' : 'entrenador'))
  const [elegido, setElegido] = useState(inicial.plan.ejercicios[0]?.id ?? '')
  const [abierta, setAbierta] = useState(false)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [avisos, setAvisos] = useState<string[]>([])
  const [cruce, setCruce] = useState<{ llega: Archivo; propio: PlanDatos; recibido: PlanDatos } | null>(null)
  const entrada = useRef<HTMLInputElement>(null)
  const otroEquipo = useRef(false)

  useEffect(() => {
    const mirar = () => setHoy(fechaLocal(new Date()))
    const releer = (e: StorageEvent) => {
      const otro = vieneDeOtraPestana(e) && cargar(fechaLocal(new Date())).archivo
      if (!otro) return
      setArchivo(otro)
      setCruce(null)
      setAvisos([])
      setAviso('Al día con lo que se guardó en otra pestaña.')
    }
    document.addEventListener('visibilitychange', mirar)
    window.addEventListener('storage', releer)
    return () => {
      document.removeEventListener('visibilitychange', mirar)
      window.removeEventListener('storage', releer)
    }
  }, [])

  const cambiar = (nuevo: Archivo, texto: string, ejercicioId?: string) => {
    setArchivo(nuevo)
    setAviso(texto)
    setAvisos([])
    if (ejercicioId) setElegido(ejercicioId)
    try {
      guardar(nuevo)
      setError('')
    } catch (e) {
      setError('No se pudo guardar en este equipo. Exporta tu archivo ahora para no perderlo.')
      console.warn(e)
    }
  }

  const sinTocar = () => archivo.ejemplo && intacto()
  const ejercicios = archivo.plan.ejercicios
  const ejercicio = ejercicios.find((e) => e.id === elegido) ?? ejercicios[0] ?? null

  let propuesta: Propuesta | null = null
  let fallo = ''
  if (ejercicio) {
    try {
      propuesta = proponerEnPlan(archivo, ejercicio.id, hoy)
    } catch (e) {
      fallo = (e as Error).message
    }
  }
  const decision = ejercicio ? decisionVigente(archivo, ejercicio.id, hoy) : null
  const puestos = ejercicio ? armar(ejercicio.cargaActual, ejercicio.barra, ejercicio.discos) : []
  const porRevisar = vista === 'entrenador' && !decision ? (propuesta?.discosPorLado ?? null) : null
  const entran = porRevisar ? faltan(puestos, porRevisar) : []
  const salen = porRevisar ? faltan(porRevisar, puestos) : []

  const aplicar = (llega: Archivo, elegir?: 'propio' | 'recibido') => {
    try {
      const de = quienEnvia(vista, otroEquipo.current)
      const r = recibir(archivo, llega, { de, hoy, intacto: sinTocar(), ...(elegir && { elegir }) })
      setCruce(null)
      if (r.tipo === 'conflicto') {
        setCruce({ llega, propio: r.propio, recibido: r.recibido })
      } else if (r.tipo === 'reemplazo') {
        if (!window.confirm(`Vas a cambiar «${archivo.plan.nombre}» por «${llega.plan.nombre}». Si no exportaste el actual, se pierde. ¿Seguir?`)) return
        cambiar(llega, `Abierto: ${llega.plan.nombre}.`)
      } else {
        cambiar(r.archivo, r.archivo === llega ? `Abierto: ${llega.plan.nombre}.` : 'Archivo recibido.')
        setAvisos(r.avisos)
      }
    } catch (err) {
      setCruce(null)
      setAviso('')
      setAvisos([])
      setError((err as Error).message)
    }
  }

  const importar = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichero = e.target.files?.[0]
    e.target.value = ''
    if (!fichero) return
    setError('')
    try {
      if (fichero.size > 5_000_000) throw new Error('Este archivo pesa demasiado para ser de Un disco más.')
      aplicar(leerArchivo(await fichero.text()))
    } catch (err) {
      setAviso('')
      setAvisos([])
      setError((err as Error).message)
    }
  }

  const pedirArchivo = (deOtroEquipo: boolean) => {
    otroEquipo.current = deOtroEquipo
    entrada.current?.click()
  }

  const empezar = () => {
    if (hayAlgoPropio(archivo, sinTocar()) && !window.confirm('Vas a empezar un plan vacío. Exporta antes el actual. ¿Seguir?')) return
    cambiar(nuevoArchivo(`plan-${Date.now().toString(36)}`, 'Mi plan'), 'Plan vacío: agrega el primer ejercicio.')
  }

  const reiniciar = () => {
    if (hayAlgoPropio(archivo, sinTocar()) && !window.confirm('Se reemplaza tu plan por el ejemplo. ¿Seguir?')) return
    olvidar()
    const nuevo = archivoDeEjemplo(hoy)
    setArchivo(nuevo)
    setElegido(nuevo.plan.ejercicios[0]!.id)
    setAviso('Ejemplo cargado de nuevo.')
    setError('')
  }

  return (
    <>
      <header>
        <p className="marca"><Logo /> Un disco más</p>
        <div className="vistas" role="group" aria-label="Vista">
          {(['entrenador', 'alumno'] as const).map((v) => (
            <button type="button" key={v} aria-pressed={vista === v} onClick={() => { setVista(v); recordar(VISTA, v); setAviso(''); setAvisos([]) }}>
              {v === 'entrenador' ? 'Entrenador' : 'Alumno'}
            </button>
          ))}
        </div>
      </header>
      <main>
        <div className={`escenario ${vista}`}>
          <h1>{vista === 'entrenador' ? '¿Cuánto le pongo hoy?' : 'Hoy te toca esto'}
            {!archivo.ejemplo && <small>{archivo.plan.nombre}</small>}</h1>
          {ejercicio ? (
            <>
              <Barra ejercicio={ejercicio.id} puestos={puestos} fantasmas={entran} abierta={abierta}
                alTocar={() => setAbierta(!abierta)}
                descripcion={`${ejercicio.nombre}: ${num(ejercicio.cargaActual)} kg. En cada lado ${sumar(puestos)}.`} />
              <p className="lados">
                {abierta || (!entran.length && !salen.length) ? (
                  <>Cada lado <strong>{sumar(puestos)}</strong> · barra {num(ejercicio.barra)}</>
                ) : (
                  <>{entran.length > 0 && <>Entra <strong>{sumar(entran)}</strong> </>}
                    {salen.length > 0 && <>Sale <strong>{sumar(salen)}</strong> </>}por lado</>
                )}
              </p>
            </>
          ) : <p className="vacio">La barra está vacía. Agrega un ejercicio en «Plan» o importa un archivo.</p>}
        </div>
        <div className="mesa">
          {archivo.ejemplo && <p className="ejemplo">Ejemplo inventado, con fechas corridas a hoy.</p>}
          {ejercicios.length > 0 && (
            <nav aria-label="Ejercicios">
              {ejercicios.map((e) => {
                const listo = vista === 'entrenador'
                  ? decisionVigente(archivo, e.id, hoy) !== null
                  : archivo.sesiones.some((s) => s.ejercicioId === e.id && s.fecha === hoy)
                return (
                  <button type="button" key={e.id} aria-current={e.id === ejercicio?.id ? 'true' : undefined}
                    onClick={(ev) => {
                      setElegido(e.id)
                      setAviso('')
                      setAvisos([])
                      ev.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                    }}>
                    {e.nombre}{listo && <span aria-label={vista === 'entrenador' ? 'decidido' : 'anotado hoy'}> ✓</span>}
                  </button>
                )
              })}
            </nav>
          )}
          <div className="aviso" role="status">
            {aviso && <p>{aviso}</p>}
            {avisos.length > 0 && <ul>{avisos.map((a) => <li key={a}>{enPalabras(a)}</li>)}</ul>}
          </div>
          {error && <p className="alerta" role="alert">{error}</p>}
          {fallo && <p className="alerta" role="alert">{fallo}</p>}
          {ejercicio && propuesta && (vista === 'entrenador' ? (
            <Entrenador key={ejercicio.id} archivo={archivo} ejercicio={ejercicio} propuesta={propuesta} decision={decision}
              hoy={hoy} cambiar={cambiar} />
          ) : (
            <Alumno key={`${archivo.plan.id}-${ejercicio.id}-${ejercicio.cargaActual}-${hoy}`} archivo={archivo} ejercicio={ejercicio}
              aviso={propuesta.aviso} hoy={hoy} cambiar={cambiar} />
          ))}
          {ejercicio && vista === 'entrenador' && propuesta && <Porque propuesta={propuesta} decidida={decision !== null} />}
          {ejercicio && <Historial archivo={archivo} ejercicio={ejercicio} hoy={hoy} />}
          {vista === 'entrenador' && (
            <details open={ejercicios.length === 0}>
              <summary>Plan</summary>
              <Plan archivo={archivo} ejercicio={ejercicio} cambiar={cambiar} />
              <DatosDelPlan key={JSON.stringify([archivo.plan.id, archivo.plan.nombre, archivo.plan.umbrales])}
                archivo={archivo} cambiar={cambiar} />
            </details>
          )}
          <section aria-labelledby="t-archivos">
            <h2 id="t-archivos">{vista === 'entrenador' ? 'Pásalo a tu alumno' : 'Devuélvelo a tu entrenador'}</h2>
            <p>El archivo viaja por donde tú quieras. Nada sale de este equipo solo.</p>
            <div className="fila">
              <button type="button" onClick={() => {
                descargar(nombreDeArchivo(archivo.plan.nombre, hoy), escribirArchivo(archivo))
                setAviso('Archivo exportado.')
              }}>Exportar archivo</button>
              <button type="button" onClick={() => pedirArchivo(false)}>
                {vista === 'entrenador' ? 'Importar lo de mi alumno' : 'Importar lo de mi entrenador'}
              </button>
              {vista === 'entrenador' && (
                <button type="button" onClick={() => pedirArchivo(true)}>Importar de mi otro equipo</button>
              )}
              <input ref={entrada} type="file" accept=".json,application/json" onChange={importar} hidden />
              {vista === 'entrenador' && <button type="button" onClick={empezar}>Empezar mi plan</button>}
              <button type="button" onClick={reiniciar}>Volver al ejemplo</button>
            </div>
          </section>
          {cruce && (
            <Cruce propio={cruce.propio} recibido={cruce.recibido} elegir={(cual) => aplicar(cruce.llega, cual)}
              cancelar={() => setCruce(null)} />
          )}
          <p className="pie">No es consejo médico.</p>
        </div>
      </main>
    </>
  )
}

function Inicio() {
  const [estado, setEstado] = useState(() => cargar(fechaLocal(new Date())))
  if (estado.archivo) return <Aplicacion inicial={estado.archivo} />
  return (
    <main className="roto">
      <h1>No se pudo abrir lo guardado</h1>
      <p className="alerta" role="alert">{estado.danado.motivo}</p>
      <p>Descarga la copia antes de empezar de nuevo.</p>
      <div className="fila">
        <button type="button" className="principal" onClick={() => descargar('un-disco-mas-danado.json', estado.danado.texto)}>Descargar copia</button>
        <button type="button" onClick={() => { olvidar(); setEstado(cargar(fechaLocal(new Date()))) }}>Empezar con el ejemplo</button>
      </div>
    </main>
  )
}

createRoot(document.getElementById('raiz')!).render(<StrictMode><Inicio /></StrictMode>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js')
