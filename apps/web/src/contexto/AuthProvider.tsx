import { useEffect, useState, type ReactNode } from 'react'
import * as servicioAuth from '../servicios/auth'
import type { Usuario } from '../tipos/auth'
import { AuthContexto } from './authContexto'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cerroSesion, setCerroSesion] = useState(false)
  // Si hay un token guardado, hay que verificarlo antes de decidir si mostrar el login o la pantalla.
  const [cargando, setCargando] = useState(() => servicioAuth.leerToken() !== null)

  // Al abrir o recargar la página: si había sesión guardada, la recuperamos preguntándole al back quién es.
  useEffect(() => {
    if (servicioAuth.leerToken() === null) return
    let cancelado = false // evita actualizar el estado si el componente ya se desmontó
    servicioAuth
      .obtenerUsuarioActual()
      .then((actual) => {
        if (!cancelado) setUsuario(actual)
      })
      .catch((error: unknown) => {
        // Con un 401 el token no sirve más: se borra. Con otro error (sin conexión) se conserva para reintentar.
        if (error instanceof servicioAuth.ErrorNoAutorizado) servicioAuth.cerrarSesion()
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  async function iniciarSesion(email: string, password: string) {
    const respuesta = await servicioAuth.iniciarSesion(email, password)
    setCerroSesion(false)
    setUsuario(respuesta.usuario)
  }

  function cerrarSesion() {
    servicioAuth.cerrarSesion()
    setCerroSesion(true)
    setUsuario(null)
  }

  return <AuthContexto value={{ usuario, cargando, cerroSesion, iniciarSesion, cerrarSesion }}>{children}</AuthContexto>
}
