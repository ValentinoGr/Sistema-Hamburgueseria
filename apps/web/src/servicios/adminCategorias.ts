import type { CambiosCategoria, CategoriaAdmin, DatosCategoria } from '../tipos/admin'
import { esperar } from '../utilidades/tiempo'
import { guardarCatalogo, leerCatalogo } from './catalogoSimulado'

// TEMPORAL: simulan la API de las categorías. Los endpoints son una PROPUESTA para confirmar con el back
// (todos requieren el token de un ADMIN):
//   GET   /api/categorias        -> todas, también las ocultas, ordenadas por `orden`
//   POST  /api/categorias        -> crea { nombre }; queda al final
//   PATCH /api/categorias/:id    -> cambia { nombre?, activa?, orden? }
// Las categorías no se borran: ocultarlas es mandar { activa: false }.
// Para reordenar, el front manda el nuevo `orden` de la categoría que se mueve y el back acomoda las demás.

function validarNombre(nombre: string, lista: CategoriaAdmin[], id: number | null) {
  if (nombre.trim().length < 2) throw new Error('El nombre es obligatorio.')
  const repetido = lista.some((otra) => otra.id !== id && otra.nombre.toLowerCase() === nombre.trim().toLowerCase())
  if (repetido) throw new Error('Ya existe una categoría con ese nombre.')
}

export async function crearCategoria(datos: DatosCategoria): Promise<CategoriaAdmin> {
  await esperar(300)
  const catalogo = leerCatalogo()
  validarNombre(datos.nombre, catalogo.categorias, null)
  const nueva: CategoriaAdmin = {
    id: Math.max(0, ...catalogo.categorias.map((categoria) => categoria.id)) + 1,
    nombre: datos.nombre.trim(),
    orden: catalogo.categorias.length + 1,
    activa: true,
  }
  guardarCatalogo({ ...catalogo, categorias: [...catalogo.categorias, nueva] })
  return nueva
}

export async function actualizarCategoria(id: number, cambios: CambiosCategoria): Promise<CategoriaAdmin> {
  await esperar(300)
  const catalogo = leerCatalogo()
  const actual = catalogo.categorias.find((categoria) => categoria.id === id)
  if (!actual) throw new Error('La categoría no existe.')
  if (cambios.nombre !== undefined) validarNombre(cambios.nombre, catalogo.categorias, id)
  const actualizada: CategoriaAdmin = {
    ...actual,
    ...cambios,
    nombre: cambios.nombre !== undefined ? cambios.nombre.trim() : actual.nombre,
  }
  guardarCatalogo({
    ...catalogo,
    categorias: catalogo.categorias.map((categoria) => (categoria.id === id ? actualizada : categoria)),
  })
  return actualizada
}

// Sube o baja una posición: intercambia lugar con la vecina y vuelve a numerar todas del 1 al n
export async function moverCategoria(id: number, direccion: 'subir' | 'bajar'): Promise<void> {
  await esperar(200)
  const catalogo = leerCatalogo()
  const lista = [...catalogo.categorias] // ya viene ordenada
  const posicion = lista.findIndex((categoria) => categoria.id === id)
  const destino = direccion === 'subir' ? posicion - 1 : posicion + 1
  if (posicion === -1 || destino < 0 || destino >= lista.length) return
  ;[lista[posicion], lista[destino]] = [lista[destino], lista[posicion]]
  guardarCatalogo({ ...catalogo, categorias: lista.map((categoria, indice) => ({ ...categoria, orden: indice + 1 })) })
}
