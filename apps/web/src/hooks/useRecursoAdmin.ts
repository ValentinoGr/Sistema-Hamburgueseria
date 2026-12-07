import { useCallback, useEffect, useState } from 'react'

type Carga = 'cargando' | 'listo' | 'error'

// Base de las pantallas del panel de admin: carga unos datos al abrirse y ofrece dos formas de cambiarlos.
// Después de cada cambio vuelve a pedir los datos: así la pantalla siempre muestra lo que quedó guardado.
// La función `obtener` tiene que ser siempre la misma (una definida fuera del componente).
export function useRecursoAdmin<T>(obtener: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null)
  const [carga, setCarga] = useState<Carga>('cargando')
  const [ocupado, setOcupado] = useState(false) // hay un cambio en curso: se bloquean los botones
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const recargar = useCallback(async () => {
    setDatos(await obtener())
  }, [obtener])

  useEffect(() => {
    let vigente = true
    obtener()
      .then((resultado) => {
        if (!vigente) return
        setDatos(resultado)
        setCarga('listo')
      })
      .catch(() => {
        if (vigente) setCarga('error')
      })
    return () => {
      vigente = false
    }
  }, [obtener])

  // Para acciones rápidas desde una lista (pausar, mover, activar). Si fallan, avisan arriba de la pantalla.
  async function ejecutar(accion: () => Promise<unknown>) {
    if (ocupado) return
    setOcupado(true)
    setErrorAccion(null)
    try {
      await accion()
      await recargar()
    } catch (error) {
      setErrorAccion(error instanceof Error ? error.message : 'No pudimos guardar el cambio. Probá de nuevo.')
    } finally {
      setOcupado(false)
    }
  }

  // Para los formularios: si falla, lanza el error para que lo muestre el propio formulario
  async function guardar(accion: () => Promise<unknown>) {
    await accion()
    await recargar()
  }

  return { datos, carga, ocupado, errorAccion, ejecutar, guardar }
}
