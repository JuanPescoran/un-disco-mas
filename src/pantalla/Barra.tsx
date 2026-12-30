import { useEffect, useRef, useState } from 'react'
import { aspecto } from './discos'
import type { EstadoBarra, crearBarra } from './escena'

interface Props extends EstadoBarra {
  ejercicio: string
  descripcion: string
  alTocar: () => void
}

export function Barra({ ejercicio, puestos, fantasmas, abierta, descripcion, alTocar }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const escena = useRef<ReturnType<typeof crearBarra>>(null)
  const anterior = useRef(ejercicio)
  const [fase, setFase] = useState<'cargando' | 'lista' | 'sin3d'>('cargando')

  useEffect(() => {
    let vivo = true
    Promise.all([import('./escena'), document.fonts.load('800 100px "Archivo Variable"')])
      .then(([m]) => {
        if (!vivo || !lienzo.current) return
        escena.current = m.crearBarra(lienzo.current)
        setFase('lista')
      })
      .catch(() => vivo && setFase('sin3d'))
    return () => {
      vivo = false
      escena.current?.quita()
      escena.current = null
    }
  }, [])

  const clave = JSON.stringify([puestos, fantasmas, abierta])
  useEffect(() => {
    escena.current?.poner({ puestos, fantasmas, abierta }, anterior.current !== ejercicio)
    anterior.current = ejercicio
  }, [fase, ejercicio, clave])

  return (
    <button type="button" className="barra" aria-pressed={abierta} onClick={alTocar}
      aria-label={`${descripcion} ${abierta ? 'Juntar' : 'Separar'} los discos.`}>
      <canvas ref={lienzo} aria-hidden="true" hidden={fase === 'sin3d'} />
      {fase === 'cargando' && <span className="barra-aviso">Cargando la barra…</span>}
      {fase === 'sin3d' && (
        <span className="barra-plana" aria-hidden="true">
          <i className="eje" />
          {[...puestos].reverse().map((p, i) => <Canto key={`i${i}`} peso={p} />)}
          <b />
          {puestos.map((p, i) => <Canto key={`d${i}`} peso={p} />)}
        </span>
      )}
    </button>
  )
}

export function Canto({ peso }: { peso: number }) {
  const { color, radio, grosor } = aspecto(peso)
  return <i style={{ background: color, height: `${(radio / 0.225) * 100}%`, width: `${grosor * 220}px` }} />
}
