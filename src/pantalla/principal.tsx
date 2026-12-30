import '@fontsource-variable/archivo/wght.css'
import { StrictMode, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  armar, decisionVigente, escribirArchivo, juntar, leerArchivo, nuevoArchivo, num, proponerEnPlan,
  type Archivo, type Propuesta,
} from '../nucleo'
import { Alumno } from './Alumno'
import { Barra } from './Barra'
import { Historial, Porque } from './Detalle'
import { faltan } from './discos'
import { fechaLocal } from './ejemplo'
import { Entrenador } from './Entrenador'
import './estilos.css'
import { archivoDeEjemplo, cargar, descargar, guardar, intacto, olvidar } from './guardado'
import { Plan } from './Plan'

type Vista = 'entrenador' | 'alumno'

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
  const [vista, setVista] = useState<Vista>('entrenador')
  const [elegido, setElegido] = useState(inicial.plan.ejercicios[0]?.id ?? '')
  const [abierta, setAbierta] = useState(false)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const entrada = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const mirar = () => setHoy(fechaLocal(new Date()))
    document.addEventListener('visibilitychange', mirar)
    return () => document.removeEventListener('visibilitychange', mirar)
  }, [])

  const cambiar = (nuevo: Archivo, texto: string, ejercicioId?: string) => {
    setArchivo(nuevo)
    setAviso(texto)
    if (ejercicioId) setElegido(ejercicioId)
    try {
      guardar(nuevo)
      setError('')
    } catch (e) {
      setError(`No se pudo guardar en este equipo (${(e as Error).message}). Exporta tu archivo ahora.`)
    }
  }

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
  const decision = ejercicio ? decisionVigente(archivo, ejercicio.id) : null
  const puestos = ejercicio ? armar(ejercicio.cargaActual, ejercicio.barra, ejercicio.discos) : []
  const porRevisar = vista === 'entrenador' && !decision ? (propuesta?.discosPorLado ?? null) : null
  const entran = porRevisar ? faltan(puestos, porRevisar) : []
  const salen = porRevisar ? faltan(porRevisar, puestos) : []

  const importar = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichero = e.target.files?.[0]
    e.target.value = ''
    if (!fichero) return
    try {
      if (fichero.size > 5_000_000) throw new Error('archivo: pesa demasiado para ser de Un disco más')
      const llega = leerArchivo(await fichero.text())
      const mismo = llega.plan.id === archivo.plan.id && !intacto()
      if (llega.plan.id !== archivo.plan.id && !archivo.ejemplo && ejercicios.length > 0
        && !window.confirm(`Vas a cambiar «${archivo.plan.nombre}» por «${llega.plan.nombre}». Si no exportaste el actual, se pierde. ¿Seguir?`)) return
      cambiar(mismo ? juntar(archivo, llega) : llega, mismo ? 'Archivo juntado, sin duplicar sesiones.' : `Abierto: ${llega.plan.nombre}.`)
    } catch (err) {
      setAviso('')
      setError((err as Error).message)
    }
  }

  const empezar = () => {
    if (!archivo.ejemplo && !window.confirm('Vas a empezar un plan vacío. Exporta antes el actual. ¿Seguir?')) return
    cambiar(nuevoArchivo(`plan-${Date.now().toString(36)}`, 'Mi plan'), 'Plan vacío: agrega el primer ejercicio.')
  }

  const reiniciar = () => {
    if (!archivo.ejemplo && !window.confirm('Se reemplaza tu plan por el ejemplo. ¿Seguir?')) return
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
            <button type="button" key={v} aria-pressed={vista === v} onClick={() => { setVista(v); setAviso('') }}>
              {v === 'entrenador' ? 'Entrenador' : 'Alumno'}
            </button>
          ))}
        </div>
      </header>
      <main>
        <div className={`escenario ${vista}`}>
          <h1>{vista === 'entrenador' ? '¿Cuánto le pongo hoy?' : 'Hoy te toca esto'}</h1>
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
                  ? decisionVigente(archivo, e.id) !== null
                  : archivo.sesiones.some((s) => s.ejercicioId === e.id && s.fecha === hoy)
                return (
                  <button type="button" key={e.id} aria-current={e.id === ejercicio?.id ? 'true' : undefined}
                    onClick={(ev) => {
                      setElegido(e.id)
                      setAviso('')
                      ev.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                    }}>
                    {e.nombre}{listo && <span aria-label={vista === 'entrenador' ? 'decidido' : 'anotado hoy'}> ✓</span>}
                  </button>
                )
              })}
            </nav>
          )}
          <p className="aviso" role="status">{aviso}</p>
          {error && <p className="alerta" role="alert">{error}</p>}
          {fallo && <p className="alerta" role="alert">{fallo}</p>}
          {ejercicio && propuesta && (vista === 'entrenador' ? (
            <Entrenador key={ejercicio.id} archivo={archivo} ejercicio={ejercicio} propuesta={propuesta} decision={decision}
              hoy={hoy} cambiar={cambiar} />
          ) : (
            <Alumno key={`${archivo.plan.id}-${ejercicio.id}-${ejercicio.cargaActual}-${hoy}`} archivo={archivo} ejercicio={ejercicio} hoy={hoy} cambiar={cambiar} />
          ))}
          {ejercicio && vista === 'entrenador' && propuesta && !decision && <Porque propuesta={propuesta} />}
          {ejercicio && <Historial archivo={archivo} ejercicio={ejercicio} />}
          {vista === 'entrenador' && (
            <details open={ejercicios.length === 0}>
              <summary>Plan</summary>
              <Plan archivo={archivo} ejercicio={ejercicio} cambiar={cambiar} />
            </details>
          )}
          <section aria-labelledby="t-archivos">
            <h2 id="t-archivos">{vista === 'entrenador' ? 'Pásalo a tu alumno' : 'Devuélvelo a tu entrenador'}</h2>
            <p>El archivo viaja por donde tú quieras. Nada sale de este equipo solo.</p>
            <div className="fila">
              <button type="button" onClick={() => {
                descargar(`un-disco-mas-${hoy}.json`, escribirArchivo(archivo))
                setAviso('Archivo exportado.')
              }}>Exportar archivo</button>
              <button type="button" onClick={() => entrada.current?.click()}>Importar archivo</button>
              <input ref={entrada} type="file" accept=".json,application/json" onChange={importar} hidden />
              {vista === 'entrenador' && <button type="button" onClick={empezar}>Empezar mi plan</button>}
              <button type="button" onClick={reiniciar}>Volver al ejemplo</button>
            </div>
          </section>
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
