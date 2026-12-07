import type { MedioPago, MotivoCancelacion, TipoEntrega } from './pedido'

// Lo que devuelven el dashboard y los informes. En el back real los calcula la base de datos (queries agregadas);
// el front solo los muestra. TEMPORAL: la forma exacta se confirma con el back.
// Una "venta" es un pedido ENTREGADO. Los que están en curso se cuentan aparte, y los cancelados solo en su informe.

// Un rango de días comerciales, "YYYY-MM-DD", con los dos extremos incluidos
export interface RangoFechas {
  desde: string
  hasta: string
}

export interface VentaPorMedio {
  medioPago: MedioPago
  pedidos: number
  monto: number
  porcentaje: number // del monto total, entero
}

export interface VentaPorEntrega {
  tipoEntrega: TipoEntrega
  pedidos: number
  monto: number
}

export interface ProductoVendido {
  nombre: string
  categoria: string | null
  unidades: number
  facturacion: number
}

export interface DashboardDia {
  fecha: string
  pedidos: number // los del día que no se cancelaron
  enCurso: number
  entregados: number
  cancelados: number
  facturacion: number // lo cobrado de las ventas (productos y envíos)
  ticketPromedio: number
  masVendidos: ProductoVendido[]
  porMedioPago: VentaPorMedio[]
  porEntrega: VentaPorEntrega[]
}

// 1. Resumen por período
export interface ResumenPeriodo {
  pedidos: number // ventas (entregados)
  facturacionProductos: number
  envios: number // lo cobrado de envíos, separado de los productos
  total: number
  ticketPromedio: number
  cancelados: number
  enCurso: number
}

export interface ResumenComparado {
  actual: ResumenPeriodo
  anterior: ResumenPeriodo
  rangoAnterior: RangoFechas // el período de igual largo que termina justo antes
}

// 2. Cierre de caja
export interface PedidoPendienteCaja {
  numero: number
  clienteNombre: string
  medioPago: MedioPago
  total: number
}

export interface CierreCaja {
  fecha: string
  pedidosEntregados: number
  efectivoEsperado: number // lo que tendría que haber en la caja
  transferenciasConfirmadas: number
  mercadoPago: number
  transferenciasPendientes: { monto: number; pedidos: PedidoPendienteCaja[] }
}

// 4. Productos más vendidos
export interface ExtraPedido {
  nombre: string
  cantidad: number
  monto: number
}

export interface InformeProductos {
  categorias: string[] // para el filtro
  productos: ProductoVendido[] // de más a menos vendidos
  extras: ExtraPedido[]
  casiSinVentas: ProductoVendido[] // los activos que menos se vendieron, incluso con cero unidades
}

// 5. Por día y hora
export interface GrillaDiaHora {
  franjas: string[]
  filas: { dia: string; valores: number[] }[]
  maximo: number // el valor más alto de la grilla, para graduar el color
}

// 6. Delivery vs retiro y por zona
export interface VentaPorZona {
  zona: string
  pedidos: number
  envioCobrado: number
}

export interface InformeEntrega {
  porEntrega: VentaPorEntrega[]
  porZona: VentaPorZona[]
}

// 7. Tiempos de cocina
export interface TiemposCocina {
  pedidosMedidos: number
  minutosNuevoListo: number | null // promedio, null si no hay datos
  minutosNuevoEntregado: number | null
  porcentajeDemorados: number // los que tardaron en estar listos más que `minutosAlerta`
  minutosAlerta: number
}

// 8. Cancelaciones
export interface CancelacionDetalle {
  numero: number
  fecha: string
  total: number
  motivo: MotivoCancelacion | null
  detalle: string | null
  canceladoPor: string | null
}

export interface InformeCancelaciones {
  cantidad: number
  monto: number
  porMotivo: { motivo: MotivoCancelacion; cantidad: number; monto: number }[]
  detalle: CancelacionDetalle[]
}
