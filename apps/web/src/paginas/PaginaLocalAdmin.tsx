import AvisosAdmin from '../componentes/AvisosAdmin'
import EditorHorarios from '../componentes/EditorHorarios'
import FormularioDatosLocal from '../componentes/FormularioDatosLocal'
import InterruptorDisponible from '../componentes/InterruptorDisponible'
import { useRecursoAdmin } from '../hooks/useRecursoAdmin'
import { actualizarConfiguracion, obtenerLocalAdmin } from '../servicios/adminLocal'
import { estaAbierto } from '../utilidades/horarios'

export default function PaginaLocalAdmin() {
  const { datos: local, carga, ocupado, errorAccion, ejecutar, guardar } = useRecursoAdmin(obtenerLocalAdmin)
  const configuracion = local?.configuracion

  // Mismo criterio que el checkout: se puede pedir si está dentro del horario y los pedidos no están pausados
  const abierto = configuracion ? estaAbierto(configuracion.horarios) : false
  const recibePedidos = abierto && !configuracion?.pedidosPausados

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6">
      <div>
        <h2 className="text-xl font-bold text-tinta">Local</h2>
        <p className="mt-1 text-sm text-stone-600">Horarios de atención, pausa de pedidos y datos generales.</p>
      </div>

      <AvisosAdmin carga={carga} errorAccion={errorAccion} que="la configuración del local" />

      {configuracion && (
        <>
          <section aria-labelledby="local-pedidos" className="rounded-xl border border-stone-200 bg-white p-4">
            <h3 id="local-pedidos" className="text-lg font-bold text-tinta">
              Pedidos online
            </h3>
            <p
              className={`mt-1 font-semibold ${recibePedidos ? 'text-green-800' : 'text-red-800'}`}
              role="status"
            >
              {recibePedidos
                ? 'Ahora se pueden hacer pedidos.'
                : configuracion.pedidosPausados
                  ? 'Los pedidos están pausados: los clientes no pueden pedir.'
                  : 'El local está fuera de su horario: los clientes no pueden pedir.'}
            </p>
            <p className="mb-2 text-sm text-stone-600">
              Pausá los pedidos cuando la cocina esté desbordada, aunque estés dentro del horario. Se reactivan con el mismo botón.
            </p>
            <InterruptorDisponible
              disponible={!configuracion.pedidosPausados}
              ocupado={ocupado}
              alAlternar={() => ejecutar(() => actualizarConfiguracion({ pedidosPausados: !configuracion.pedidosPausados }))}
              textoSi="Recibiendo pedidos"
              textoNo="Pedidos pausados"
            />
          </section>

          <section aria-labelledby="local-horarios">
            <h3 id="local-horarios" className="text-lg font-bold text-tinta">
              Horarios de atención
            </h3>
            <p className="mb-3 text-sm text-stone-600">
              Un día puede tener varios turnos, por ejemplo mediodía y noche. Un día sin turnos figura cerrado.
            </p>
            <EditorHorarios
              horarios={configuracion.horarios}
              alGuardar={(horarios) => guardar(() => actualizarConfiguracion({ horarios }))}
            />
          </section>

          <section aria-labelledby="local-datos">
            <h3 id="local-datos" className="mb-3 text-lg font-bold text-tinta">
              Datos del local
            </h3>
            <FormularioDatosLocal
              datos={configuracion}
              alGuardar={(datos) => guardar(() => actualizarConfiguracion(datos))}
            />
          </section>
        </>
      )}
    </main>
  )
}
