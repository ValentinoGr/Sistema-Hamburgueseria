import { useCallback, useState, type ReactNode } from 'react'
import { useInforme } from '../hooks/useInforme'
import {
  obtenerCancelaciones,
  obtenerCierreCaja,
  obtenerDiaHora,
  obtenerEntrega,
  obtenerPorMedioPago,
  obtenerProductos,
  obtenerResumen,
  obtenerTiempos,
} from '../servicios/informes'
import { NOMBRES_ENTREGA, NOMBRES_MEDIO_PAGO, NOMBRES_MOTIVO } from '../utilidades/etiquetas'
import { formatearFecha } from '../utilidades/fechas'
import { formatearPrecio, formatearVariacion } from '../utilidades/formato'
import BotonCsv from './BotonCsv'
import TablaInforme from './TablaInforme'
import TarjetaCifra from './TarjetaCifra'

// Las ocho vistas de la pantalla de informes. Cada una pide sus datos con useInforme y los muestra en tarjetas o tablas,
// con un botón para exportarlos a CSV. Todas reciben el período (desde, hasta); el cierre de caja, un solo día.

interface PeriodoProps {
  desde: string
  hasta: string
}

const GRILLA_TARJETAS = 'grid grid-cols-2 gap-3 md:grid-cols-4'
const subtitulo = 'mb-2 text-sm font-bold uppercase tracking-wide text-stone-500'

// Cargando / error, y si todo salió bien, el contenido
function Informe({ cargando, error, hayDatos, children }: { cargando: boolean; error: boolean; hayDatos: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      {cargando && !hayDatos && <p className="text-stone-600">Calculando...</p>}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No pudimos calcular el informe. Probá de nuevo.
        </p>
      )}
      {hayDatos && children}
    </div>
  )
}

// ---- 1. Resumen por período ----

