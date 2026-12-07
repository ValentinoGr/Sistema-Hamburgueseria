import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import CampoTexto from '../componentes/CampoTexto'
import { useAuth } from '../contexto/authContexto'
import { cambiarMiPassword } from '../servicios/adminUsuarios'
import { NOMBRES_ROL } from '../utilidades/etiquetas'
import { rutaInicial } from '../utilidades/roles'

// Cada usuario cambia su propia contraseña (no hay recuperación por email: si la olvida, la resetea un administrador)
export default function PaginaCuenta() {
  const { usuario } = useAuth()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  const errores = {
    actual: actual === '' ? 'Ingresá tu contraseña actual.' : undefined,
    nueva: nueva.length < 8 ? 'La contraseña necesita al menos 8 caracteres.' : undefined,
    repetida: repetida !== nueva ? 'Las contraseñas no coinciden.' : undefined,
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    setGuardado(false)
    if (Object.values(errores).some(Boolean)) return
    setGuardando(true)
    setErrorGuardado(null)
    try {
      await cambiarMiPassword(actual, nueva)
      setGuardado(true)
      setActual('')
      setNueva('')
      setRepetida('')
      setIntentoEnvio(false)
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'No pudimos guardar. Probá de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-marca shadow-md">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-lg font-bold text-white">Mi cuenta</h1>
          <Link
            to={usuario ? rutaInicial(usuario.rol) : '/'}
            className="flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white underline"
          >
            Volver
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-6">
        {usuario && (
          <section>
            <p className="font-semibold text-tinta">{usuario.nombre}</p>
            <p className="text-sm text-stone-600">
              {usuario.email} - {NOMBRES_ROL[usuario.rol]}
            </p>
          </section>
        )}
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-tinta">Cambiar contraseña</h2>
          <CampoTexto id="cuenta-actual" etiqueta="Contraseña actual" tipo="password" valor={actual} alCambiar={setActual} error={intentoEnvio ? errores.actual : undefined} autoComplete="current-password" />
          <CampoTexto id="cuenta-nueva" etiqueta="Contraseña nueva" tipo="password" valor={nueva} alCambiar={setNueva} error={intentoEnvio ? errores.nueva : undefined} autoComplete="new-password" />
          <CampoTexto id="cuenta-repetida" etiqueta="Repetí la contraseña nueva" tipo="password" valor={repetida} alCambiar={setRepetida} error={intentoEnvio ? errores.repetida : undefined} autoComplete="new-password" />
          {errorGuardado && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {errorGuardado}
            </p>
          )}
          {guardado && (
            <p role="status" className="rounded-lg bg-green-50 p-3 font-semibold text-green-900">
              Contraseña cambiada.
            </p>
          )}
          <button
            type="submit"
            disabled={guardando}
            className="min-h-12 rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </main>
    </div>
  )
}
