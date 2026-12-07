// TEMPORAL: estos tipos se reemplazan por los de @hamburgueseria/shared cuando esté en main.

export type Rol = 'ADMIN' | 'COCINA' | 'CAJA'

// Lo que devuelve el back sobre quién está logueado. Se usa tal cual: el front nunca decodifica el JWT.
export interface Usuario {
  id: number
  nombre: string
  email: string
  rol: Rol
}

// Respuesta de POST /api/auth/login
export interface RespuestaLogin {
  token: string
  expiraEn: string // fecha ISO 8601
  usuario: Usuario
}

// Un usuario tal como lo ve el admin en la lista de usuarios (GET /api/usuarios)
export interface UsuarioAdmin extends Usuario {
  activo: boolean // false = desactivado: no puede iniciar sesión, y su sesión deja de servir. Los usuarios nunca se borran.
}

export interface DatosUsuarioNuevo {
  nombre: string
  email: string
  password: string
  rol: Rol
}