export function VistaResumen({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerResumen({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div className={GRILLA_TARJETAS}>
            <TarjetaCifra titulo="Total cobrado" valor={formatearPrecio(datos.actual.total)} detalle={formatearVariacion(datos.actual.total, datos.anterior.total)} />
            <TarjetaCifra titulo="Pedidos entregados" valor={String(datos.actual.pedidos)} detalle={formatearVariacion(datos.actual.pedidos, datos.anterior.pedidos)} />
            <TarjetaCifra titulo="Ticket promedio" valor={formatearPrecio(datos.actual.ticketPromedio)} detalle={formatearVariacion(datos.actual.ticketPromedio, datos.anterior.ticketPromedio)} />
            <TarjetaCifra titulo="Cancelados" valor={String(datos.actual.cancelados)} detalle={formatearVariacion(datos.actual.cancelados, datos.anterior.cancelados)} />
          </div>
          <div className={GRILLA_TARJETAS}>
            <TarjetaCifra titulo="De productos" valor={formatearPrecio(datos.actual.facturacionProductos)} />
            <TarjetaCifra titulo="De envíos" valor={formatearPrecio(datos.actual.envios)} />
            <TarjetaCifra titulo="En curso ahora" valor={String(datos.actual.enCurso)} />
          </div>
          <p className="text-sm text-stone-600">
            Comparado con el período anterior ({formatearFecha(datos.rangoAnterior.desde)} al {formatearFecha(datos.rangoAnterior.hasta)}). Una venta es un pedido entregado.
          </p>
          <BotonCsv
            nombreArchivo={`resumen-${desde}-${hasta}`}
            filas={[
              ['Dato', 'Período', 'Período anterior'],
              ['Total cobrado', datos.actual.total, datos.anterior.total],
              ['Productos', datos.actual.facturacionProductos, datos.anterior.facturacionProductos],
              ['Envios', datos.actual.envios, datos.anterior.envios],
              ['Pedidos entregados', datos.actual.pedidos, datos.anterior.pedidos],
              ['Ticket promedio', datos.actual.ticketPromedio, datos.anterior.ticketPromedio],
              ['Cancelados', datos.actual.cancelados, datos.anterior.cancelados],
            ]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 2. Cierre de caja ----

export function VistaCierre({ fecha }: { fecha: string }) {
  const cargar = useCallback(() => obtenerCierreCaja(fecha), [fecha])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div className={GRILLA_TARJETAS}>
            <TarjetaCifra titulo="Efectivo esperado en caja" valor={formatearPrecio(datos.efectivoEsperado)} />
            <TarjetaCifra titulo="Transferencias confirmadas" valor={formatearPrecio(datos.transferenciasConfirmadas)} />
            <TarjetaCifra titulo="Mercado Pago" valor={formatearPrecio(datos.mercadoPago)} />
            <TarjetaCifra titulo="Transferencias pendientes" valor={formatearPrecio(datos.transferenciasPendientes.monto)} detalle={`${datos.transferenciasPendientes.pedidos.length} pedidos`} />
          </div>
          <div>
            <h3 className={subtitulo}>Pedidos con el pago sin confirmar</h3>
            <TablaInforme
              titulos={['Pedido', 'Pago', 'Total']}
              vacio="No hay pagos pendientes."
              filas={datos.transferenciasPendientes.pedidos.map((pedido) => [
                `#${pedido.numero} ${pedido.clienteNombre}`,
                NOMBRES_MEDIO_PAGO[pedido.medioPago],
                formatearPrecio(pedido.total),
              ])}
            />
          </div>
          <p className="text-sm text-stone-600">
            El efectivo cuenta los pedidos entregados y cobrados en el día. Los pagos pendientes se confirman desde la caja o desde el detalle del pedido.
          </p>
          <BotonCsv
            nombreArchivo={`cierre-de-caja-${fecha}`}
            filas={[
              ['Concepto', 'Monto'],
              ['Efectivo esperado', datos.efectivoEsperado],
              ['Transferencias confirmadas', datos.transferenciasConfirmadas],
              ['Mercado Pago', datos.mercadoPago],
              ['Transferencias pendientes', datos.transferenciasPendientes.monto],
            ]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 3. Por medio de pago ----

export function VistaMedios({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerPorMedioPago({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <TablaInforme
            titulos={['Medio de pago', 'Pedidos', 'Monto', '%']}
            filas={datos.map((venta) => [NOMBRES_MEDIO_PAGO[venta.medioPago], venta.pedidos, formatearPrecio(venta.monto), `${venta.porcentaje} %`])}
          />
          <BotonCsv
            nombreArchivo={`medios-de-pago-${desde}-${hasta}`}
            filas={[['Medio de pago', 'Pedidos', 'Monto', 'Porcentaje'], ...datos.map((v) => [NOMBRES_MEDIO_PAGO[v.medioPago], v.pedidos, v.monto, v.porcentaje])]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 4. Productos más vendidos ----

export function VistaProductos({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerProductos({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  const [categoria, setCategoria] = useState('')
  const productos = datos?.productos.filter((producto) => categoria === '' || producto.categoria === categoria) ?? []
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div>
            <label htmlFor="informe-categoria" className="mb-1 block text-sm font-semibold text-tinta">
              Categoría
            </label>
            <select
              id="informe-categoria"
              value={categoria}
              onChange={(evento) => setCategoria(evento.target.value)}
              className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-tinta sm:w-64"
            >
              <option value="">Todas</option>
              {datos.categorias.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>
          <TablaInforme
            titulos={['Producto', 'Unidades', 'Facturación']}
            filas={productos.map((producto) => [producto.nombre, producto.unidades, formatearPrecio(producto.facturacion)])}
          />
          <div>
            <h3 className={subtitulo}>Extras más pedidos</h3>
            <TablaInforme titulos={['Extra', 'Cantidad', 'Monto']} filas={datos.extras.map((extra) => [extra.nombre, extra.cantidad, formatearPrecio(extra.monto)])} />
          </div>
          <div>
            <h3 className={subtitulo}>Los que casi no se venden</h3>
            <TablaInforme titulos={['Producto', 'Unidades']} filas={datos.casiSinVentas.map((producto) => [producto.nombre, producto.unidades])} />
          </div>
          <BotonCsv
            nombreArchivo={`productos-${desde}-${hasta}`}
            filas={[['Producto', 'Categoria', 'Unidades', 'Facturacion'], ...productos.map((p) => [p.nombre, p.categoria ?? '', p.unidades, p.facturacion])]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 5. Por día y hora ----

export function VistaDiaHora({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerDiaHora({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <p className="text-sm text-stone-600">Cantidad de pedidos (sin los cancelados) según el día de la semana y la hora en que entraron. Cuanto más oscuro, más pedidos.</p>
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-center text-sm">
              <thead className="bg-stone-100 text-stone-700">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    Día
                  </th>
                  {datos.franjas.map((franja) => (
                    <th key={franja} scope="col" className="px-1 py-2 text-xs font-semibold sm:px-2 sm:text-sm">
                      {franja}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {datos.filas.map((fila) => (
                  <tr key={fila.dia} className="border-t border-stone-200">
                    <th scope="row" className="px-3 py-2 text-left font-semibold text-tinta">
                      {fila.dia}
                    </th>
                    {fila.valores.map((valor, indice) => {
                      const intensidad = datos.maximo === 0 ? 0 : Math.round((valor / datos.maximo) * 75)
                      return (
                        <td
                          key={indice}
                          className={`px-2 py-2 font-semibold ${intensidad > 40 ? 'text-white' : 'text-tinta'}`}
                          style={{ backgroundColor: `color-mix(in srgb, var(--color-marca) ${intensidad}%, white)` }}
                        >
                          {valor}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <BotonCsv
            nombreArchivo={`dia-y-hora-${desde}-${hasta}`}
            filas={[['Dia', ...datos.franjas], ...datos.filas.map((fila) => [fila.dia, ...fila.valores])]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 6. Delivery vs retiro y por zona ----

export function VistaEntrega({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerEntrega({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div>
            <h3 className={subtitulo}>Por tipo de entrega</h3>
            <TablaInforme
              titulos={['Entrega', 'Pedidos', 'Monto']}
              filas={datos.porEntrega.map((venta) => [NOMBRES_ENTREGA[venta.tipoEntrega], venta.pedidos, formatearPrecio(venta.monto)])}
            />
          </div>
          <div>
            <h3 className={subtitulo}>Por zona de envío</h3>
            <TablaInforme
              titulos={['Zona', 'Pedidos', 'Envío cobrado']}
              vacio="No hubo envíos en este período."
              filas={datos.porZona.map((zona) => [zona.zona, zona.pedidos, formatearPrecio(zona.envioCobrado)])}
            />
          </div>
          <BotonCsv
            nombreArchivo={`entrega-${desde}-${hasta}`}
            filas={[
              ['Entrega', 'Pedidos', 'Monto'],
              ...datos.porEntrega.map((v) => [NOMBRES_ENTREGA[v.tipoEntrega], v.pedidos, v.monto]),
              [],
              ['Zona', 'Pedidos', 'Envio cobrado'],
              ...datos.porZona.map((z) => [z.zona, z.pedidos, z.envioCobrado]),
            ]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 7. Tiempos de cocina ----

const textoMinutos = (minutos: number | null) => (minutos === null ? 'Sin datos' : `${minutos} min`)

export function VistaTiempos({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerTiempos({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div className={GRILLA_TARJETAS}>
            <TarjetaCifra titulo="Nuevo a Listo (promedio)" valor={textoMinutos(datos.minutosNuevoListo)} />
            <TarjetaCifra titulo="Nuevo a Entregado (promedio)" valor={textoMinutos(datos.minutosNuevoEntregado)} />
            <TarjetaCifra titulo={`Pasaron los ${datos.minutosAlerta} min`} valor={`${datos.porcentajeDemorados} %`} detalle="de los pedidos, hasta estar listos" />
            <TarjetaCifra titulo="Pedidos medidos" valor={String(datos.pedidosMedidos)} />
          </div>
          <BotonCsv
            nombreArchivo={`tiempos-de-cocina-${desde}-${hasta}`}
            filas={[
              ['Dato', 'Valor'],
              ['Minutos Nuevo a Listo (promedio)', datos.minutosNuevoListo ?? ''],
              ['Minutos Nuevo a Entregado (promedio)', datos.minutosNuevoEntregado ?? ''],
              ['Porcentaje que paso los minutos de alerta', datos.porcentajeDemorados],
              ['Minutos de alerta', datos.minutosAlerta],
              ['Pedidos medidos', datos.pedidosMedidos],
            ]}
          />
        </>
      )}
    </Informe>
  )
}

// ---- 8. Cancelaciones ----

export function VistaCancelaciones({ desde, hasta }: PeriodoProps) {
  const cargar = useCallback(() => obtenerCancelaciones({ desde, hasta }), [desde, hasta])
  const { datos, cargando, error } = useInforme(cargar)
  return (
    <Informe cargando={cargando} error={error} hayDatos={datos !== null}>
      {datos && (
        <>
          <div className={GRILLA_TARJETAS}>
            <TarjetaCifra titulo="Pedidos cancelados" valor={String(datos.cantidad)} />
            <TarjetaCifra titulo="Monto perdido" valor={formatearPrecio(datos.monto)} />
          </div>
          <div>
            <h3 className={subtitulo}>Por motivo</h3>
            <TablaInforme
              titulos={['Motivo', 'Cantidad', 'Monto']}
              filas={datos.porMotivo.map((fila) => [NOMBRES_MOTIVO[fila.motivo], fila.cantidad, formatearPrecio(fila.monto)])}
            />
          </div>
          <div>
            <h3 className={subtitulo}>Detalle</h3>
            <TablaInforme
              titulos={['Pedido', 'Motivo', 'Cancelado por', 'Total']}
              filas={datos.detalle.map((fila) => [
                `#${fila.numero} (${formatearFecha(fila.fecha)})`,
                fila.motivo ? NOMBRES_MOTIVO[fila.motivo] : '-',
                fila.canceladoPor ?? '-',
                formatearPrecio(fila.total),
              ])}
            />
          </div>
          <BotonCsv
            nombreArchivo={`cancelaciones-${desde}-${hasta}`}
            filas={[
              ['Fecha', 'Pedido', 'Motivo', 'Detalle', 'Cancelado por', 'Total'],
              ...datos.detalle.map((f) => [f.fecha, f.numero, f.motivo ? NOMBRES_MOTIVO[f.motivo] : '', f.detalle ?? '', f.canceladoPor ?? '', f.total]),
            ]}
          />
        </>
      )}
    </Informe>
  )
}
