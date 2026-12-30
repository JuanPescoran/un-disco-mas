import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ejemplo from '../datos/ejemplo.json'
import { num, proponerEnPlan, revisarArchivo } from '../nucleo'

const HOY_DEL_EJEMPLO = '2026-12-28'
const archivo = revisarArchivo(ejemplo)

function Propuestas() {
  return (
    <main>
      <h1>Un disco más</h1>
      <p>Datos de ejemplo, inventados. Propuestas calculadas como si hoy fuera {HOY_DEL_EJEMPLO}.</p>
      <ul>
        {archivo.plan.ejercicios.map((ejercicio) => {
          const propuesta = proponerEnPlan(archivo, ejercicio.id, HOY_DEL_EJEMPLO)
          return (
            <li key={ejercicio.id}>
              <strong>{ejercicio.nombre}</strong>: {propuesta.accion}
              {propuesta.carga === null ? '' : ` (${num(propuesta.carga)} kg)`}. {propuesta.motivo} {propuesta.aviso}
            </li>
          )
        })}
      </ul>
    </main>
  )
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Propuestas />
  </StrictMode>,
)
