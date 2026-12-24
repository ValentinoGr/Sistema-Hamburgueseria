import type { CambiosCategoria, CategoriaAdmin, DatosCategoria } from '../tipos/admin'
import { pedirApi } from './api'

// Categorías (todos requieren el token de un ADMIN):
//   GET   /api/categorias        -> todas, también las ocultas, ordenadas por `orden`
//   POST  /api/categorias        -> crea { nombre }; queda al final
//   PATCH /api/categorias/:id    -> cambia { nombre?, activa?, orden? }; con `orden`, el back acomoda las demás
// Las categorías no se borran: ocultarlas es mandar { activa: false }.

export function crearCategoria(datos: DatosCategoria): Promise<CategoriaAdmin> {
  return pedirApi<CategoriaAdmin>('POST', '/categorias', { nombre: datos.nombre.trim() })
}

export function actualizarCategoria(id: number, cambios: CambiosCategoria): Promise<CategoriaAdmin> {
  return pedirApi<CategoriaAdmin>('PATCH', `/categorias/${id}`, cambios)
}

// Sube o baja una posición: se manda el nuevo `orden` y el back vuelve a numerar todas del 1 al n
export async function moverCategoria(id: number, direccion: 'subir' | 'bajar'): Promise<void> {
  const lista = await pedirApi<CategoriaAdmin[]>('GET', '/categorias')
  const ordenada = [...lista].sort((a, b) => a.orden - b.orden)
  const posicion = ordenada.findIndex((categoria) => categoria.id === id)
  const destino = direccion === 'subir' ? posicion - 1 : posicion + 1
  if (posicion === -1 || destino < 0 || destino >= ordenada.length) return
  await pedirApi<CategoriaAdmin>('PATCH', `/categorias/${id}`, { orden: destino + 1 })
}
