import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import CampoTexto from '../componentes/CampoTexto'
import { useAuth } from '../contexto/authContexto'
import { puedeEntrar, rutaInicial } from '../utilidades/roles'

// RutaProtegida deja en el "state" de la navegación a qué página quería entrar el usuario
function paginaDeOrigen(state: unknown): string | null {
  const desde = (state as { desde?: unknown } | null)?.desde
  return typeof desde === 'string' && desde.startsWith('/') ? desde : null
}

export default function PaginaLogin() {
  const { usuario, iniciarSesion } = useAuth()
  const ubicacion = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  // Con sesión iniciada no hay nada que hacer acá: va a donde quería entrar, o a la pantalla de su rol.
  // También cubre el caso de entrar a /login ya logueado y el momento justo después de iniciar sesión.
  // Solo vuelve a la página de origen si su rol puede verla; si no, va a la pantalla de su rol.
  if (usuario) {
    const desde = paginaDeOrigen(ubicacion.state)
    const destino = desde !== null && puedeEntrar(usuario.rol, desde) ? desde : rutaInicial(usuario.rol)
    return <Navigate to={destino} replace />
  }

  const errorEmail = intentoEnvio && !email.trim() ? 'Ingresá tu email.' : undefined
  const errorPassword = intentoEnvio && !password ? 'Ingresá tu contraseña.' : undefined

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (!email.trim() || !password) return

    setEnviando(true)
    setErrorEnvio(null)
    try {
      await iniciarSesion(email, password)
      // Si salió bien, "usuario" cambia y el componente se redibuja redirigiendo (arriba).
    } catch (error) {
      setErrorEnvio(error instanceof Error ? error.message : 'No pudimos iniciar sesión. Probá de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-marca shadow-md">
        <div className="mx-auto max-w-md px-4 py-3">
          <h1 className="text-lg font-bold text-white">Burger Pinta - Personal</h1>
        </div>
      </header>

      <form onSubmit={enviar} noValidate>
        <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6">
          <h2 className="text-xl font-bold text-tinta">Iniciar sesión</h2>
          <CampoTexto
            id="email"
            etiqueta="Email"
            tipo="email"
            valor={email}
            alCambiar={setEmail}
            error={errorEmail}
            autoComplete="username"
          />
          <CampoTexto
            id="password"
            etiqueta="Contraseña"
            tipo="password"
            valor={password}
            alCambiar={setPassword}
            error={errorPassword}
            autoComplete="current-password"
          />
          {errorEnvio && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {errorEnvio}
            </p>
          )}
          <button
            type="submit"
            disabled={enviando}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
          >
            {enviando ? 'Ingresando...' : 'Ingresar'}
          </button>

          {/* TEMPORAL: ayuda para probar mientras la API es simulada. Se borra al conectar el back real. */}
          <p className="rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
            Modo de prueba: cocina@hamburgueseria.local, admin@hamburgueseria.local o caja@hamburgueseria.local, con la
            contraseña <strong>demo1234</strong>.
          </p>
        </main>
      </form>
    </div>
  )
}
