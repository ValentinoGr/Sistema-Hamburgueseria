import type { CambiosProducto, CatalogoAdmin, CategoriaAdmin, DatosProducto, ExtraAdmin, ProductoAdmin } from '../tipos/admin'
import type { Ingrediente, Tamano } from '../tipos/carta'
import { pedirApi } from './api'

// Catálogo del admin (todos requieren el token de un ADMIN):
//   GET   /api/categorias, /api/productos, /api/tamanos, /api/extras, /api/ingredientes
//   POST  /api/productos        -> crea un producto
//   PATCH /api/productos/:id    -> cambia solo los campos que se mandan (precio, disponible, activo, etc.)
// Los productos nunca se borran: "desactivar" es mandar { activo: false }.

// Las opciones vienen con `activo`: las dadas de baja no se muestran en el panel (es como si se hubieran borrado).
type ConActivo<T> = T & { activo: boolean }

// Junta todo en un solo objeto, que es lo que usan las pantallas del admin
export async function obtenerCatalogoAdmin(): Promise<CatalogoAdmin> {
  const [categorias, productos, tamanos, extras, ingredientes] = await Promise.all([
    pedirApi<CategoriaAdmin[]>('GET', '/categorias'),
    pedirApi<ProductoAdmin[]>('GET', '/productos'),
    pedirApi<ConActivo<Tamano>[]>('GET', '/tamanos'),
    pedirApi<ConActivo<ExtraAdmin>[]>('GET', '/extras'),
    pedirApi<ConActivo<Ingrediente>[]>('GET', '/ingredientes'),
  ])
  const tamanosActivos = tamanos.filter((t) => t.activo).map(({ id, nombre, precioAdicional }) => ({ id, nombre, precioAdicional }))
  const extrasActivos = extras.filter((e) => e.activo).map(({ id, nombre, precio, disponible }) => ({ id, nombre, precio, disponible }))
  const ingredientesActivos = ingredientes.filter((i) => i.activo).map(({ id, nombre }) => ({ id, nombre }))
  // Un producto puede seguir apuntando a una opción dada de baja: se saca para que no aparezca tildada
  const quedan = (ids: number[], lista: { id: number }[]) => ids.filter((id) => lista.some((opcion) => opcion.id === id))
  return {
    categorias: [...categorias].sort((a, b) => a.orden - b.orden),
    productos: productos.map((producto) => ({
      ...producto,
      tamanoIds: quedan(producto.tamanoIds, tamanosActivos),
      extraIds: quedan(producto.extraIds, extrasActivos),
      ingredienteIds: quedan(producto.ingredienteIds, ingredientesActivos),
    })),
    tamanos: tamanosActivos,
    extras: extrasActivos,
    ingredientes: ingredientesActivos,
  }
}

export function crearProducto(datos: DatosProducto): Promise<ProductoAdmin> {
  return pedirApi<ProductoAdmin>('POST', '/productos', datos)
}

export function actualizarProducto(id: number, cambios: CambiosProducto): Promise<ProductoAdmin> {
  return pedirApi<ProductoAdmin>('PATCH', `/productos/${id}`, cambios)
}
