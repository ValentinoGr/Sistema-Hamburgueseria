import type { Extra, Ingrediente, Producto, Tamano } from '../tipos/carta'
import type {
  CambioEstado,
  EstadoPedido,
  ItemPersonal,
  MedioPago,
  MotivoCancelacion,
  PedidoPersonal,
  PedidoSeguimiento,
  TipoEntrega,
} from '../tipos/pedido'
import { diaComercial } from '../utilidades/fechas'
import { pasosDelPedido } from '../utilidades/estados'
import { guardarAlmacen, leerAlmacen } from './almacen'
import { armarCarta } from './carta'
import { leerCatalogo } from './catalogoSimulado'
import { leerLocal } from './localSimulado'

// TEMPORAL: la "base de datos" de pedidos, guardada en el navegador. La comparten TODAS las pantallas:
// el checkout y la caja crean pedidos, la cocina los avanza, el seguimiento los muestra, y el admin los lista
// y arma los informes. Se borra cuando exista la API real, donde esto lo resuelve la base de datos.

const CLAVE = 'burgerpinta:pedidos-v3'

// ---- Lectura y escritura ----

// La primera vez que se lee, se generan unos días de pedidos de ejemplo y se guardan
export function leerPedidos(): PedidoPersonal[] {
  const guardados = leerAlmacen<PedidoPersonal[] | null>(CLAVE, () => null, Array.isArray)
  if (guardados) return guardados
  const iniciales = generarSemilla()
  guardarAlmacen(CLAVE, iniciales)
  return iniciales
}

export function agregarPedido(pedido: PedidoPersonal) {
  guardarAlmacen(CLAVE, [...leerPedidos(), pedido])
}

// Cambia un pedido y lo guarda. `cambiar` recibe el pedido actual y devuelve el nuevo.
export function modificarPedido(id: number, cambiar: (actual: PedidoPersonal) => PedidoPersonal): PedidoPersonal {
  const pedidos = leerPedidos()
  const actual = pedidos.find((pedido) => pedido.id === id)
  if (!actual) throw new Error('El pedido no existe.')
  const nuevo = cambiar(actual)
  guardarAlmacen(
    CLAVE,
    pedidos.map((pedido) => (pedido.id === id ? nuevo : pedido)),
  )
  return nuevo
}

// ---- Conversiones ----

// Lo que ve el cliente en el seguimiento: sin teléfono ni ids internos
export function aSeguimiento(pedido: PedidoPersonal): PedidoSeguimiento {
  return {
    numero: pedido.numero,
    fecha: pedido.fecha,
    estado: pedido.estado,
    creadoEn: pedido.creadoEn,
    clienteNombre: pedido.clienteNombre,
    tipoEntrega: pedido.tipoEntrega,
    zonaNombre: pedido.zona?.nombre ?? null,
    direccion: pedido.direccion,
    medioPago: pedido.medioPago,
    estadoPago: pedido.estadoPago,
    motivoCancelacion: pedido.motivoCancelacion,
    subtotal: pedido.subtotal,
    costoEnvio: pedido.costoEnvio,
    total: pedido.total,
    items: pedido.items.map((item) => ({
      nombreProducto: item.nombreProducto,
      tamanoNombre: item.tamanoNombre,
      cantidad: item.cantidad,
      extras: item.extras.map((extra) => extra.nombre),
      sinIngredientes: item.sinIngredientes,
      nota: item.nota,
      precioTotal: item.precioTotal,
    })),
    historial: pedido.historial,
  }
}

// Arma un ítem del pedido guardando nombres y precios de este momento (el "snapshot": si después cambia la carta, el pedido no)
export function armarItemPersonal(
  id: number,
  producto: Producto,
  tamano: Tamano | null,
  extras: Extra[],
  sinIngredientes: Ingrediente[],
  nota: string | null,
  cantidad: number,
): ItemPersonal {
  const precioUnitario = producto.precio + (tamano?.precioAdicional ?? 0) // sin extras, como en el modelo del back
  const sumaExtras = extras.reduce((suma, extra) => suma + extra.precio, 0)
  return {
    id,
    nombreProducto: producto.nombre,
    tamanoNombre: tamano?.nombre ?? null,
    cantidad,
    precioUnitario,
    extras: extras.map(({ nombre, precio }) => ({ nombre, precio })),
    sinIngredientes: sinIngredientes.map((ingrediente) => ingrediente.nombre),
    nota,
    precioTotal: (precioUnitario + sumaExtras) * cantidad,
  }
}

// ---- Datos de ejemplo ----

