import type { Rol } from './enums.js';

// Quién está logueado. Lo devuelven POST /api/auth/login y GET /api/auth/yo.
export interface UsuarioSesion {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
}

// POST /api/auth/login
export interface RespuestaLogin {
  token: string;
  expiraEn: string; // ISO 8601. COCINA: 30 días; ADMIN y CAJA: 12 horas
  usuario: UsuarioSesion;
}
