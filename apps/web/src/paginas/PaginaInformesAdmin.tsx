import { useState, type ReactNode } from 'react'
import CampoTexto from '../componentes/CampoTexto'
import {
  VistaCancelaciones,
  VistaCierre,
  VistaDiaHora,
  VistaEntrega,
  VistaMedios,
  VistaProductos,
  VistaResumen,
  VistaTiempos,
} from '../componentes/VistasInforme'
import { hoyComercial } from '../servicios/local'
import { sumarDias } from '../utilidades/fechas'

type Informe = 'resumen' | 'cierre' | 'medios' | 'productos' | 'diaHora' | 'entrega' | 'tiempos' | 'cancelaciones'

const INFORMES: { id: Informe; nombre: string }[] = [
  { id: 'resumen', nombre: 'Resumen' },
  { id: 'cierre', nombre: 'Cierre de caja' },
  { id: 'medios', nombre: 'Medios de pago' },
  { id: 'productos', nombre: 'Productos' },
  { id: 'diaHora', nombre: 'Día y hora' },
  { id: 'entrega', nombre: 'Delivery y zonas' },
  { id: 'tiempos', nombre: 'Tiempos de cocina' },
  { id: 'cancelaciones', nombre: 'Cancelaciones' },
]

const atajo = 'min-h-11 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-tinta active:bg-stone-100'

export default function PaginaInformesAdmin() {
  const [hoy] = useState(hoyComercial)
  const [informe, setInforme] = useState<Informe>('resumen')
  const [desde, setDesde] = useState(sumarDias(hoy, -6))
  const [hasta, setHasta] = useState(hoy)
  const [diaCierre, setDiaCierre] = useState(hoy)

  function elegirRango(nuevoDesde: string, nuevoHasta: string) {
    setDesde(nuevoDesde)
    setHasta(nuevoHasta)
  }

  // Cada informe recibe el período; el cierre de caja, un solo día
  const vistas: Record<Informe, ReactNode> = {
    resumen: <VistaResumen desde={desde} hasta={hasta} />,
    cierre: <VistaCierre fecha={diaCierre} />,
    medios: <VistaMedios desde={desde} hasta={hasta} />,
    productos: <VistaProductos desde={desde} hasta={hasta} />,
    diaHora: <VistaDiaHora desde={desde} hasta={hasta} />,
    entrega: <VistaEntrega desde={desde} hasta={hasta} />,
    tiempos: <VistaTiempos desde={desde} hasta={hasta} />,
    cancelaciones: <VistaCancelaciones desde={desde} hasta={hasta} />,
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6">
      <div>
        <h2 className="text-xl font-bold text-tinta">Informes</h2>
        <p className="mt-1 text-sm text-stone-600">Los días se cuentan como día comercial: un pedido de madrugada cuenta para el día anterior.</p>
      </div>

      {/* Si no entran en una fila bajan a la siguiente, así no hay barra de desplazamiento */}
      <nav aria-label="Informes" className="flex flex-wrap gap-2">
        {INFORMES.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            aria-pressed={informe === opcion.id}
            onClick={() => setInforme(opcion.id)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
              informe === opcion.id ? 'bg-marca text-white' : 'border border-stone-300 bg-white text-tinta'
            }`}
          >
            {opcion.nombre}
          </button>
        ))}
      </nav>

      <section aria-label="Período" className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-3">
        {informe === 'cierre' ? (
          <div className="sm:w-60">
            <CampoTexto id="informe-dia" etiqueta="Día" tipo="date" valor={diaCierre} alCambiar={setDiaCierre} />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={atajo} onClick={() => elegirRango(hoy, hoy)}>
                Hoy
              </button>
              <button type="button" className={atajo} onClick={() => elegirRango(sumarDias(hoy, -1), sumarDias(hoy, -1))}>
                Ayer
              </button>
              <button type="button" className={atajo} onClick={() => elegirRango(sumarDias(hoy, -6), hoy)}>
                Últimos 7 días
              </button>
              <button type="button" className={atajo} onClick={() => elegirRango(`${hoy.slice(0, 8)}01`, hoy)}>
                Este mes
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <CampoTexto id="informe-desde" etiqueta="Desde" tipo="date" valor={desde} alCambiar={setDesde} />
              <CampoTexto id="informe-hasta" etiqueta="Hasta" tipo="date" valor={hasta} alCambiar={setHasta} />
            </div>
          </>
        )}
      </section>

      {vistas[informe]}
    </main>
  )
}
