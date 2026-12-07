import type { CambiosProducto, CatalogoAdmin, DatosProducto, ProductoAdmin } from '../tipos/admin'
import { esperar } from '../utilidades/tiempo'
import { guardarCatalogo, leerCatalogo } from './catalogoSimulado'

// TEMPORAL: simulan la API del admin. Los endpoints son una PROPUESTA para confirmar con el back
// (todos requieren el token de un ADMIN):
//   GET   /api/productos        -> productos de todas las categorías, también los dados de baja, y GET /api/categorias
//   POST  /api/productos        -> crea un producto
//   PATCH /api/productos/:id    -> cambia solo los campos que se mandan (precio, disponible, activo, etc.)
// Los productos nunca se borran: "desactivar" es mandar { activo: false }.

// El back real también valida y responde 400 con { errors: [{ campo, mensaje }] }. Acá lanzamos un Error simple.
function validar(cambios: CambiosProducto) {
  if (cambios.nombre !== undefined && cambios.nombre.trim().length < 2) throw new Error('El nombre es obligatorio.')
  if (cambios.precio !== undefined && (!Number.isInteger(cambios.precio) || cambios.precio <= 0)) {
    throw new Error('El precio tiene que ser un número entero mayor a cero.')
  }
}

export async function obtenerCatalogoAdmin(): Promise<CatalogoAdmin> {
  await esperar(300)
  return leerCatalogo()
}

export async function crearProducto(datos: DatosProducto): Promise<ProductoAdmin> {
  await esperar(400)
  validar(datos)
  const catalogo = leerCatalogo()
  const nuevo: ProductoAdmin = {
    id: Math.max(0, ...catalogo.productos.map((producto) => producto.id)) + 1,
    ...datos,
    disponible: true,
    activo: true,
  }
  guardarCatalogo({ ...catalogo, productos: [...catalogo.productos, nuevo] })
  return nuevo
}

export async function actualizarProducto(id: number, cambios: CambiosProducto): Promise<ProductoAdmin> {
  await esperar(300)
  validar(cambios)
  const catalogo = leerCatalogo()
  const actual = catalogo.productos.find((producto) => producto.id === id)
  if (!actual) throw new Error('Producto inexistente.')
  const actualizado: ProductoAdmin = { ...actual, ...cambios }
  guardarCatalogo({
    ...catalogo,
    productos: catalogo.productos.map((producto) => (producto.id === id ? actualizado : producto)),
  })
  return actualizado
}
