import { Link } from 'react-router-dom'
import { useAuth } from '../contexto/authContexto'

// Enlace de vuelta al panel de administración. Solo lo ve el ADMIN: los demás roles no tienen panel.
export default function VolverAlPanel() {
  const { usuario } = useAuth()
  if (usuario?.rol !== 'ADMIN') return null
  return (
    <Link to="/admin" className="flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white underline">
      Volver al panel
    </Link>
  )
}
