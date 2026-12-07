import type { Extra, Ingrediente, Tamano } from './carta'
import type { HorarioAtencion, ZonaEnvio } from './pedido'

// Tipos del panel de administración.
// TEMPORAL: cuando exista packages/shared, los que correspondan se reemplazan por un import de ahí.

export interface CategoriaAdmin {
  id: number
  nombre: string
  orden: number // en qué posición aparece en la carta (1 = primera)
  activa: boolean // false = la categoría y sus productos no aparecen en la carta
}

export interface DatosCategoria {
  nombre: string
}

export type CambiosCategoria = Partial<DatosCategoria & { activa: boolean }>

// Un extra tal como lo ve el admin: además del precio, si está disponible hoy (si no, no aparece al personalizar)
export interface ExtraAdmin extends Extra {
  disponible: boolean
}

// Lo que ve el admin de un producto. A diferencia de la carta pública, no trae los tamaños, extras e ingredientes
// completos sino solo sus ids: cuáles ofrece este producto (son las "tablas puente" del modelo de datos).
export interface ProductoAdmin {
  id: number
  categoriaId: number
  nombre: string
  descripcion: string | null
  precio: number // pesos enteros
  imagenUrl: string | null
  disponible: boolean // false = "Sin stock por hoy"
  activo: boolean // false = baja lógica: no aparece en la carta, pero el producto no se borra
  esPersonalizable: boolean // si es false, los ids de abajo no se usan
  tamanoIds: number[]
  extraIds: number[]
  ingredienteIds: number[]
}

// Los datos que se completan en el formulario de producto
export interface DatosProducto {
  nombre: string
  descripcion: string | null
  precio: number
  categoriaId: number
  imagenUrl: string | null
  esPersonalizable: boolean
  tamanoIds: number[]
  extraIds: number[]
  ingredienteIds: number[]
}

// Cualquier subconjunto de campos. Es lo que se manda en un PATCH: solo lo que cambia.
export type CambiosProducto = Partial<DatosProducto & { disponible: boolean; activo: boolean }>

// Lo que se completa al crear o editar cada tipo de opción (el id lo pone el back)
export type DatosTamano = Omit<Tamano, 'id'>
export type DatosExtra = Omit<ExtraAdmin, 'id'>
export type DatosIngrediente = Omit<Ingrediente, 'id'>

export interface CatalogoAdmin {
  categorias: CategoriaAdmin[] // ya ordenadas por `orden`
  productos: ProductoAdmin[]
  tamanos: Tamano[]
  extras: ExtraAdmin[]
  ingredientes: Ingrediente[]
}

// ---- Local: zonas de envío y configuración ----

// Una zona tal como la ve el admin: además del costo, si está activa (si no, el cliente no la puede elegir)
export interface ZonaAdmin extends ZonaEnvio {
  activa: boolean
}

export type DatosZona = Omit<ZonaAdmin, 'id'>

export interface ConfiguracionLocal {
  nombreLocal: string
  telefono: string
  aliasTransferencia: string
  cbu: string | null
  minutosAlerta: number // a partir de cuántos minutos la cocina marca un ticket en rojo
  horaCorteDia: string // "HH:mm": antes de esta hora, un pedido cuenta para el día comercial anterior
  pedidosPausados: boolean // el dueño frena los pedidos a mano, aunque el local esté en horario
  horarios: HorarioAtencion[] // varios turnos por día
}

// Los datos que se editan en el formulario del local (los horarios y la pausa tienen su propia sección)
export type DatosLocal = Omit<ConfiguracionLocal, 'pedidosPausados' | 'horarios'>

export interface LocalAdmin {
  configuracion: ConfiguracionLocal
  zonas: ZonaAdmin[]
}
