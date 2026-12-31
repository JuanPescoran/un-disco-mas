import { useState } from 'react'
import { aRepeticiones, desdeSesion, leerBorrador, type Borrador } from './borrador'
import { enPalabras } from './texto'
import { AVISO_DOLOR, cargasPosibles, num, registrarSesion, type Archivo, type Ejercicio } from '../nucleo'

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio
  aviso: string | null
  hoy: string
  cambiar: (archivo: Archivo, aviso: string) => void
}

const clave = (plan: string, ejercicio: string) => `un-disco-mas:borrador:${plan}:${ejercicio}`

function guardado(llave: string): string | null {
  try {
    return localStorage.getItem(llave)
  } catch {
    return null
  }
}

export function Alumno({ archivo, ejercicio, aviso, hoy, cambiar }: Props) {
  const llave = clave(archivo.plan.id, ejercicio.id)
  const [borrador, setBorrador] = useState(() => leerBorrador(guardado(llave), hoy, ejercicio.cargaActual))
  const [elegida, setElegida] = useState<number | null>(null)
  const [otra, setOtra] = useState('')
  const [error, setError] = useState('')
  const hecha = archivo.sesiones.filter((s) => s.ejercicioId === ejercicio.id && s.fecha === hoy)
    .sort((a, b) => a.version - b.version).at(-1)
  const [repetir, setRepetir] = useState(false)
  const { dolor } = borrador
  const cargas = [...new Set([...cargasPosibles(ejercicio.barra, ejercicio.discos), borrador.carga])].sort((a, b) => a - b)
  const numero = borrador.repeticiones.length + 1
  const completa = borrador.repeticiones.length >= ejercicio.series
  const sePuedeGuardar = completa || (dolor && borrador.repeticiones.length > 0)
  const desde = Math.max(0, ejercicio.repeticionesMinimas - 2)
  const hasta = Math.min(100, ejercicio.repeticionesMaximas + 1)

  const anotarBorrador = (b: Borrador) => {
    setBorrador(b)
    try {
      localStorage.setItem(llave, JSON.stringify(b))
    } catch (e) {
      console.warn(e)
    }
  }

  const elegir = (repeticiones: number | null, escrito = '') => {
    setElegida(repeticiones)
    setOtra(escrito)
  }

  const guardarSesion = (repeticiones: number[]) => {
    try {
      const sesiones = registrarSesion(archivo.sesiones, ejercicio, { fecha: hoy, carga: borrador.carga, repeticiones, dolor })
      localStorage.removeItem(llave)
      setRepetir(false)
      setBorrador(leerBorrador(null, hoy, ejercicio.cargaActual))
      setError('')
      cambiar({ ...archivo, sesiones }, `Sesión de ${ejercicio.nombre} guardada: ${repeticiones.join('-')}.`)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const anotar = () => {
    const repeticiones = elegida === null ? borrador.repeticiones : [...borrador.repeticiones, elegida]
    elegir(null)
    anotarBorrador({ ...borrador, repeticiones })
    if (elegida === null || (dolor && !hecha) || repeticiones.length >= ejercicio.series) guardarSesion(repeticiones)
  }

  if (hecha && !repetir) {
    return (
      <>
        <section className="ficha">
          <h2><span className="sello hecho">Anotada</span><span className="kilos">{hecha.repeticiones.join('-')}</span></h2>
          <p>Hoy hiciste {ejercicio.nombre} con {num(hecha.carga)} kg.</p>
          {aviso && <p className="alerta" role="alert">{enPalabras(aviso)}</p>}
        </section>
        <div className="acciones">
          <button type="button" onClick={() => { setBorrador(desdeSesion(hecha)); setRepetir(true) }}>Corregir lo de hoy</button>
        </div>
      </>
    )
  }

  return (
    <>
      <section className="ficha">
        <h2>
          <span className="kilos">{num(ejercicio.cargaActual)} <small>kg</small></span>
          <span className="meta">{ejercicio.series} series de {ejercicio.repeticionesMinimas} a {ejercicio.repeticionesMaximas}</span>
        </h2>
        <ol className="series" aria-label="Series anotadas">
          {Array.from({ length: Math.max(ejercicio.series, borrador.repeticiones.length) }, (_, i) => (
            <li key={i} className={i === numero - 1 ? 'toca' : ''}>
              <span className="solo-lector">Serie {i + 1}: </span>{borrador.repeticiones[i] ?? <span aria-label="sin anotar">·</span>}
            </li>
          ))}
        </ol>
        {!completa && (
          <fieldset className="repeticiones">
            <legend>Repeticiones de la serie {numero}</legend>
            {Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((n) => (
              <button type="button" key={n} aria-pressed={elegida === n} onClick={() => elegir(n)}>{n}</button>
            ))}
            <label className="otra">Otra
              <input type="number" inputMode="numeric" min={0} max={100} value={otra}
                onChange={(e) => elegir(aRepeticiones(e.target.value), e.target.value)} />
            </label>
          </fieldset>
        )}
        <label className="casilla">
          <input type="checkbox" checked={dolor} onChange={(e) => anotarBorrador({ ...borrador, dolor: e.target.checked })} /> Me dolió
        </label>
        {(dolor || aviso) && <p className="alerta" role="alert">{dolor ? AVISO_DOLOR : enPalabras(aviso!)}</p>}
        <label className="linea">Usé
          <select value={borrador.carga} onChange={(e) => anotarBorrador({ ...borrador, carga: Number(e.target.value) })}>
            {cargas.map((c) => <option key={c} value={c}>{num(c)} kg</option>)}
          </select>
        </label>
        {borrador.repeticiones.length > 0 && (
          <p className="fila">
            <button type="button" onClick={() => anotarBorrador({ ...borrador, repeticiones: borrador.repeticiones.slice(0, -1) })}>
              Borrar la última
            </button>
            {!completa && <button type="button" onClick={() => guardarSesion(borrador.repeticiones)}>Terminar con menos series</button>}
          </p>
        )}
        {error && <p className="alerta" role="alert">{error}</p>}
      </section>
      <div className="acciones">
        <button type="button" className="principal" onClick={anotar}
          disabled={elegida === null && !sePuedeGuardar}>
          {elegida !== null ? `Anotar serie ${numero}: ${elegida}`
            : completa ? 'Guardar sesión' : sePuedeGuardar ? 'Guardar y parar' : 'Toca cuántas hiciste'}
        </button>
      </div>
    </>
  )
}