const DIAS_DE_HISTORIAL = 14
const NOMBRES = ['Martín', 'Sofía', 'Diego', 'Camila', 'Nicolás', 'Lucía', 'Julián', 'Valeria', 'Franco', 'Agustina', 'Tomás', 'Florencia', 'Matías', 'Carolina', 'Santiago', 'Paula', 'Ezequiel', 'Julieta']
const CALLES = ['San Martín', 'Belgrano', 'Mitre', 'Rivadavia', 'Sarmiento', 'Alsina', 'Moreno', 'Urquiza']
const MOTIVOS_CANCELACION: MotivoCancelacion[] = ['CLIENTE_DESISTIO', 'SIN_STOCK', 'PAGO_NO_RECIBIDO', 'OTRO']

// Un generador de números "al azar" que siempre da la misma secuencia: así los datos de ejemplo no cambian entre cargas
function crearAzar(semilla: number): () => number {
  let estado = semilla
  return () => {
    estado = (estado + 0x6d2b79f5) | 0
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Plantilla {
  creadoEn: Date
  estadoFinal: EstadoPedido
  minutosAtras: number | null // en los pedidos que "están en curso": hace cuánto entraron
  tipoEntrega?: TipoEntrega
}

function generarSemilla(): PedidoPersonal[] {
  const azar = crearAzar(20260101)
  const entero = (hasta: number) => Math.floor(azar() * hasta)
  // Elige uno de la lista, con preferencia por los primeros (así hay productos que se venden mucho y otros casi nada)
  const elegirSesgado = <T>(lista: T[]): T => lista[Math.floor(azar() * azar() * lista.length)]
  const elegir = <T>(lista: T[]): T => lista[entero(lista.length)]

  const productos = armarCarta(leerCatalogo())
    .flatMap((categoria) => categoria.productos)
    .filter((producto) => producto.disponible)
  const { configuracion, zonas } = leerLocal()
  const zonasActivas = zonas.filter((zona) => zona.activa)
  const ahora = new Date()

  // 1. Cuándo entró cada pedido
  const plantillas: Plantilla[] = []
  for (let atras = DIAS_DE_HISTORIAL; atras >= 0; atras--) {
    const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - atras)
    const finDeSemana = dia.getDay() === 5 || dia.getDay() === 6
    const cantidad = finDeSemana ? 16 + entero(10) : 8 + entero(7)
    for (let i = 0; i < cantidad; i++) {
      const almuerzo = azar() < 0.25
      const minutosDelDia = almuerzo ? 720 + entero(150) : 1170 + entero(255) // 12:00-14:30 o 19:30-23:45
      const creadoEn = new Date(dia.getTime() + minutosDelDia * 60000)
      if (creadoEn.getTime() > ahora.getTime() - 40 * 60000) continue // los de hoy: solo los que ya terminaron
      const cancelado = azar() < 0.05
      plantillas.push({ creadoEn, estadoFinal: cancelado ? 'CANCELADO' : 'ENTREGADO', minutosAtras: null })
    }
  }
  // Algunos pedidos en curso, para que la cocina no arranque vacía (uno demorado, para ver la alerta)
  const enCurso: [number, EstadoPedido, TipoEntrega][] = [
    [2, 'NUEVO', 'DELIVERY'],
    [5, 'NUEVO', 'RETIRO'],
    [14, 'EN_PREPARACION', 'RETIRO'],
    [24, 'EN_PREPARACION', 'DELIVERY'],
    [18, 'LISTO', 'RETIRO'],
    [27, 'EN_CAMINO', 'DELIVERY'],
  ]
  for (const [minutos, estadoFinal, tipoEntrega] of enCurso) {
    plantillas.push({
      creadoEn: new Date(ahora.getTime() - minutos * 60000),
      estadoFinal,
      minutosAtras: minutos,
      tipoEntrega,
    })
  }
  plantillas.sort((a, b) => a.creadoEn.getTime() - b.creadoEn.getTime())

  // 2. Cada pedido completo. El número se reinicia cada día comercial.
  const ultimoNumero = new Map<string, number>()
  let idItem = 1
  return plantillas.map((plantilla, indice) => {
    const { creadoEn, estadoFinal, minutosAtras } = plantilla
    const fecha = diaComercial(creadoEn, configuracion.horaCorteDia)
    const numero = (ultimoNumero.get(fecha) ?? 0) + 1
    ultimoNumero.set(fecha, numero)

    const tipoEntrega: TipoEntrega = plantilla.tipoEntrega ?? (azar() < 0.55 ? 'DELIVERY' : 'RETIRO')
    const zona = tipoEntrega === 'DELIVERY' && zonasActivas.length > 0 ? elegir(zonasActivas) : null
    const medioPago: MedioPago = azar() < 0.6 ? 'TRANSFERENCIA' : 'EFECTIVO'

    const cantidadItems = 1 + (azar() < 0.4 ? 1 : 0) + (azar() < 0.12 ? 1 : 0)
    const items: ItemPersonal[] = []
    for (let i = 0; i < cantidadItems; i++) {
      const producto = elegirSesgado(productos)
      const tamano = producto.tamanos.length > 0 ? elegirSesgado(producto.tamanos) : null
      const extras = producto.extras.filter(() => azar() < 0.2).slice(0, 2)
      const sin = producto.ingredientes.length > 0 && azar() < 0.2 ? [elegir(producto.ingredientes)] : []
      const nota = azar() < 0.05 ? 'Bien cocida' : null
      items.push(armarItemPersonal(idItem++, producto, tamano, extras, sin, nota, azar() < 0.2 ? 2 : 1))
    }
    const subtotal = items.reduce((suma, item) => suma + item.precioTotal, 0)
    const costoEnvio = zona?.costo ?? 0

    // Historial de estados: cada paso tarda un rato. En los pedidos en curso se reparten dentro de los minutos que pasaron.
    const historial: CambioEstado[] = [{ estado: 'NUEVO', en: creadoEn.toISOString() }]
    const pasos = pasosDelPedido(tipoEntrega)
    let instante = creadoEn.getTime()
    const avanzarA = (estado: EstadoPedido, minutos: number) => {
      instante += minutos * 60000
      historial.push({ estado, en: new Date(instante).toISOString() })
    }
    let motivoCancelacion: MotivoCancelacion | null = null
    if (estadoFinal === 'CANCELADO') {
      if (azar() < 0.5) avanzarA('EN_PREPARACION', 1 + azar() * 4)
      avanzarA('CANCELADO', 2 + azar() * 12)
      motivoCancelacion = elegir(MOTIVOS_CANCELACION)
    } else if (minutosAtras !== null) {
      const hechos = pasos.indexOf(estadoFinal)
      for (let paso = 1; paso <= hechos; paso++) avanzarA(pasos[paso], (minutosAtras * 0.85) / hechos)
    } else {
      for (let paso = 1; paso < pasos.length; paso++) {
        const estado = pasos[paso]
        if (estado === 'EN_PREPARACION') avanzarA(estado, 1 + azar() * 5)
        else if (estado === 'LISTO') avanzarA(estado, 5 + azar() * 15) // algunos pasan los 20 minutos
        else if (estado === 'EN_CAMINO') avanzarA(estado, 1 + azar() * 4)
        else avanzarA(estado, tipoEntrega === 'DELIVERY' ? 10 + azar() * 25 : 2 + azar() * 13)
      }
    }
    const ultimoCambio = historial[historial.length - 1].en

    // Pago: las transferencias de los últimos días pueden seguir sin confirmar
    const reciente = ahora.getTime() - creadoEn.getTime() < 2 * 86400000
    let estadoPago: PedidoPersonal['estadoPago'] = 'PENDIENTE'
    if (estadoFinal === 'ENTREGADO') {
      estadoPago = medioPago === 'TRANSFERENCIA' && reciente && azar() < 0.15 ? 'PENDIENTE' : 'CONFIRMADO'
    } else if (estadoFinal === 'CANCELADO') {
      estadoPago = motivoCancelacion === 'PAGO_NO_RECIBIDO' ? 'RECHAZADO' : 'PENDIENTE'
    } else if (medioPago === 'TRANSFERENCIA' && azar() < 0.5) {
      estadoPago = 'CONFIRMADO'
    }

    return {
      id: indice + 1,
      numero,
      fecha,
      tokenSeguimiento: `simulado-${indice + 1}`,
      origen: azar() < 0.15 ? 'CAJA' : 'WEB',
      estado: estadoFinal,
      creadoEn: creadoEn.toISOString(),
      actualizadoEn: ultimoCambio,
      clienteNombre: elegir(NOMBRES),
      clienteTelefono: `11${String(10000000 + entero(89999999))}`,
      tipoEntrega,
      zona: zona ? { id: zona.id, nombre: zona.nombre } : null,
      direccion: zona ? `${elegir(CALLES)} ${100 + entero(2000)}` : null,
      medioPago,
      estadoPago,
      pagoConfirmadoEn: estadoPago === 'CONFIRMADO' ? ultimoCambio : null,
      motivoCancelacion,
      detalleCancelacion: null,
      canceladoPor: estadoFinal === 'CANCELADO' ? elegir(['Dueño', 'Caja']) : null,
      subtotal,
      costoEnvio,
      total: subtotal + costoEnvio,
      items,
      historial,
    }
  })
}
