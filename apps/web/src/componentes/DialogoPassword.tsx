import { useState, type FormEvent } from 'react'
import CampoTexto from './CampoTexto'
import Dialogo from './Dialogo'

interface Props {
  nombre: string // de quién es la contraseña que se resetea
  alGuardar: (password: string) => Promise<void> // lanza un error si no se pudo guardar
  alCerrar: () => void
}

// El admin le pone una contraseña nueva a un usuario (no hay recuperación por email)
export default function DialogoPassword({ nombre, alGuardar, alCerrar }: Props) {
  const [password, setPassword] = useState('')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  const error = password.length < 8 ? 'La contraseña necesita al menos 8 caracteres.' : undefined

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (error) return
    setGuardando(true)
    setErrorGuardado(null)
    try {
      await alGuardar(password)
      alCerrar()
    } catch (fallo) {
      setErrorGuardado(fallo instanceof Error ? fallo.message : 'No pudimos guardar. Probá de nuevo.')
      setGuardando(false)
    }
  }

  return (
    <Dialogo titulo={`Nueva contraseña para ${nombre}`} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        <div className="flex flex-col gap-4 p-4">
          <CampoTexto
            id="reset-password"
            etiqueta="Contraseña nueva"
            tipo="password"
            valor={password}
            alCambiar={setPassword}
            error={intentoEnvio ? error : undefined}
            autoComplete="new-password"
          />
          <p className="text-sm text-stone-600">Pasale la contraseña a la persona: después puede cambiarla desde Mi cuenta.</p>
          {errorGuardado && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {errorGuardado}
            </p>
          )}
        </div>
        <div className="flex gap-3 border-t border-stone-200 p-4">
          <button type="button" onClick={alCerrar} className="min-h-12 rounded-xl border border-stone-300 px-5 font-semibold text-tinta active:bg-stone-100">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="min-h-12 flex-1 rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : 'Guardar contraseña'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
