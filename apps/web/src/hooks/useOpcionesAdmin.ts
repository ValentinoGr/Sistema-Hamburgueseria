import { useCallback, useEffect, useState } from 'react'
import {
  eliminarExtra,
  eliminarIngrediente,
  eliminarTamano,
  guardarExtra,
  guardarIngrediente,
  guardarTamano,
} from '../servicios/adminOpciones'
import { obtenerCatalogoAdmin } from '../servicios/adminProductos'
import type { CatalogoAdmin, DatosExtra, DatosIngrediente, DatosTamano, ExtraAdmin } from '../tipos/admin'

type Carga = 'cargando' | 'listo' | 'error'

// Maneja la pantalla de opciones (tamaños, extras e ingredientes): carga el catálogo y expone las acciones.
// Después de cada cambio vuelve a pedir el catálogo completo: así la lista siempre refleja lo que quedó guardado
// (por ejemplo, al eliminar una opción también cambian los productos que la usaban).
export function useOpcionesAdmin() {
  const [catalogo, setCatalogo] = useState<CatalogoAdmin | null>(null)
  const [carga, setCarga] = useState<Carga>('cargando')
  const [ocupado, setOcupado] = useState(false) // hay un cambio en curso: se bloquean los botones
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const recargar = useCallback(async () => {
    setCatalogo(await obtenerCatalogoAdmin())
  }, [])

  useEffect(() => {
    let vigente = true
    obtenerCatalogoAdmin()
      .then((datos) => {
        if (!vigente) return
        setCatalogo(datos)
        setCarga('listo')
      })
      .catch(() => {
        if (vigente) setCarga('error')
      })
    return () => {
      vigente = false
    }
  }, [])

  // Acciones rápidas desde la lista (eliminar, pausar un extra). Si fallan, avisan arriba de la lista.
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

  // Guardar desde un formulario: si falla, lanza el error para que lo muestre el propio formulario. id = null es nuevo.
  async function guardar(accion: () => Promise<unknown>) {
    await accion()
    await recargar()
  }

  return {
    catalogo,
    carga,
    ocupado,
    errorAccion,
    guardarTamano: (id: number | null, datos: DatosTamano) => guardar(() => guardarTamano(id, datos)),
    guardarExtra: (id: number | null, datos: DatosExtra) => guardar(() => guardarExtra(id, datos)),
    guardarIngrediente: (id: number | null, datos: DatosIngrediente) => guardar(() => guardarIngrediente(id, datos)),
    eliminarTamano: (id: number) => ejecutar(() => eliminarTamano(id)),
    eliminarExtra: (id: number) => ejecutar(() => eliminarExtra(id)),
    eliminarIngrediente: (id: number) => ejecutar(() => eliminarIngrediente(id)),
    alternarExtraDisponible: (extra: ExtraAdmin) =>
      ejecutar(() => guardarExtra(extra.id, { nombre: extra.nombre, precio: extra.precio, disponible: !extra.disponible })),
  }
}
