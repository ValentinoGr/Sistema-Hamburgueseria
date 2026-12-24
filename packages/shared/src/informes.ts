// Formas de respuesta del dashboard y los informes.
// Venta = pedido ENTREGADO. Todo se agrupa por día comercial (Pedido.fecha).
// Los informes reciben ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD (las dos puntas incluidas; si faltan, hoy).
import type { EstadoPedido, MedioPago, MotivoCancelacion, TipoEntrega } from './enums.js';

export interface RangoFechas {
  desde: string;
  hasta: string;
}

export interface VentaPorMedio {
  medioPago: MedioPago;
  pedidos: number;
  monto: number;
  porcentaje: number; // del monto total, entero
}

export interface VentaPorEntrega {
  tipoEntrega: TipoEntrega;
  pedidos: number;
  monto: number;
}

export interface ProductoVendido {
  nombre: string;
  categoria: string | null;
  unidades: number;
  facturacion: number;
}

// GET /api/informes/dashboard?fecha=YYYY-MM-DD
export interface DashboardDia {
  fecha: string;
  pedidos: number; // los del día que no se cancelaron
  enCurso: number;
  entregados: number;
  cancelados: number;
  facturacion: number; // lo cobrado de las ventas (productos y envíos)
  ticketPromedio: number;
  masVendidos: ProductoVendido[]; // top 5
  porMedioPago: VentaPorMedio[]; // solo los medios con ventas
  porEntrega: VentaPorEntrega[]; // siempre DELIVERY y RETIRO
}

// 1. GET /api/informes/resumen
export interface ResumenPeriodo {
  pedidos: number; // ventas
  facturacionProductos: number;
  envios: number;
  total: number;
  ticketPromedio: number;
  cancelados: number;
  enCurso: number;
}

export interface ResumenComparado {
  actual: ResumenPeriodo;
  anterior: ResumenPeriodo;
  rangoAnterior: RangoFechas; // mismo largo, termina el día antes de "desde"
}

// 2. GET /api/informes/cierre-caja?fecha=YYYY-MM-DD
export interface PedidoPendienteCaja {
  numero: number;
  clienteNombre: string;
  medioPago: MedioPago;
  total: number;
}

export interface CierreCaja {
  fecha: string;
  pedidosEntregados: number;
  efectivoEsperado: number; // efectivo de pedidos entregados con el pago confirmado
  transferenciasConfirmadas: number;
  mercadoPago: number;
  transferenciasPendientes: { monto: number; pedidos: PedidoPendienteCaja[] };
}

// 3. GET /api/informes/medios-pago -> VentaPorMedio[]

// 4. GET /api/informes/productos
export interface ExtraVendido {
  nombre: string;
  cantidad: number;
  monto: number;
}

export interface InformeProductos {
  categorias: string[]; // para el filtro
  productos: ProductoVendido[]; // de más a menos vendidos
  extras: ExtraVendido[];
  casiSinVentas: ProductoVendido[]; // los 5 activos que menos vendieron, incluso con cero
}

// 5. GET /api/informes/dia-hora (sin cancelados, por hora de creación en Argentina)
export interface GrillaDiaHora {
  franjas: string[];
  filas: { dia: string; valores: number[] }[]; // de lunes a domingo
  maximo: number;
}

// 6. GET /api/informes/entrega
export interface VentaPorZona {
  zona: string;
  pedidos: number;
  envioCobrado: number;
}

export interface InformeEntrega {
  porEntrega: VentaPorEntrega[];
  porZona: VentaPorZona[];
}

// 7. GET /api/informes/tiempos (sin cancelados; sale de PedidoCambioEstado)
export interface TiemposCocina {
  pedidosMedidos: number;
  minutosNuevoListo: number | null;
  minutosNuevoEntregado: number | null;
  porcentajeDemorados: number; // tardaron en estar LISTO más que minutosAlerta
  minutosAlerta: number;
}

// 8. GET /api/informes/cancelaciones
export interface CancelacionDetalle {
  numero: number;
  fecha: string;
  total: number;
  motivo: MotivoCancelacion | null;
  detalle: string | null;
  canceladoPor: string | null;
}

export interface InformeCancelaciones {
  cantidad: number;
  monto: number;
  porMotivo: { motivo: MotivoCancelacion; cantidad: number; monto: number }[];
  detalle: CancelacionDetalle[]; // del más nuevo al más viejo
}

// Estados que cuentan como "en curso" (ni entregado ni cancelado)
export type EstadoEnCurso = Exclude<EstadoPedido, 'ENTREGADO' | 'CANCELADO'>;
