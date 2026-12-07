import { cartaMock } from '../datos/cartaMock'
import type { CatalogoAdmin } from '../tipos/admin'
import { guardarAlmacen, leerAlmacen } from './almacen'

// TEMPORAL: un "catálogo" falso guardado en el navegador. Lo comparten la carta pública y el panel de admin:
// por eso, un precio cambiado en el admin se ve enseguida en la carta. Se borra cuando exista la API real,
// donde esto lo resuelve la base de datos.

// v2: los productos ahora guardan ids de tamaños/extras/ingredientes, así que se ignoran los datos guardados antes
const CLAVE = 'burgerpinta:catalogo-v2'

// Se queda con un elemento por id (en el mock, cada producto trae su propia copia de los tamaños, extras, etc.)
function sinRepetidos<T extends { id: number }>(lista: T[]): T[] {
  return lista.filter((elemento, posicion) => lista.findIndex((otro) => otro.id === elemento.id) === posicion)
}

// Punto de partida: los datos de ejemplo de la carta
function semilla(): CatalogoAdmin {
  const productos = cartaMock.flatMap((categoria) => categoria.productos.map((producto) => ({ categoria, producto })))
  return {
    categorias: cartaMock.map(({ id, nombre }, posicion) => ({ id, nombre, orden: posicion + 1, activa: true })),
    productos: productos.map(({ categoria, producto }) => ({
      id: producto.id,
      categoriaId: categoria.id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      imagenUrl: producto.imagenUrl,
      disponible: producto.disponible,
      activo: true,
      esPersonalizable: producto.esPersonalizable,
      tamanoIds: producto.tamanos.map((tamano) => tamano.id),
      extraIds: producto.extras.map((extra) => extra.id),
      ingredienteIds: producto.ingredientes.map((ingrediente) => ingrediente.id),
    })),
    tamanos: sinRepetidos(productos.flatMap(({ producto }) => producto.tamanos)),
    extras: sinRepetidos(productos.flatMap(({ producto }) => producto.extras)).map((extra) => ({
      ...extra,
      disponible: true,
    })),
    ingredientes: sinRepetidos(productos.flatMap(({ producto }) => producto.ingredientes)),
  }
}

function estaCompleto(datos: CatalogoAdmin): boolean {
  return [datos.categorias, datos.productos, datos.tamanos, datos.extras, datos.ingredientes].every(Array.isArray)
}

// Lo guardado antes de que existieran el orden y "activa" no los trae: se completan, y las categorías salen ordenadas
function normalizar(catalogo: CatalogoAdmin): CatalogoAdmin {
  const categorias = catalogo.categorias
    .map((categoria, posicion) => ({
      ...categoria,
      orden: categoria.orden ?? posicion + 1,
      activa: categoria.activa ?? true,
    }))
    .sort((a, b) => a.orden - b.orden)
  return { ...catalogo, categorias }
}

export function leerCatalogo(): CatalogoAdmin {
  return normalizar(leerAlmacen(CLAVE, semilla, estaCompleto))
}

export function guardarCatalogo(catalogo: CatalogoAdmin) {
  guardarAlmacen(CLAVE, catalogo)
}
