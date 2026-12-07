import { useAuth } from '../contexto/authContexto'

// Cierra la sesión. Al quedar sin usuario, RutaProtegida manda sola al login.
export default function BotonSalir({ claro = false }: { claro?: boolean }) {
  const { cerrarSesion } = useAuth()
  return (
    <button
      type="button"
      onClick={cerrarSesion}
      className={`min-h-11 rounded-full px-4 text-sm font-semibold underline ${claro ? 'text-white' : 'text-marca'}`}
    >
      Cerrar sesión
    </button>
  )
}
