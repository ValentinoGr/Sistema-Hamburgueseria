import type { EstadoPedido,MedioPago,TipoEntrega } from "./enums.js"


export interface ItemPedidoNuevo{
    productoId: number;
    tamanoId?: number,
    extraIds?: number[];
    sinIngredienteIds?: number[],
    nota?: string;
    cantidad: number;
}

export interface PedidoNuevo{
    clienteNombre: string;
    clienteTelefono: string;
    tipoEntrega: TipoEntrega;
    zonaEnvioId?: number;
    direccion?: string;
    medioPago: MedioPago;
    items: ItemPedidoNuevo[];
}


export interface PedidoCreado{
    numero: number;
    fecha: string;
    tokenSeguimiento: string;
    estado:EstadoPedido;
    subtotal: number;
    costoEnvio: number;
    total: number;
}