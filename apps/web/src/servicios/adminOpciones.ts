import type { DatosExtra, DatosIngrediente, DatosTamano, ExtraAdmin } from '../tipos/admin'
import type { Ingrediente, Tamano } from '../tipos/carta'
import { pedirApi } from './api'

// Opciones de personalización (todos requieren el token de un ADMIN). Cada tipo tiene:
//   GET    /api/tamanos | /api/extras | /api/ingredientes
//   POST   /api/tamanos | ...              -> crea
//   PATCH  /api/tamanos/:id | ...          -> cambia los campos que se mandan (en extras, también { disponible })
// No se borran: "eliminar" es mandar { activo: false }. Deja de aparecer en el panel y en la carta.
// Los productos eligen cuáles ofrecen mandando tamanoIds, extraIds e ingredienteIds en POST/PATCH /api/productos.

// ---- Tamaños ----

export async function guardarTamano(id: number | null, datos: DatosTamano): Promise<Tamano> {
  const cuerpo = { nombre: datos.nombre.trim(), precioAdicional: datos.precioAdicional }
  const guardado = await pedirApi<Tamano>(id === null ? 'POST' : 'PATCH', id === null ? '/tamanos' : `/tamanos/${id}`, cuerpo)
  return { id: guardado.id, nombre: guardado.nombre, precioAdicional: guardado.precioAdicional }
}

export async function eliminarTamano(id: number): Promise<void> {
  await pedirApi('PATCH', `/tamanos/${id}`, { activo: false })
}

// ---- Extras ----

export async function guardarExtra(id: number | null, datos: DatosExtra): Promise<ExtraAdmin> {
  const cuerpo = { nombre: datos.nombre.trim(), precio: datos.precio, disponible: datos.disponible }
  const guardado = await pedirApi<ExtraAdmin>(id === null ? 'POST' : 'PATCH', id === null ? '/extras' : `/extras/${id}`, cuerpo)
  return { id: guardado.id, nombre: guardado.nombre, precio: guardado.precio, disponible: guardado.disponible }
}

export async function eliminarExtra(id: number): Promise<void> {
  await pedirApi('PATCH', `/extras/${id}`, { activo: false })
}

// ---- Ingredientes (los que el cliente puede sacar) ----

export async function guardarIngrediente(id: number | null, datos: DatosIngrediente): Promise<Ingrediente> {
  const cuerpo = { nombre: datos.nombre.trim() }
  const guardado = await pedirApi<Ingrediente>(
    id === null ? 'POST' : 'PATCH',
    id === null ? '/ingredientes' : `/ingredientes/${id}`,
    cuerpo,
  )
  return { id: guardado.id, nombre: guardado.nombre }
}

export async function eliminarIngrediente(id: number): Promise<void> {
  await pedirApi('PATCH', `/ingredientes/${id}`, { activo: false })
}
