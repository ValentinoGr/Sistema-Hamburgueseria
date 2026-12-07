import { useEffect, useState } from 'react'

interface Resultado<T> {
  datos: T | null
  origen: (() => Promise<T>) | null // la función con la que se pidieron estos datos
  error: boolean
}

// Pide un informe (o el dashboard) y lo vuelve a pedir si cambia la función. Con `refrescarCadaMs`, también lo actualiza solo.
// Igual que useCargar, la función tiene que ser siempre la misma entre dibujos: se crea con useCallback
// (y cambia solo cuando cambia el período elegido).
export function useInforme<T>(obtener: () => Promise<T>, refrescarCadaMs?: number) {
  const [resultado, setResultado] = useState<Resultado<T>>({ datos: null, origen: null, error: false })

  useEffect(() => {
    let vigente = true
    const cargar = () =>
      obtener()
        .then((datos) => {
          if (vigente) setResultado({ datos, origen: obtener, error: false })
        })
        .catch(() => {
          // Si ya había datos de este período y falla una actualización, se siguen mostrando
          if (vigente) setResultado((actual) => (actual.origen === obtener && actual.datos !== null ? actual : { datos: null, origen: obtener, error: true }))
        })
    void cargar()
    const intervalo = refrescarCadaMs ? setInterval(cargar, refrescarCadaMs) : undefined
    return () => {
      vigente = false
      clearInterval(intervalo)
    }
  }, [obtener, refrescarCadaMs])

  // Si los datos son de otro período (el usuario lo cambió y todavía no llegó la respuesta), se considera que está cargando
  const vigentes = resultado.origen === obtener
  return { datos: vigentes ? resultado.datos : null, cargando: !vigentes, error: vigentes && resultado.error }
}
