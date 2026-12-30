import { useRef, useState } from 'react'
import { enPalabras } from './texto'
import {
  aprobar, cargasPosibles, corregir, num,
  type Archivo, type Decision, type Ejercicio, type Propuesta,
} from '../nucleo'

export const ACCION: Record<Propuesta['accion'], string> = {
  SUBIR: 'Sube',
  REPETIR: 'Repite',
  SUMAR_REPETICIONES: 'Suma repeticiones',
  BAJAR: 'Baja',
  DECIDE_EL_ENTRENADOR: 'Decides tú',
}

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio
  propuesta: Propuesta
  decision: Decision | null
  hoy: string
  cambiar: (archivo: Archivo, aviso: string) => void
}

export function Entrenador({ archivo, ejercicio, propuesta, decision, hoy, cambiar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [carga, setCarga] = useState(ejercicio.cargaActual)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const vale = decision ? decision.carga : propuesta.carga

  const intentar = (hacer: () => Archivo, aviso: string) => {
    try {
      cambiar(hacer(), aviso)
      dialogo.current?.close()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const abrir = () => {
    setCarga(vale ?? ejercicio.cargaActual)
    setMotivo('')
    setError('')
    dialogo.current?.showModal()
  }

  return (
    <>
      <section className="ficha" aria-labelledby="titulo-propuesta">
        <h2 id="titulo-propuesta">
          <span className={`sello ${decision ? 'hecho' : propuesta.accion}`}>
            {decision ? (decision.tipo === 'APROBADA' ? 'Aprobada' : 'Corregida') : ACCION[propuesta.accion]}
          </span>
          <span className="kilos">{vale === null ? 'Sin carga' : <>{num(vale)} <small>kg</small></>}</span>
        </h2>
        <p>{decision?.motivoCorreccion ?? enPalabras(decision ? decision.motivoPropuesta : propuesta.motivo)}</p>
        {propuesta.aviso && <p className="alerta" role="alert">{enPalabras(propuesta.aviso)}</p>}
      </section>
      <div className="acciones">
        {!decision && propuesta.carga !== null && (
          <button type="button" className="principal" onClick={() => intentar(
            () => aprobar(archivo, propuesta, hoy), `Aprobada: ${num(propuesta.carga!)} kg en ${ejercicio.nombre}.`)}>
            Aprobar {num(propuesta.carga)} kg
          </button>
        )}
        <button type="button" className={!decision && propuesta.carga === null ? 'principal' : ''} onClick={abrir}>
          {!decision && propuesta.carga === null ? 'Decidir la carga' : 'Corregir'}
        </button>
      </div>
      {error && !dialogo.current?.open && <p className="alerta" role="alert">{error}</p>}
      <dialog ref={dialogo} aria-labelledby="titulo-corregir">
        <form onSubmit={(e) => {
          e.preventDefault()
          intentar(() => corregir(archivo, propuesta, hoy, carga, motivo), `Queda en ${num(carga)} kg.`)
        }}>
          <h2 id="titulo-corregir">Tu carga para {ejercicio.nombre}</h2>
          <label>Carga (solo las que se pueden armar)
            <select value={carga} onChange={(e) => setCarga(Number(e.target.value))}>
              {cargasPosibles(ejercicio.barra, ejercicio.discos).map((c) => <option key={c} value={c}>{num(c)} kg</option>)}
            </select>
          </label>
          <label>Motivo
            <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} rows={3} />
          </label>
          {error && <p className="alerta" role="alert">{error}</p>}
          <div className="fila">
            <button type="submit" className="principal">Guardar mi carga</button>
            <button type="button" onClick={() => dialogo.current?.close()}>Cancelar</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
