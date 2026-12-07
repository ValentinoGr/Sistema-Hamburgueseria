import { useState, type FormEvent } from 'react'
import { useDialogo } from '../hooks/useDialogo'
import { leerMonto } from '../utilidades/precios'
import CampoTexto from './CampoTexto'

interface Props {
  titulo: string // "Nuevo extra", "Editar tamaño", etc.
  // Si se pasa, el formulario pide también un monto (el adicional de un tamaño, el precio de un extra)
  monto?: { etiqueta: string; minimo: number }
  valorInicial: { nombre: string; monto: number } | null // null = opción nueva
  alGuardar: (nombre: string, monto: number) => Promise<void> // lanza un error si no se pudo guardar
  alCerrar: () => void
}

// Formulario chico para crear o editar un tamaño, un extra o un ingrediente: los tres se parecen mucho.
export default function FormularioOpcion({ titulo, monto, valorInicial, alGuardar, alCerrar }: Props) {
  const [nombre, setNombre] = useState(valorInicial?.nombre ?? '')
  const [textoMonto, setTextoMonto] = useState(valorInicial ? String(valorInicial.monto) : monto?.minimo === 0 ? '0' : '')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  useDialogo(alCerrar)

  const montoNumero = leerMonto(textoMonto)
  const errorNombre = nombre.trim().length < 2 ? 'Ingresá un nombre.' : undefined
  const errorMonto =
    monto && (montoNumero === null || montoNumero < monto.minimo)
      ? `Ingresá un número entero${monto.minimo > 0 ? ' mayor a cero' : ''}, sin decimales.`
      : undefined

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (errorNombre || errorMonto) return

    setGuardando(true)
    setErrorGuardado(null)
    try {
      await alGuardar(nombre.trim(), montoNumero ?? 0)
      alCerrar()
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'No pudimos guardar. Probá de nuevo.')
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="formulario-opcion-titulo"
        onClick={(evento) => evento.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 p-4">
          <h2 id="formulario-opcion-titulo" className="min-w-0 flex-1 text-xl font-bold text-tinta">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={alCerrar}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl text-stone-500 active:bg-stone-100"
          >
            x
          </button>
        </div>

        <form onSubmit={enviar} noValidate>
          <div className="flex flex-col gap-4 p-4">
            <CampoTexto
              id="opcion-nombre"
              etiqueta="Nombre"
              valor={nombre}
              alCambiar={setNombre}
              error={intentoEnvio ? errorNombre : undefined}
            />
            {monto && (
              <CampoTexto
                id="opcion-monto"
                etiqueta={monto.etiqueta}
                valor={textoMonto}
                alCambiar={setTextoMonto}
                error={intentoEnvio ? errorMonto : undefined}
                inputMode="numeric"
              />
            )}
            {errorGuardado && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
                {errorGuardado}
              </p>
            )}
          </div>

          <div className="flex gap-3 border-t border-stone-200 p-4">
            <button
              type="button"
              onClick={alCerrar}
              className="min-h-12 rounded-xl border border-stone-300 px-5 font-semibold text-tinta active:bg-stone-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-12 flex-1 rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
