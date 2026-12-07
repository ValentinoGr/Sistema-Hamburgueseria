// Formas de respuesta de los endpoints del panel (ADMIN): catálogo, zonas, configuración y usuarios.
import type { Rol } from './enums.js';
import type { HorarioAtencion } from './local.js';

// ---------- Catálogo ----------

export interface CategoriaAdmin {
  id: number;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface ProductoAdmin {
  id: number;
  categoriaId: number;
  categoriaNombre: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  disponible: boolean;
  esPersonalizable: boolean;
  orden: number;
  activo: boolean;
  tamanoIds: number[];
  extraIds: number[];
  ingredienteIds: number[];
}

export interface ExtraAdmin {
  id: number;
  nombre: string;
  precio: number;
  disponible: boolean;
}

export interface TamanoAdmin {
  id: number;
  nombre: string;
  precioAdicional: number;
  orden: number;
}

export interface IngredienteAdmin {
  id: number;
  nombre: string;
}

// ---------- Zonas ----------

export interface ZonaEnvioAdmin {
  id: number;
  nombre: string;
  costo: number;
  activa: boolean;
}

// ---------- Configuración del local ----------

export interface ConfiguracionLocal {
  nombreLocal: string;
  telefono: string | null;
  aliasTransferencia: string | null;
  cbu: string | null;
  minutosAlerta: number;
  horaCorteDia: string; // "HH:mm"
  pedidosPausados: boolean;
  horarios: HorarioAtencion[];
}

// ---------- Usuarios ----------

export interface UsuarioAdmin {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
}
