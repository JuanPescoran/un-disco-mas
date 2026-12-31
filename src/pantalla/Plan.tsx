import { useState, type FormEvent } from 'react'
import { cambiarPlan, DISCOS_COMUNES, num, type Archivo, type Ejercicio } from '../nucleo'
import { aNumero } from './texto'

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio | null
  cambiar: (archivo: Archivo, aviso: string, ejercicioId?: string) => void
}

export function Plan({ archivo, ejercicio, cambiar }: Props) {
  const [error, setError] = useState('')
  const lleno = archivo.plan.ejercicios
  const pesos = [...new Set([...DISCOS_COMUNES, ...(ejercicio?.discos.map((d) => d.peso) ?? [])])].sort((a, b) => b - a)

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
      series: aNumero(String(f.get('series'))),
      repeticionesMinimas: aNumero(String(f.get('minimo'))),
      repeticionesMaximas: aNumero(String(f.get('maximo'))),
      cargaActual: aNumero(String(f.get('carga'))),
      barra: aNumero(String(f.get('barra'))),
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
    <>
      <form key={JSON.stringify(ejercicio)} onSubmit={guardar} noValidate>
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
                  defaultValue={ejercicio ? (ejercicio.discos.find((d) => d.peso === peso)?.pares ?? 0) : (peso >= 1.25 ? 1 : 0)} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p className="alerta" role="alert">{error}</p>}
        <div className="fila">
          <button type="submit" className="principal" value="guardar">{ejercicio ? 'Guardar cambios' : 'Agregar ejercicio'}</button>
          {ejercicio && <button type="submit" value="nuevo">Guardar como otro</button>}
          {ejercicio && (
            <button type="button" onClick={() => {
              if (!window.confirm(`Vas a quitar ${ejercicio.nombre} del plan y su historial dejará de verse. ¿Seguir?`)) return
              intentar(() => cambiar(
                cambiarPlan(archivo, { ejercicios: lleno.filter((x) => x.id !== ejercicio.id) }), `Quitado: ${ejercicio.nombre}.`))
            }}>
              Quitar
            </button>
          )}
        </div>
      </form>
      <DatosDelPlan key={JSON.stringify([archivo.plan.id, archivo.plan.nombre, archivo.plan.umbrales])} archivo={archivo} cambiar={cambiar} />
    </>
  )
}

function DatosDelPlan({ archivo, cambiar }: Pick<Props, 'archivo' | 'cambiar'>) {
  const [error, setError] = useState('')
  const { nombre, umbrales } = archivo.plan

  const guardar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    try {
      cambiar(cambiarPlan(archivo, {
        nombre: String(f.get('plan')).trim(),
        umbrales: { diasParaRepetir: aNumero(String(f.get('repetir'))), diasMaximos: aNumero(String(f.get('maximos'))) },
      }), 'Datos del plan guardados.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form onSubmit={guardar} noValidate>
      <label>De quién es el plan<input name="plan" defaultValue={nombre} maxLength={80} /></label>
      <div className="rejilla">
        <label>Repetir tras una pausa de (días)<input name="repetir" defaultValue={umbrales.diasParaRepetir} inputMode="numeric" /></label>
        <label>Decides tú pasados (días)<input name="maximos" defaultValue={umbrales.diasMaximos} inputMode="numeric" /></label>
      </div>
      {error && <p className="alerta" role="alert">{error}</p>}
      <button type="submit">Guardar datos del plan</button>
    </form>
  )
}
