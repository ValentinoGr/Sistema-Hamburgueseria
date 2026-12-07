import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexto/authContexto'
import type { Rol } from '../tipos/auth'
import BotonSalir from './BotonSalir'

interface Props {
  roles: Rol[] // qué roles pueden ver esta página
  children: ReactNode
}

// Envuelve una página del personal: si no hay sesión manda al login, y si el rol no alcanza muestra un aviso.
// Ojo: esto solo cuida la pantalla. La seguridad real la hace el back, que valida el token en cada request.
export default function RutaProtegida({ roles, children }: Props) {
  const { usuario, cargando, cerroSesion } = useAuth()
  const ubicacion = useLocation()

  if (cargando) return <p className="p-4 text-stone-600">Cargando...</p>

  // Guardamos la página a la que quería entrar, para volver ahí después del login.
  // Si salió a propósito con "Cerrar sesión", no: el próximo que ingrese (puede ser otra persona) va a la pantalla de su rol.
  if (!usuario) return <Navigate to="/login" replace state={cerroSesion ? undefined : { desde: ubicacion.pathname }} />

  if (!roles.includes(usuario.rol)) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-start gap-4 p-4">
        <h1 className="text-xl font-bold text-tinta">No tenés permiso para ver esta página</h1>
        <p className="text-stone-700">Iniciaste sesión como {usuario.nombre}, y esta sección es de otro rol.</p>
        <div className="flex items-center gap-4">
          <Link to="/" className="flex min-h-11 items-center font-semibold text-marca underline">
            Ir a la carta
          </Link>
          <BotonSalir />
        </div>
      </main>
    )
  }

  return children
}
