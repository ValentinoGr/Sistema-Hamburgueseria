import type { DatosExtra, DatosIngrediente, DatosTamano, ExtraAdmin } from '../tipos/admin'
import type { Ingrediente, Tamano } from '../tipos/carta'
import { esperar } from '../utilidades/tiempo'
import { guardarCatalogo, leerCatalogo } from './catalogoSimulado'

// TEMPORAL: simulan la API de las opciones de personalización. Los endpoints son una PROPUESTA para confirmar
// con el back (todos requieren el token de un ADMIN). Cada tipo tiene los mismos cuatro:
//   GET    /api/tamanos | /api/extras | /api/ingredientes
//   POST   /api/tamanos | ...              -> crea
//   PATCH  /api/tamanos/:id | ...          -> cambia los campos que se mandan (en extras, también { disponible })
//   DELETE /api/tamanos/:id | ...          -> elimina y lo saca de los productos que lo usaban
// Los productos eligen cuáles ofrecen mandando tamanoIds, extraIds e ingredienteIds en POST/PATCH /api/productos.
// El back real responde 400 con { errors: [{ campo, mensaje }] }. Acá lanzamos un Error simple.

function siguienteId(lista: { id: number }[]): number {
  return Math.max(0, ...lista.map((elemento) => elemento.id)) + 1
}

function validarNombre(nombre: string, lista: { id: number; nombre: string }[], id: number | null, tipo: string) {
  if (nombre.trim().length < 2) throw new Error('El nombre es obligatorio.')
  const repetido = lista.some((otro) => otro.id !== id && otro.nombre.toLowerCase() === nombre.trim().toLowerCase())
  if (repetido) throw new Error(`Ya existe ${tipo} con ese nombre.`)
}

function validarMonto(monto: number, etiqueta: string, minimo: number) {
  if (!Number.isInteger(monto) || monto < minimo) {
    throw new Error(`${etiqueta} tiene que ser un número entero${minimo > 0 ? ' mayor a cero' : ''}.`)
  }
}

// ---- Tamaños ----

export async function guardarTamano(id: number | null, datos: DatosTamano): Promise<Tamano> {
  await esperar(300)
  const catalogo = leerCatalogo()
  validarNombre(datos.nombre, catalogo.tamanos, id, 'un tamaño')
  validarMonto(datos.precioAdicional, 'El adicional', 0)
  const guardado: Tamano = { id: id ?? siguienteId(catalogo.tamanos), nombre: datos.nombre.trim(), precioAdicional: datos.precioAdicional }
  const existe = catalogo.tamanos.some((tamano) => tamano.id === id)
  if (id !== null && !existe) throw new Error('El tamaño no existe.')
  guardarCatalogo({
    ...catalogo,
    tamanos: id === null ? [...catalogo.tamanos, guardado] : catalogo.tamanos.map((t) => (t.id === id ? guardado : t)),
  })
  return guardado
}

export async function eliminarTamano(id: number): Promise<void> {
  await esperar(300)
  const catalogo = leerCatalogo()
  guardarCatalogo({
    ...catalogo,
    tamanos: catalogo.tamanos.filter((tamano) => tamano.id !== id),
    productos: catalogo.productos.map((p) => ({ ...p, tamanoIds: p.tamanoIds.filter((x) => x !== id) })),
  })
}

// ---- Extras ----

export async function guardarExtra(id: number | null, datos: DatosExtra): Promise<ExtraAdmin> {
  await esperar(300)
  const catalogo = leerCatalogo()
  validarNombre(datos.nombre, catalogo.extras, id, 'un extra')
  validarMonto(datos.precio, 'El precio', 1)
  const guardado: ExtraAdmin = { id: id ?? siguienteId(catalogo.extras), nombre: datos.nombre.trim(), precio: datos.precio, disponible: datos.disponible }
  const existe = catalogo.extras.some((extra) => extra.id === id)
  if (id !== null && !existe) throw new Error('El extra no existe.')
  guardarCatalogo({
    ...catalogo,
    extras: id === null ? [...catalogo.extras, guardado] : catalogo.extras.map((e) => (e.id === id ? guardado : e)),
  })
  return guardado
}

export async function eliminarExtra(id: number): Promise<void> {
  await esperar(300)
  const catalogo = leerCatalogo()
  guardarCatalogo({
    ...catalogo,
    extras: catalogo.extras.filter((extra) => extra.id !== id),
    productos: catalogo.productos.map((p) => ({ ...p, extraIds: p.extraIds.filter((x) => x !== id) })),
  })
}

// ---- Ingredientes (los que el cliente puede sacar) ----

export async function guardarIngrediente(id: number | null, datos: DatosIngrediente): Promise<Ingrediente> {
  await esperar(300)
  const catalogo = leerCatalogo()
  validarNombre(datos.nombre, catalogo.ingredientes, id, 'un ingrediente')
  const guardado: Ingrediente = { id: id ?? siguienteId(catalogo.ingredientes), nombre: datos.nombre.trim() }
  const existe = catalogo.ingredientes.some((ingrediente) => ingrediente.id === id)
  if (id !== null && !existe) throw new Error('El ingrediente no existe.')
  guardarCatalogo({
    ...catalogo,
    ingredientes:
      id === null ? [...catalogo.ingredientes, guardado] : catalogo.ingredientes.map((i) => (i.id === id ? guardado : i)),
  })
  return guardado
}

export async function eliminarIngrediente(id: number): Promise<void> {
  await esperar(300)
  const catalogo = leerCatalogo()
  guardarCatalogo({
    ...catalogo,
    ingredientes: catalogo.ingredientes.filter((ingrediente) => ingrediente.id !== id),
    productos: catalogo.productos.map((p) => ({ ...p, ingredienteIds: p.ingredienteIds.filter((x) => x !== id) })),
  })
}
