import type {
  CierreCaja,
  DashboardDia,
  GrillaDiaHora,
  InformeCancelaciones,
  InformeEntrega,
  InformeProductos,
  RangoFechas,
  ResumenComparado,
  TiemposCocina,
  VentaPorMedio,
} from '../tipos/informes'
import { consulta, pedirApi } from './api'

// Cada informe es un endpoint: el back calcula todo con la base (venta = pedido ENTREGADO, agrupado por día comercial)
// y el front solo muestra el resultado. Todos son solo para ADMIN, salvo el cierre de caja (ADMIN y CAJA).

const delRango = ({ desde, hasta }: RangoFechas) => consulta({ desde, hasta })

// GET /api/informes/dashboard (el día de hoy)
export function obtenerDashboardDia(): Promise<DashboardDia> {
  return pedirApi<DashboardDia>('GET', '/informes/dashboard')
}

// 1. GET /api/informes/resumen?desde=&hasta= (con el período anterior de igual largo)
export function obtenerResumen(rango: RangoFechas): Promise<ResumenComparado> {
  return pedirApi<ResumenComparado>('GET', `/informes/resumen${delRango(rango)}`)
}

// 2. GET /api/informes/cierre-caja?fecha=
export function obtenerCierreCaja(fecha: string): Promise<CierreCaja> {
  return pedirApi<CierreCaja>('GET', `/informes/cierre-caja${consulta({ fecha })}`)
}

// 3. GET /api/informes/medios-pago
export function obtenerPorMedioPago(rango: RangoFechas): Promise<VentaPorMedio[]> {
  return pedirApi<VentaPorMedio[]>('GET', `/informes/medios-pago${delRango(rango)}`)
}

// 4. GET /api/informes/productos
export function obtenerProductos(rango: RangoFechas): Promise<InformeProductos> {
  return pedirApi<InformeProductos>('GET', `/informes/productos${delRango(rango)}`)
}

// 5. GET /api/informes/dia-hora
export function obtenerDiaHora(rango: RangoFechas): Promise<GrillaDiaHora> {
  return pedirApi<GrillaDiaHora>('GET', `/informes/dia-hora${delRango(rango)}`)
}

// 6. GET /api/informes/entrega
export function obtenerEntrega(rango: RangoFechas): Promise<InformeEntrega> {
  return pedirApi<InformeEntrega>('GET', `/informes/entrega${delRango(rango)}`)
}

// 7. GET /api/informes/tiempos
export function obtenerTiempos(rango: RangoFechas): Promise<TiemposCocina> {
  return pedirApi<TiemposCocina>('GET', `/informes/tiempos${delRango(rango)}`)
}

// 8. GET /api/informes/cancelaciones
export function obtenerCancelaciones(rango: RangoFechas): Promise<InformeCancelaciones> {
  return pedirApi<InformeCancelaciones>('GET', `/informes/cancelaciones${delRango(rango)}`)
}
