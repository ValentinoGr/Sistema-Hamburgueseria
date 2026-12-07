import { createContext, useContext } from 'react'
import type { Usuario } from '../tipos/auth'

// Igual que el carrito: un "estante" compartido, acá con quién está logueado.
export interface ValorAuth {
  usuario: Usuario | null // null = nadie logueado
  cargando: boolean // true mientras se verifica el token guardado al abrir la página
  cerroSesion: boolean // true si el usuario apretó "Cerrar sesión": al volver a ingresar no se lo lleva a la página anterior
  iniciarSesion: (email: string, password: string) => Promise<void> // lanza error si las credenciales están mal
  cerrarSesion: () => void
}

export const AuthContexto = createContext<ValorAuth | null>(null)

export function useAuth(): ValorAuth {
  const valor = useContext(AuthContexto)
  if (!valor) throw new Error('useAuth se tiene que usar dentro de <AuthProvider>')
  return valor
}
