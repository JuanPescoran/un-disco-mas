import { useState, type FormEvent } from 'react'
import { cambiarPlan, num, type Archivo, type Ejercicio } from '../nucleo'

const PESOS = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5]

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio | null
  cambiar: (archivo: Archivo, aviso: string, ejercicioId?: string) => void
}

const aNumero = (v: FormDataEntryValue | null) => Number(String(v ?? '').trim().replace(',', '.') || Number.NaN)

export function Plan({ archivo, ejercicio, cambiar }: Props) {
  const [error, setError] = useState('')
  const lleno = archivo.plan.ejercicios
  const pesos = [...new Set([...PESOS, ...(ejercicio?.discos.map((d) => d.peso) ?? [])])].sort((a, b) => b - a)

  const intentar = (hacer: () => void) => {
    try {
      hacer()
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const guardar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
    const nuevo = boton.value === 'nuevo' || !ejercicio
    const id = nuevo ? `ejercicio-${Date.now().toString(36)}` : ejercicio.id
    const datos: Ejercicio = {
      id,
      nombre: String(f.get('nombre')).trim(),
      series: aNumero(f.get('series')),
      repeticionesMinimas: aNumero(f.get('minimo')),
      repeticionesMaximas: aNumero(f.get('maximo')),
      cargaActual: aNumero(f.get('carga')),
      barra: aNumero(f.get('barra')),
      discos: pesos.map((peso) => ({ peso, pares: Number(f.get(`disco-${peso}`)) })).filter((d) => d.pares !== 0),
    }
    intentar(() => cambiar(
      cambiarPlan(archivo, { ejercicios: nuevo ? [...lleno, datos] : lleno.map((x) => (x.id === id ? datos : x)) }),
      `Plan guardado: ${datos.nombre}.`, id))
  }

  const campo = (nombre: string, etiqueta: string, valor: string | number | undefined, decimal = false) => (
    <label>{etiqueta}
      <input name={nombre} defaultValue={typeof valor === 'number' ? num(valor) : valor} inputMode={decimal ? 'decimal' : 'numeric'} />
    </label>
  )

  return (
    <form key={`${ejercicio?.id}-${archivo.plan.revision}`} onSubmit={guardar} noValidate>
      <label>Ejercicio<input name="nombre" defaultValue={ejercicio?.nombre} maxLength={80} /></label>
      <div className="rejilla">
        {campo('series', 'Series', ejercicio?.series ?? 3)}
        {campo('minimo', 'Reps mínimas', ejercicio?.repeticionesMinimas ?? 6)}
        {campo('maximo', 'Reps máximas', ejercicio?.repeticionesMaximas ?? 8)}
        {campo('carga', 'Carga actual (kg)', ejercicio?.cargaActual ?? 20, true)}
        {campo('barra', 'Barra (kg)', ejercicio?.barra ?? 20, true)}
      </div>
      <fieldset>
        <legend>Pares de discos que hay</legend>
        <div className="rejilla discos">
          {pesos.map((peso) => (
            <label key={peso}>{num(peso)} kg
              <input name={`disco-${peso}`} inputMode="numeric"
                defaultValue={ejercicio ? (ejercicio.discos.find((d) => d.peso === peso)?.pares ?? 0) : (peso >= 1 ? 1 : 0)} />
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="alerta" role="alert">{error}</p>}
      <div className="fila">
        <button type="submit" className="principal" value="guardar">{ejercicio ? 'Guardar cambios' : 'Agregar ejercicio'}</button>
        {ejercicio && <button type="submit" value="nuevo">Guardar como otro</button>}
        {ejercicio && (
          <button type="button" onClick={() => intentar(() => cambiar(
            cambiarPlan(archivo, { ejercicios: lleno.filter((x) => x.id !== ejercicio.id) }), `Quitado: ${ejercicio.nombre}.`))}>
            Quitar
          </button>
        )}
      </div>
    </form>
  )
}
