import { useState } from 'react'
import BotonSalir from '../componentes/BotonSalir'
import EnlaceCuenta from '../componentes/EnlaceCuenta'
import ColumnaCocina from '../componentes/ColumnaCocina'
import VolverAlPanel from '../componentes/VolverAlPanel'
import { useAhora } from '../hooks/useAhora'
import { useCargar } from '../hooks/useCargar'
import { usePedidosCocina } from '../hooks/usePedidosCocina'
import { obtenerEstadoLocal } from '../servicios/local'
import type { EstadoPedido } from '../tipos/pedido'
import { habilitarSonido, silenciarSonido } from '../utilidades/sonido'

// Se usa solo mientras no llegó la configuración del local (o si falló la carga)
const MINUTOS_ALERTA_POR_DEFECTO = 20

// Qué estados muestra cada columna
const COLUMNAS: { titulo: string; estados: EstadoPedido[] }[] = [
  { titulo: 'Nuevos', estados: ['NUEVO'] },
  { titulo: 'En preparación', estados: ['EN_PREPARACION'] },
  { titulo: 'Listos / En camino', estados: ['LISTO', 'EN_CAMINO'] },
]

export default function PaginaCocina() {
  const { pedidos, carga, procesando, errorAccion, avanzar } = usePedidosCocina()
  const ahora = useAhora() // se actualiza solo cada 30 segundos para refrescar los minutos

  // El dueño configura a partir de cuántos minutos un ticket se marca en rojo: viene en GET /api/local/estado
  const local = useCargar(obtenerEstadoLocal)
  const minutosAlerta = local.datos?.minutosAlerta ?? MINUTOS_ALERTA_POR_DEFECTO

  const [sonidoActivo, setSonidoActivo] = useState(false)

  // El navegador solo permite reproducir sonido después de un toque del usuario, por eso hay un botón.
  function alternarSonido() {
    if (sonidoActivo) {
      silenciarSonido()
      setSonidoActivo(false)
    } else {
      setSonidoActivo(habilitarSonido())
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-10 bg-marca shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <h1 className="text-xl font-bold text-white">Cocina</h1>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={alternarSonido}
              aria-pressed={sonidoActivo}
              className={`min-h-11 rounded-full px-5 text-sm font-bold ${
                sonidoActivo ? 'bg-white/15 text-white' : 'bg-acento text-tinta'
              }`}
            >
              {sonidoActivo ? 'Sonido activado' : 'Activar sonido de avisos'}
            </button>
            <VolverAlPanel />
            <EnlaceCuenta />
            <BotonSalir claro />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4">
        {errorAccion && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 font-semibold text-red-800">
            {errorAccion}
          </p>
        )}

        {carga === 'cargando' && <p className="text-stone-600">Cargando pedidos...</p>}
        {carga === 'error' && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
            No pudimos cargar los pedidos. Recargá la página para volver a intentar.
          </p>
        )}

        {carga === 'listo' && (
          // En celular las columnas se apilan; desde tablet para arriba van una al lado de la otra
          <div className="grid items-start gap-4 md:grid-cols-3">
            {COLUMNAS.map((columna) => (
              <ColumnaCocina
                key={columna.titulo}
                titulo={columna.titulo}
                pedidos={pedidos.filter((pedido) => columna.estados.includes(pedido.estado))}
                ahora={ahora}
                minutosAlerta={minutosAlerta}
                procesando={procesando}
                alAvanzar={avanzar}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
