import { useState, type FormEvent } from 'react'
import type { DatosUsuarioNuevo, Rol } from '../tipos/auth'
import { NOMBRES_ROL, ROLES } from '../utilidades/etiquetas'
import CampoTexto from './CampoTexto'
import Dialogo from './Dialogo'

interface Props {
  alGuardar: (datos: DatosUsuarioNuevo) => Promise<void> // lanza un error si no se pudo guardar
  alCerrar: () => void
}

// Alta de un usuario nuevo
export default function FormularioUsuario({ alGuardar, alCerrar }: Props) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [rol, setRol] = useState<Rol>('CAJA')
  const [password, setPassword] = useState('')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  const errores = {
    nombre: nombre.trim().length < 2 ? 'Ingresá un nombre.' : undefined,
    email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Ingresá un email válido.',
    password: password.length < 8 ? 'La contraseña necesita al menos 8 caracteres.' : undefined,
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (Object.values(errores).some(Boolean)) return
    setGuardando(true)
    setErrorGuardado(null)
    try {
      await alGuardar({ nombre: nombre.trim(), email: email.trim(), password, rol })
      alCerrar()
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'No pudimos guardar. Probá de nuevo.')
      setGuardando(false)
    }
  }

  return (
    <Dialogo titulo="Nuevo usuario" alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        <div className="flex flex-col gap-4 p-4">
          <CampoTexto id="usuario-nombre" etiqueta="Nombre" valor={nombre} alCambiar={setNombre} error={intentoEnvio ? errores.nombre : undefined} />
          <CampoTexto
            id="usuario-email"
            etiqueta="Email"
            tipo="email"
            valor={email}
            alCambiar={setEmail}
            error={intentoEnvio ? errores.email : undefined}
            autoComplete="off"
          />
          <div>
            <label htmlFor="usuario-rol" className="mb-1 block text-sm font-semibold text-tinta">
              Rol
            </label>
            <select
              id="usuario-rol"
              value={rol}
              onChange={(evento) => setRol(evento.target.value as Rol)}
              className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-tinta"
            >
              {ROLES.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {NOMBRES_ROL[opcion]}
                </option>
              ))}
            </select>
          </div>
          <CampoTexto
            id="usuario-password"
            etiqueta="Contraseña inicial"
            tipo="password"
            valor={password}
            alCambiar={setPassword}
            error={intentoEnvio ? errores.password : undefined}
            autoComplete="new-password"
          />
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
            {guardando ? 'Guardando...' : 'Crear usuario'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
