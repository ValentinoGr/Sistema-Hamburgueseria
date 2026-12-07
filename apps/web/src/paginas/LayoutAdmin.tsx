import { Link, NavLink, Outlet } from 'react-router-dom'
import BotonSalir from '../componentes/BotonSalir'
import EnlaceCuenta from '../componentes/EnlaceCuenta'

const pildora = 'flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold'

// Las secciones del panel, en el orden en que aparecen en la barra
const SECCIONES = [
  { ruta: '/admin', nombre: 'Inicio', exacta: true },
  { ruta: '/admin/pedidos', nombre: 'Pedidos' },
  { ruta: '/admin/informes', nombre: 'Informes' },
  { ruta: '/admin/productos', nombre: 'Productos' },
  { ruta: '/admin/categorias', nombre: 'Categorías' },
  { ruta: '/admin/opciones', nombre: 'Opciones' },
  { ruta: '/admin/zonas', nombre: 'Zonas' },
  { ruta: '/admin/local', nombre: 'Local' },
  { ruta: '/admin/usuarios', nombre: 'Usuarios' },
]

// Marco común de todo el panel: la barra de arriba con las secciones y los accesos a las otras pantallas.
// <Outlet /> es el hueco donde React Router dibuja la sección elegida (Productos, etc.).
export default function LayoutAdmin() {
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Fijo arriba solo en pantallas anchas: en el celular la barra ocupa varias filas y taparía el contenido */}
      <header className="bg-marca shadow-md sm:sticky sm:top-0 sm:z-10">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-3">
          <h1 className="text-lg font-bold text-white">Panel de administración</h1>
          <div className="flex items-center">
            <EnlaceCuenta />
            <BotonSalir claro />
          </div>
        </div>
        {/* Si no entra en una fila, baja a la siguiente (flex-wrap), así no hace falta barra de desplazamiento */}
        <nav aria-label="Secciones" className="mx-auto flex max-w-4xl flex-wrap gap-2 px-4 pb-3 pt-1">
          {/* NavLink sabe si es la página actual, y así marcamos la sección activa */}
          {SECCIONES.map((seccion) => (
            <NavLink
              key={seccion.ruta}
              to={seccion.ruta}
              end={seccion.exacta} // sin esto, "Inicio" (/admin) quedaría marcado en todas las secciones
              className={({ isActive }) => `${pildora} ${isActive ? 'bg-acento text-tinta' : 'bg-white/15 text-white'}`}
            >
              {seccion.nombre}
            </NavLink>
          ))}
          <span className="flex shrink-0 items-center pl-3 pr-1 text-xs text-white/70">Ir a</span>
          <Link to="/cocina" className={`${pildora} border border-white/40 text-white`}>
            Cocina
          </Link>
          <Link to="/caja" className={`${pildora} border border-white/40 text-white`}>
            Caja
          </Link>
          <Link to="/" className={`${pildora} border border-white/40 text-white`}>
            Carta
          </Link>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
