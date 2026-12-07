import { Route, Routes } from 'react-router-dom'
import PantallaInicio from './componentes/PantallaInicio'
import RutaProtegida from './componentes/RutaProtegida'
import { ROLES_ADMIN, ROLES_CAJA, ROLES_COCINA, TODOS_LOS_ROLES } from './utilidades/roles'
import LayoutAdmin from './paginas/LayoutAdmin'
import PaginaCaja from './paginas/PaginaCaja'
import PaginaCarta from './paginas/PaginaCarta'
import PaginaCarrito from './paginas/PaginaCarrito'
import PaginaCategoriasAdmin from './paginas/PaginaCategoriasAdmin'
import PaginaCheckout from './paginas/PaginaCheckout'
import PaginaCocina from './paginas/PaginaCocina'
import PaginaCuenta from './paginas/PaginaCuenta'
import PaginaDashboardAdmin from './paginas/PaginaDashboardAdmin'
import PaginaInformesAdmin from './paginas/PaginaInformesAdmin'
import PaginaLocalAdmin from './paginas/PaginaLocalAdmin'
import PaginaLogin from './paginas/PaginaLogin'
import PaginaOpcionesAdmin from './paginas/PaginaOpcionesAdmin'
import PaginaPedidosAdmin from './paginas/PaginaPedidosAdmin'
import PaginaProductosAdmin from './paginas/PaginaProductosAdmin'
import PaginaSeguimiento from './paginas/PaginaSeguimiento'
import PaginaUsuariosAdmin from './paginas/PaginaUsuariosAdmin'
import PaginaZonasAdmin from './paginas/PaginaZonasAdmin'

// Cada <Route> asocia una URL con la página (componente) que se muestra.
export default function App() {
  return (
    <>
      <PantallaInicio />
      <Routes>
        <Route path="/" element={<PaginaCarta />} />
        <Route path="/carrito" element={<PaginaCarrito />} />
        <Route path="/checkout" element={<PaginaCheckout />} />
        <Route path="/seguimiento/:token" element={<PaginaSeguimiento />} />
        <Route path="/login" element={<PaginaLogin />} />
        <Route
          path="/cuenta"
          element={
            <RutaProtegida roles={TODOS_LOS_ROLES}>
              <PaginaCuenta />
            </RutaProtegida>
          }
        />
        <Route
          path="/cocina"
          element={
            <RutaProtegida roles={ROLES_COCINA}>
              <PaginaCocina />
            </RutaProtegida>
          }
        />
        <Route
          path="/caja"
          element={
            <RutaProtegida roles={ROLES_CAJA}>
              <PaginaCaja />
            </RutaProtegida>
          }
        />
        {/* Rutas anidadas: LayoutAdmin dibuja el marco del panel y, adentro, la sección que corresponda a la URL */}
        <Route
          path="/admin"
          element={
            <RutaProtegida roles={ROLES_ADMIN}>
              <LayoutAdmin />
            </RutaProtegida>
          }
        >
          <Route index element={<PaginaDashboardAdmin />} />
          <Route path="pedidos" element={<PaginaPedidosAdmin />} />
          <Route path="informes" element={<PaginaInformesAdmin />} />
          <Route path="productos" element={<PaginaProductosAdmin />} />
          <Route path="categorias" element={<PaginaCategoriasAdmin />} />
          <Route path="opciones" element={<PaginaOpcionesAdmin />} />
          <Route path="zonas" element={<PaginaZonasAdmin />} />
          <Route path="local" element={<PaginaLocalAdmin />} />
          <Route path="usuarios" element={<PaginaUsuariosAdmin />} />
        </Route>
      </Routes>
    </>
  )
}
