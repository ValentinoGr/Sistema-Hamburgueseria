// Formas de respuesta del dashboard y los informes (ADMIN).
// Venta = pedido ENTREGADO. Todo se agrupa por día comercial (Pedido.fecha).
import type { EstadoPedido, MedioPago, TipoEntrega } from './enums.js';

export interface TotalesVentas {
  pedidos: number; // cantidad de ventas
  facturacion: number; // total cobrado (productos + envíos)
  facturacionProductos: number; // suma de subtotales
  envios: number; // suma de costos de envío
  ticketPromedio: number; // facturacion / pedidos, redondeado
}

export interface ProductoVendido {
  nombre: string;
  unidades: number;
  monto: number;
}

export interface VentasPorMedioPago {
  medioPago: MedioPago;
  pedidos: number;
  monto: number;
}

export interface VentasPorTipoEntrega {
  tipoEntrega: TipoEntrega;
  pedidos: number;
  monto: number;
}

// GET /api/informes/dashboard?fecha=YYYY-MM-DD
export interface Dashboard {
  fecha: string;
  ventas: TotalesVentas;
  enCurso: number; // pedidos no entregados ni cancelados
  cancelados: number;
  masVendidos: ProductoVendido[]; // top 5
  porMedioPago: VentasPorMedioPago[];
  porTipoEntrega: VentasPorTipoEntrega[];
}

// GET /api/informes/resumen?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
export interface ResumenPeriodo {
  desde: string;
  hasta: string;
  ventas: TotalesVentas;
  cancelados: { pedidos: number; monto: number };
  enCurso: number;
  // Mismo largo de período, inmediatamente antes
  anterior: {
    desde: string;
    hasta: string;
    ventas: TotalesVentas;
    cancelados: { pedidos: number; monto: number };
  };
  // Variación porcentual contra el período anterior (null si el anterior fue 0)
  variacion: {
    facturacion: number | null;
    pedidos: number | null;
    ticketPromedio: number | null;
  };
}

export interface PedidoPendienteDePago {
  id: number;
  numero: number;
  clienteNombre: string;
  total: number;
  estado: EstadoPedido;
  creadoEn: string;
}

// GET /api/informes/cierre-caja?fecha=YYYY-MM-DD
export interface CierreCaja {
  fecha: string;
  efectivoEsperado: number; // ventas en efectivo
  pedidosEfectivo: number;
  transferenciasConfirmadas: number; // monto
  pedidosTransferenciaConfirmados: number;
  transferenciasPendientes: number; // monto
  pendientes: PedidoPendienteDePago[];
}
