interface Props {
  disponible: boolean
  ocupado: boolean
  alAlternar: () => void
  textoSi?: string
  textoNo?: string
}

// Interruptor para pausar y activar algo del día (un producto, un extra): "Disponible hoy" / "Sin stock por hoy".
export default function InterruptorDisponible({
  disponible,
  ocupado,
  alAlternar,
  textoSi = 'Disponible hoy',
  textoNo = 'Sin stock por hoy',
}: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={disponible}
      disabled={ocupado}
      onClick={alAlternar}
      className="flex min-h-11 items-center gap-2 disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors motion-reduce:transition-none ${
          disponible ? 'bg-marca' : 'bg-stone-300'
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
            disponible ? 'translate-x-5' : ''
          }`}
        />
      </span>
      <span className="text-sm font-semibold text-tinta">{disponible ? textoSi : textoNo}</span>
    </button>
  )
}
