import type {
  EstadoPago,
  EstadoPedido,
  MedioPago,
  MotivoCancelacion,
  OrigenPedido,
  TipoEntrega,
} from './enums.js';

// ---------- Lo que manda el front al crear un pedido (POST /api/pedidos) ----------

export interface ItemPedidoNuevo {
  productoId: number;
  tamanoId?: number | null;
  extraIds?: number[];
  sinIngredienteIds?: number[];
  nota?: string;
  cantidad: number;
}

export interface PedidoNuevo {
  clienteNombre: string;
  clienteTelefono: string;
  tipoEntrega: TipoEntrega;
  zonaEnvioId?: number;
  direccion?: string;
  medioPago: MedioPago;
  items: ItemPedidoNuevo[];
}

// Respuesta de POST /api/pedidos
export interface PedidoCreado {
  numero: number;
  fecha: string; // día comercial "YYYY-MM-DD"
  tokenSeguimiento: string;
  estado: EstadoPedido;
  subtotal: number;
  costoEnvio: number;
  total: number;
}

// ---------- Seguimiento del cliente (sin ids internos) ----------

export interface ItemSeguimiento {
  nombreProducto: string;
  tamanoNombre: string | null;
  cantidad: number;
  extras: string[];
  sinIngredientes: string[];
  nota: string | null;
  precioTotal: number; // (precioUnitario + extras) x cantidad
}

// GET /api/pedidos/seguimiento/:token y evento 'pedido:estado' de la sala del cliente
export interface PedidoSeguimiento {
  numero: number;
  fecha: string;
  estado: EstadoPedido;
  tipoEntrega: TipoEntrega;
  medioPago: MedioPago;
  estadoPago: EstadoPago;
  items: ItemSeguimiento[];
  subtotal: number;
  costoEnvio: number;
  total: number;
  creadoEn: string; // ISO 8601
}

// ---------- Vista del personal (cocina, caja, admin) ----------

export interface ExtraPedido {
  nombre: string;
  precio: number;
}

export interface ItemPedido {
  id: number;
  productoId: number | null;
  nombreProducto: string;
  tamanoNombre: string | null;
  precioUnitario: number; // precio base + adicional del tamaño
  cantidad: number;
  nota: string | null;
  extras: ExtraPedido[];
  sinIngredientes: string[];
  precioTotal: number;
}

// GET /api/pedidos, GET /api/pedidos/:id y eventos 'pedido:nuevo' / 'pedido:estado' / 'pedido:pago' del personal
export interface Pedido {
  id: number;
  numero: number;
  fecha: string;
  tokenSeguimiento: string;
  origen: OrigenPedido;
  clienteNombre: string;
  clienteTelefono: string;
  tipoEntrega: TipoEntrega;
  zonaEnvio: { id: number; nombre: string } | null;
  direccion: string | null;
  medioPago: MedioPago;
  estadoPago: EstadoPago;
  pagoConfirmadoEn: string | null;
  estado: EstadoPedido;
  motivoCancelacion: MotivoCancelacion | null;
  detalleCancelacion: string | null;
  subtotal: number;
  costoEnvio: number;
  total: number;
  items: ItemPedido[];
  creadoEn: string;
  actualizadoEn: string;
}

// Body de PATCH /api/pedidos/:id/estado
export interface CambioEstadoPedido {
  estado: EstadoPedido;
  motivoCancelacion?: MotivoCancelacion;
  detalleCancelacion?: string;
}

// Body de PATCH /api/pedidos/:id/pago
export interface CambioPagoPedido {
  estadoPago: 'CONFIRMADO' | 'RECHAZADO';
}
