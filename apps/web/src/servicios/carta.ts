import type { CatalogoAdmin } from '../tipos/admin'
import type { Carta } from '../tipos/carta'
import { esperar } from '../utilidades/tiempo'
import { leerCatalogo } from './catalogoSimulado'

// Arma la carta pública a partir del catálogo. Es lo que hace el back real al responder GET /api/carta:
//  - solo categorías activas, en su orden, y solo productos activos; una categoría sin productos activos no aparece
//  - cada producto trae completos sus tamaños, extras e ingredientes (solo si es personalizable)
//  - los extras pausados no se ofrecen, y los tamaños salen del más chico al más grande
export function armarCarta({ categorias, productos, tamanos, extras, ingredientes }: CatalogoAdmin): Carta {
  const tamanosOrdenados = [...tamanos].sort((a, b) => a.precioAdicional - b.precioAdicional)
  return categorias
    .filter((categoria) => categoria.activa)
    .sort((a, b) => a.orden - b.orden)
    .map((categoria) => ({
      id: categoria.id,
      nombre: categoria.nombre,
      productos: productos
        .filter((producto) => producto.categoriaId === categoria.id && producto.activo)
        .map(({ categoriaId, activo, tamanoIds, extraIds, ingredienteIds, ...producto }) => ({
          ...producto,
          tamanos: producto.esPersonalizable ? tamanosOrdenados.filter((t) => tamanoIds.includes(t.id)) : [],
          extras: producto.esPersonalizable
            ? extras
                .filter((e) => e.disponible && extraIds.includes(e.id))
                .map((extra) => ({ id: extra.id, nombre: extra.nombre, precio: extra.precio }))
            : [],
          ingredientes: producto.esPersonalizable ? ingredientes.filter((i) => ingredienteIds.includes(i.id)) : [],
        })),
    }))
    .filter((categoria) => categoria.productos.length > 0)
}

// TEMPORAL: simula GET /api/carta
export async function obtenerCarta(): Promise<Carta> {
  await esperar(300)
  return armarCarta(leerCatalogo())
}
