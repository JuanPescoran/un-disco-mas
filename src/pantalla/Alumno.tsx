import { useState } from 'react'
import { enPalabras } from './texto'
import { AVISO_DOLOR, cargasPosibles, num, registrarSesion, type Archivo, type Ejercicio } from '../nucleo'

interface Borrador {
  fecha: string
  carga: number
  repeticiones: number[]
}

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio
  aviso: string | null
  hoy: string
  cambiar: (archivo: Archivo, aviso: string) => void
}

const clave = (plan: string, ejercicio: string) => `un-disco-mas:borrador:${plan}:${ejercicio}`

function leerBorrador(llave: string, hoy: string, carga: number): Borrador {
  try {
    const b = JSON.parse(localStorage.getItem(llave) ?? 'null') as Borrador | null
    if (b?.fecha === hoy && Array.isArray(b.repeticiones) && typeof b.carga === 'number') return b
  } catch { /* un borrador ilegible se descarta */ }
  return { fecha: hoy, carga, repeticiones: [] }
}

export function Alumno({ archivo, ejercicio, aviso, hoy, cambiar }: Props) {
  const llave = clave(archivo.plan.id, ejercicio.id)
  const [borrador, setBorrador] = useState(() => leerBorrador(llave, hoy, ejercicio.cargaActual))
  const [elegida, setElegida] = useState<number | null>(null)
  const [dolor, setDolor] = useState(false)
  const [error, setError] = useState('')
  const hecha = archivo.sesiones.filter((s) => s.ejercicioId === ejercicio.id && s.fecha === hoy)
    .sort((a, b) => a.version - b.version).at(-1)
  const [repetir, setRepetir] = useState(false)
  const posibles = cargasPosibles(ejercicio.barra, ejercicio.discos)
  const numero = borrador.repeticiones.length + 1
  const desde = Math.max(0, ejercicio.repeticionesMinimas - 2)
  const hasta = Math.min(100, ejercicio.repeticionesMaximas + 1)

  const anotarBorrador = (b: Borrador) => {
    setBorrador(b)
    localStorage.setItem(llave, JSON.stringify(b))
  }

  const guardarSesion = (repeticiones: number[]) => {
    try {
      const sesiones = registrarSesion(archivo.sesiones, ejercicio, { fecha: hoy, carga: borrador.carga, repeticiones, dolor })
      localStorage.removeItem(llave)
      setRepetir(false)
      setBorrador({ fecha: hoy, carga: ejercicio.cargaActual, repeticiones: [] })
      setError('')
      cambiar({ ...archivo, sesiones }, `Sesión de ${ejercicio.nombre} guardada: ${repeticiones.join('-')}.`)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const anotar = () => {
    const repeticiones = elegida === null ? borrador.repeticiones : [...borrador.repeticiones, elegida]
    setElegida(null)
    anotarBorrador({ ...borrador, repeticiones })
    if (dolor || repeticiones.length >= ejercicio.series) guardarSesion(repeticiones)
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
          <button type="button" onClick={() => setRepetir(true)}>Corregir lo de hoy</button>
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
        <fieldset className="repeticiones">
          <legend>Repeticiones de la serie {numero}</legend>
          {Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((n) => (
            <button type="button" key={n} aria-pressed={elegida === n} onClick={() => setElegida(n)}>{n}</button>
          ))}
          <label className="otra">Otra
            <input type="number" inputMode="numeric" min={0} max={100}
              value={elegida !== null && (elegida < desde || elegida > hasta) ? elegida : ''}
              onChange={(e) => setElegida(e.target.value === '' ? null : Number(e.target.value))} />
          </label>
        </fieldset>
        <label className="casilla">
          <input type="checkbox" checked={dolor} onChange={(e) => setDolor(e.target.checked)} /> Me dolió
        </label>
        {(dolor || aviso) && <p className="alerta" role="alert">{dolor ? AVISO_DOLOR : enPalabras(aviso!)}</p>}
        <label className="linea">Usé
          <select value={borrador.carga} onChange={(e) => anotarBorrador({ ...borrador, carga: Number(e.target.value) })}>
            {posibles.map((c) => <option key={c} value={c}>{num(c)} kg</option>)}
          </select>
        </label>
        {borrador.repeticiones.length > 0 && (
          <p className="fila">
            <button type="button" onClick={() => anotarBorrador({ ...borrador, repeticiones: borrador.repeticiones.slice(0, -1) })}>
              Borrar la última
            </button>
            <button type="button" onClick={() => guardarSesion(borrador.repeticiones)}>Terminar con menos series</button>
          </p>
        )}
        {error && <p className="alerta" role="alert">{error}</p>}
      </section>
      <div className="acciones">
        <button type="button" className="principal" onClick={anotar}
          disabled={elegida === null && !(dolor && borrador.repeticiones.length > 0)}>
          {elegida === null
            ? (dolor && borrador.repeticiones.length > 0 ? 'Guardar y parar' : 'Toca cuántas hiciste')
            : `Anotar serie ${numero}: ${elegida}`}
        </button>
      </div>
    </>
  )
}
