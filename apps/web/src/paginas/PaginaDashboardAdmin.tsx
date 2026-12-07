import { Link } from 'react-router-dom'
import TarjetaCifra from '../componentes/TarjetaCifra'
import TablaInforme from '../componentes/TablaInforme'
import { useInforme } from '../hooks/useInforme'
import { obtenerDashboardDia } from '../servicios/informes'
import { restablecerAlmacen } from '../servicios/almacen'
import { NOMBRES_ENTREGA, NOMBRES_MEDIO_PAGO } from '../utilidades/etiquetas'
import { formatearFecha } from '../utilidades/fechas'
import { formatearPrecio } from '../utilidades/formato'

const subtitulo = 'mb-2 text-sm font-bold uppercase tracking-wide text-stone-500'

export default function PaginaDashboardAdmin() {
  // Se actualiza solo cada 15 segundos
  const { datos, cargando, error } = useInforme(obtenerDashboardDia, 15000)

  // TEMPORAL: borra los datos de prueba (pedidos, catálogo, local y usuarios) y recarga la página
  function restablecer() {
    if (window.confirm('¿Volver a los datos de ejemplo? Se pierden los cambios y pedidos de prueba.')) {
      restablecerAlmacen()
      window.location.reload()
    }
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <div>
        <h2 className="text-xl font-bold text-tinta">Hoy{datos && ` - ${formatearFecha(datos.fecha)}`}</h2>
        <p className="mt-1 text-sm text-stone-600">
          Se actualiza sola. Una venta es un pedido entregado. Para ver otros períodos, mirá los{' '}
          <Link to="/admin/informes" className="font-semibold text-marca underline">
            informes
          </Link>
          .
        </p>
      </div>

      {cargando && !datos && <p className="text-stone-600">Cargando...</p>}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No pudimos cargar el resumen del día. Recargá la página para volver a intentar.
        </p>
      )}

      {datos && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <TarjetaCifra titulo="Pedidos del día" valor={String(datos.pedidos)} detalle={`${datos.cancelados} cancelados`} />
            <TarjetaCifra titulo="En curso" valor={String(datos.enCurso)} detalle={`${datos.entregados} entregados`} />
            <TarjetaCifra titulo="Facturación" valor={formatearPrecio(datos.facturacion)} />
            <TarjetaCifra titulo="Ticket promedio" valor={formatearPrecio(datos.ticketPromedio)} />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <section>
              <h3 className={subtitulo}>Más vendidos</h3>
              <TablaInforme
                titulos={['Producto', 'Unidades']}
                vacio="Todavía no hay ventas hoy."
                filas={datos.masVendidos.map((producto) => [producto.nombre, producto.unidades])}
              />
            </section>
            <section>
              <h3 className={subtitulo}>Cobros por medio de pago</h3>
              <TablaInforme
                titulos={['Medio', 'Pedidos', 'Monto']}
                vacio="Todavía no hay ventas hoy."
                filas={datos.porMedioPago.map((venta) => [NOMBRES_MEDIO_PAGO[venta.medioPago], venta.pedidos, formatearPrecio(venta.monto)])}
              />
            </section>
            <section>
              <h3 className={subtitulo}>Delivery vs retiro</h3>
              <TablaInforme
                titulos={['Entrega', 'Pedidos', 'Monto']}
                filas={datos.porEntrega.map((venta) => [NOMBRES_ENTREGA[venta.tipoEntrega], venta.pedidos, formatearPrecio(venta.monto)])}
              />
            </section>
          </div>
        </>
      )}

      <p className="border-t border-stone-200 pt-4 text-sm text-stone-600">
        Datos de prueba: los pedidos, la carta y los usuarios son de ejemplo y están guardados en este navegador.{' '}
        <button type="button" onClick={restablecer} className="font-semibold text-marca underline">
          Volver a los datos de ejemplo
        </button>
      </p>
    </main>
  )
}
