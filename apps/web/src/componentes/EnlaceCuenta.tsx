import { Link } from 'react-router-dom'

// Lleva a la pantalla donde cada usuario cambia su propia contraseña
export default function EnlaceCuenta() {
  return (
    <Link to="/cuenta" className="flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white underline">
      Mi cuenta
    </Link>
  )
}
