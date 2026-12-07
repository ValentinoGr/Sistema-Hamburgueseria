import { useState, type FormEvent } from 'react'
import type { DatosLocal } from '../tipos/admin'
import { leerMonto } from '../utilidades/precios'
import CampoTexto from './CampoTexto'

interface Props {
  datos: DatosLocal // los guardados
  alGuardar: (datos: DatosLocal) => Promise<void> // lanza un error si no se pudo guardar
}

// Datos generales del local: nombre, contacto, a dónde transferir y cuándo la cocina marca un ticket en rojo
export default function FormularioDatosLocal({ datos, alGuardar }: Props) {
  const [nombreLocal, setNombreLocal] = useState(datos.nombreLocal)
  const [telefono, setTelefono] = useState(datos.telefono)
  const [alias, setAlias] = useState(datos.aliasTransferencia)
  const [cbu, setCbu] = useState(datos.cbu ?? '')
  const [minutos, setMinutos] = useState(String(datos.minutosAlerta))
  const [horaCorte, setHoraCorte] = useState(datos.horaCorteDia)
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  const minutosNumero = leerMonto(minutos)
  const errores = {
    nombre: nombreLocal.trim().length < 2 ? 'Ingresá el nombre del local.' : undefined,
    alias: alias.trim().length < 2 ? 'Ingresá el alias para las transferencias.' : undefined,
    minutos: minutosNumero === null || minutosNumero < 1 ? 'Ingresá un número entero mayor a cero.' : undefined,
    horaCorte: horaCorte === '' ? 'Elegí una hora.' : undefined,
  }

  // Cualquier cambio en un campo borra el aviso de "guardado"
  function editar(guardarCampo: (valor: string) => void) {
    return (valor: string) => {
      guardarCampo(valor)
      setGuardado(false)
    }
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (Object.values(errores).some(Boolean) || minutosNumero === null) return

    setGuardando(true)
    setErrorGuardado(null)
    try {
      await alGuardar({
        nombreLocal: nombreLocal.trim(),
        telefono: telefono.trim(),
        aliasTransferencia: alias.trim(),
        cbu: cbu.trim() || null,
        minutosAlerta: minutosNumero,
        horaCorteDia: horaCorte,
      })
      setGuardado(true)
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'No pudimos guardar. Probá de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <CampoTexto
          id="local-nombre"
          etiqueta="Nombre del local"
          valor={nombreLocal}
          alCambiar={editar(setNombreLocal)}
          error={intentoEnvio ? errores.nombre : undefined}
        />
        <CampoTexto
          id="local-telefono"
          etiqueta="Teléfono"
          tipo="tel"
          valor={telefono}
          alCambiar={editar(setTelefono)}
        />
        <CampoTexto
          id="local-alias"
          etiqueta="Alias para transferencias"
          valor={alias}
          alCambiar={editar(setAlias)}
          error={intentoEnvio ? errores.alias : undefined}
        />
        <CampoTexto id="local-cbu" etiqueta="CBU (opcional)" valor={cbu} alCambiar={editar(setCbu)} inputMode="numeric" />
        <CampoTexto
          id="local-minutos"
          etiqueta="Minutos para marcar un pedido en rojo en la cocina"
          valor={minutos}
          alCambiar={editar(setMinutos)}
          error={intentoEnvio ? errores.minutos : undefined}
          inputMode="numeric"
        />
        <CampoTexto
          id="local-corte"
          etiqueta="Hora de corte del día"
          tipo="time"
          valor={horaCorte}
          alCambiar={editar(setHoraCorte)}
          error={intentoEnvio ? errores.horaCorte : undefined}
        />
      </div>
      <p className="text-sm text-stone-600">
        La hora de corte define cuándo empieza el día para los informes: con corte a las 06:00, un pedido de las 00:30 cuenta para el día
        anterior.
      </p>

      {errorGuardado && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {errorGuardado}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={guardando}
          className="min-h-12 rounded-xl bg-marca px-5 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Guardar datos'}
        </button>
        {guardado && <p className="text-sm font-semibold text-green-800">Datos guardados.</p>}
      </div>
    </form>
  )
}
