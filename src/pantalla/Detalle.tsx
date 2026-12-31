import { armar, estimar1RM, num, sesionesVigentes, type Archivo, type Ejercicio, type Propuesta } from '../nucleo'
import { Canto } from './Barra'
import { enPalabras, fechaCorta } from './texto'

interface Props {
  archivo: Archivo
  ejercicio: Ejercicio
  hoy: string
}

function lado(e: Ejercicio, carga: number): number[] {
  try {
    return armar(carga, e.barra, e.discos)
  } catch {
    return []
  }
}

export function Porque({ propuesta, decidida }: { propuesta: Propuesta; decidida: boolean }) {
  const { datos, regla, discoQueFalta } = propuesta
  const s = datos.ultimaSesion
  return (
    <section aria-labelledby="t-porque">
      <h2 id="t-porque">Con qué datos</h2>
      <dl>
        <dt>Última sesión</dt>
        <dd>{s ? `${fechaCorta(s.fecha)}: ${num(s.carga)} kg, ${s.repeticiones.join('-')}${s.dolor ? ', con dolor' : ''}` : 'Ninguna todavía'}</dd>
        <dt>Se pedía</dt>
        <dd>{s ? `${num(s.pedido.carga)} kg, ${s.pedido.series} series de ${s.pedido.repeticionesMinimas} a ${s.pedido.repeticionesMaximas}` : '—'}</dd>
        <dt>Días sin entrenarlo</dt>
        <dd>{datos.diasSinSesion ?? '—'}</dd>
        {!decidida && <><dt>Fallos seguidos</dt><dd>{datos.fallosSeguidos}</dd></>}
        {!decidida && discoQueFalta !== null && <><dt>Disco que falta</dt><dd>Un par de {num(discoQueFalta)} kg</dd></>}
        {!decidida && <><dt>Regla</dt><dd>{regla.texto} <span className="origen">Origen: {regla.origen}.</span></dd></>}
      </dl>
    </section>
  )
}

export function Historial({ archivo, ejercicio, hoy }: Props) {
  const sesiones = sesionesVigentes(archivo.sesiones).filter((s) => s.ejercicioId === ejercicio.id).reverse()
  const decisiones = archivo.decisiones.filter((d) => d.ejercicioId === ejercicio.id).reverse()
  const ultima = sesiones.find((x) => x.fecha <= hoy)
  const mejor = ultima ? Math.max(...ultima.repeticiones) : 0
  const rm = ultima && mejor > 0 ? estimar1RM(ultima.carga, mejor) : null
  return (
    <>
      <section aria-labelledby="t-historial">
        <h2 id="t-historial">Lo que se hizo</h2>
        {sesiones.length === 0 && <p>Todavía no hay sesiones de {ejercicio.nombre}. Se anotan en la vista Alumno.</p>}
        <ol className="historial">
          {sesiones.map((s) => (
            <li key={s.fecha}>
              <span>{fechaCorta(s.fecha)}</span>
              <span className="mini" aria-hidden="true">
                <b />{lado(ejercicio, s.carga).map((p, i) => <Canto key={i} peso={p} />)}<b />
              </span>
              <strong>{num(s.carga)} kg</strong>
              <span>{s.repeticiones.join('-')}{s.dolor && <em> dolor</em>}</span>
            </li>
          ))}
        </ol>
      </section>
      {rm && (
        <section aria-labelledby="t-rm">
          <h2 id="t-rm">1RM estimado</h2>
          <p>Estimación, no una prueba. Sale de {num(ultima!.carga)} kg × {mejor} y no decide la carga.</p>
          <dl>
            <dt>Epley</dt><dd>{num(rm.epley, 1)} kg</dd>
            <dt>Brzycki</dt><dd>{rm.brzycki === null ? 'No se calcula' : `${num(rm.brzycki, 1)} kg`}</dd>
          </dl>
          {rm.avisos.map((a) => <p key={a}>{a}</p>)}
        </section>
      )}
      <section aria-labelledby="t-decisiones">
        <h2 id="t-decisiones">Decisiones del entrenador</h2>
        {decisiones.length === 0 && <p>Ninguna todavía.</p>}
        <ol className="decisiones">
          {decisiones.map((d, i) => (
            <li key={decisiones.length - i}>
              <strong>{fechaCorta(d.fecha)}: {d.tipo === 'APROBADA' ? 'aprobó' : 'corrigió a'} {num(d.carga)} kg</strong>
              <span>{d.motivoCorreccion ?? enPalabras(d.motivoPropuesta)}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
