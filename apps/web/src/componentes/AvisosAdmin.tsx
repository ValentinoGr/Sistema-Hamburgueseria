interface Props {
  carga: 'cargando' | 'listo' | 'error'
  errorAccion: string | null
  que: string // qué se está cargando, en plural: "las categorías", "los pedidos"
}

// Los avisos que comparten las pantallas del panel: cargando, error al cargar y error al guardar un cambio
export default function AvisosAdmin({ carga, errorAccion, que }: Props) {
  return (
    <>
      {errorAccion && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">
          {errorAccion}
        </p>
      )}
      {carga === 'cargando' && <p className="text-stone-600">Cargando {que}...</p>}
      {carga === 'error' && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No pudimos cargar {que}. Recargá la página para volver a intentar.
        </p>
      )}
    </>
  )
}
