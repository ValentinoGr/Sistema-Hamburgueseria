import { useState } from 'react'
import type { HorarioAtencion } from '../tipos/pedido'
import { cruzaMedianoche, DIAS_SEMANA } from '../utilidades/horarios'

interface Props {
  horarios: HorarioAtencion[] // los guardados
  alGuardar: (horarios: HorarioAtencion[]) => Promise<void> // lanza un error si no se pudo guardar
}

const campoHora = 'min-h-11 rounded-lg border border-stone-300 bg-white px-2 text-tinta'
const botonTexto = 'flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-marca underline disabled:opacity-50'

// Editor de los horarios de atención: cada día puede tener varios turnos (por ejemplo almuerzo y cena).
// Se trabaja sobre una copia (el "borrador") y recién se guarda al tocar el botón.
export default function EditorHorarios({ horarios, alGuardar }: Props) {
  const [borrador, setBorrador] = useState<HorarioAtencion[]>(horarios)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hayCambios = JSON.stringify(borrador) !== JSON.stringify(horarios)

  // Cualquier cambio en el borrador borra el aviso de "guardado" y el error anterior
  function cambiar(nuevo: HorarioAtencion[]) {
    setBorrador(nuevo)
    setGuardado(false)
    setError(null)
  }

  function agregarTurno(diaSemana: number) {
    cambiar([...borrador, { diaSemana, abre: '20:00', cierra: '00:00' }])
  }

  function cambiarTurno(posicion: number, cambios: Partial<HorarioAtencion>) {
    cambiar(borrador.map((horario, indice) => (indice === posicion ? { ...horario, ...cambios } : horario)))
  }

  function quitarTurno(posicion: number) {
    cambiar(borrador.filter((_, indice) => indice !== posicion))
  }

  async function guardar() {
    setGuardando(true)
    setError(null)
    try {
      await alGuardar(borrador)
      setGuardado(true)
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No pudimos guardar los horarios. Probá de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid gap-2 md:grid-cols-2">
        {DIAS_SEMANA.map((dia) => {
          // Cada turno recuerda su lugar en el borrador, para poder cambiarlo o quitarlo
          const turnos = borrador
            .map((horario, posicion) => ({ horario, posicion }))
            .filter(({ horario }) => horario.diaSemana === dia.numero)
          return (
            <li key={dia.numero} className="rounded-xl border border-stone-200 bg-white px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-semibold text-tinta">{dia.nombre}</h4>
                <button type="button" onClick={() => agregarTurno(dia.numero)} className={botonTexto}>
                  Agregar turno
                </button>
              </div>
              {turnos.length === 0 && <p className="pb-1 text-sm text-stone-500">Cerrado</p>}
              {turnos.map(({ horario, posicion }) => (
                <div key={posicion} className="mt-1 flex flex-wrap items-center gap-2 pb-1">
                  <input
                    type="time"
                    aria-label={`${dia.nombre}: abre`}
                    value={horario.abre}
                    onChange={(evento) => cambiarTurno(posicion, { abre: evento.target.value })}
                    className={campoHora}
                  />
                  <span className="text-sm text-stone-600">a</span>
                  <input
                    type="time"
                    aria-label={`${dia.nombre}: cierra`}
                    value={horario.cierra}
                    onChange={(evento) => cambiarTurno(posicion, { cierra: evento.target.value })}
                    className={campoHora}
                  />
                  <button
                    type="button"
                    onClick={() => quitarTurno(posicion)}
                    aria-label={`Quitar turno del ${dia.nombre.toLowerCase()}`}
                    className={botonTexto}
                  >
                    Quitar
                  </button>
                  {cruzaMedianoche(horario) && <p className="w-full text-xs text-stone-500">Cierra después de medianoche.</p>}
                </div>
              ))}
            </li>
          )
        })}
      </ul>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando || !hayCambios}
          className="min-h-12 rounded-xl bg-marca px-5 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Guardar horarios'}
        </button>
        {guardado && !hayCambios && <p className="text-sm font-semibold text-green-800">Horarios guardados.</p>}
      </div>
    </div>
  )
}
