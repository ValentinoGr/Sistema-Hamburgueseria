import { useEffect, useState } from 'react'
import { actualizarProducto, crearProducto, obtenerCatalogoAdmin } from '../servicios/adminProductos'
import type { CambiosProducto, CatalogoAdmin, DatosProducto, ProductoAdmin } from '../tipos/admin'

type Carga = 'cargando' | 'listo' | 'error'

// Maneja el catálogo del panel de productos: lo carga, y expone las acciones (pausar, desactivar, guardar).
// Después de cada acción actualiza la lista con lo que respondió el servidor.
export function useCatalogoAdmin() {
  const [catalogo, setCatalogo] = useState<CatalogoAdmin | null>(null)
  const [carga, setCarga] = useState<Carga>('cargando')
  const [procesando, setProcesando] = useState<number[]>([]) // ids de productos con un cambio en curso
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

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

  // Reemplaza un producto de la lista por su versión nueva
  function reemplazar(producto: ProductoAdmin) {
    setCatalogo((actual) =>
      actual && { ...actual, productos: actual.productos.map((p) => (p.id === producto.id ? producto : p)) },
    )
  }

  // Cambios rápidos desde la lista (pausar, desactivar). Si fallan, avisan arriba de la lista.
  async function cambiar(producto: ProductoAdmin, cambios: CambiosProducto) {
    if (procesando.includes(producto.id)) return
    setProcesando((ids) => [...ids, producto.id])
    setErrorAccion(null)
    try {
      reemplazar(await actualizarProducto(producto.id, cambios))
    } catch (error) {
      setErrorAccion(error instanceof Error ? error.message : 'No pudimos guardar el cambio. Probá de nuevo.')
    } finally {
      setProcesando((ids) => ids.filter((id) => id !== producto.id))
    }
  }

  // Guardar desde el formulario: si falla, lanza el error para que lo muestre el propio formulario.
  // id = null significa producto nuevo.
  async function guardar(id: number | null, datos: DatosProducto) {
    if (id === null) {
      const nuevo = await crearProducto(datos)
      setCatalogo((actual) => actual && { ...actual, productos: [...actual.productos, nuevo] })
    } else {
      reemplazar(await actualizarProducto(id, datos))
    }
  }

  return {
    catalogo,
    carga,
    procesando,
    errorAccion,
    alternarDisponible: (producto: ProductoAdmin) => cambiar(producto, { disponible: !producto.disponible }),
    alternarActivo: (producto: ProductoAdmin) => cambiar(producto, { activo: !producto.activo }),
    guardar,
  }
}
