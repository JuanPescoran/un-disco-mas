import { useEffect, useRef } from 'react'
import type { Plan } from '../nucleo'
import { lineasDelPlan } from './texto'

interface Props {
  propio: Plan
  recibido: Plan
  elegir: (cual: 'propio' | 'recibido') => void
  cancelar: () => void
}

function solo(lineas: string[], otras: string[]): string[] {
  const propias = lineas.filter((l) => !otras.includes(l))
  return propias.length ? propias : ['No tiene nada que el otro no tenga.']
}

export function Cruce({ propio, recibido, elegir, cancelar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialogo.current?.showModal()
    dialogo.current?.scrollTo(0, 0)
  }, [])
  const lados = [
    { cual: 'propio', titulo: 'El que tienes aquí', boton: 'Quedarme con el mío', lineas: lineasDelPlan(propio) },
    { cual: 'recibido', titulo: 'El del archivo', boton: 'Usar el del archivo', lineas: lineasDelPlan(recibido) },
  ] as const
  return (
    <dialog ref={dialogo} aria-labelledby="titulo-cruce" onCancel={cancelar}>
      <h2 id="titulo-cruce">Los dos planes cambiaron por separado</h2>
      <p>Elige cuál queda. Abajo está solo lo que no coincide; lo demás es igual.</p>
      {lados.map(({ cual, titulo, boton, lineas }, i) => (
        <section key={cual} aria-label={titulo} className="version">
          <h3>{titulo}</h3>
          <ul>
            {solo(lineas, lados[1 - i]!.lineas).map((l) => <li key={l}>{l}</li>)}
          </ul>
          <button type="button" className="principal" onClick={() => elegir(cual)}>{boton}</button>
        </section>
      ))}
      <button type="button" onClick={cancelar}>Cancelar sin cambiar nada</button>
    </dialog>
  )
}
