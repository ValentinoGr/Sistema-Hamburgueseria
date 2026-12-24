// Formas de respuesta de los endpoints del panel: catálogo, zonas, configuración y usuarios.
// Nada se borra: las bajas son lógicas (activo / activa = false) y el front las oculta.
import type { Rol } from './enums.js';
import type { HorarioAtencion } from './local.js';

// ---------- Catálogo ----------

export interface CategoriaAdmin {
  id: number;
  nombre: string;
  orden: number; // posición en la carta: 1 = primera
  activa: boolean; // false = la categoría y sus productos no aparecen en la carta
}

export interface ProductoAdmin {
  id: number;
  categoriaId: number;
  categoriaNombre: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  disponible: boolean; // false = "Sin stock por hoy"
  esPersonalizable: boolean;
  orden: number;
  activo: boolean; // false = baja lógica
  tamanoIds: number[];
  extraIds: number[];
  ingredienteIds: number[];
}

export interface ExtraAdmin {
  id: number;
  nombre: string;
  precio: number;
  disponible: boolean; // stock del día
  activo: boolean; // baja lógica
}

export interface TamanoAdmin {
  id: number;
  nombre: string;
  precioAdicional: number;
  orden: number;
  activo: boolean;
}

export interface IngredienteAdmin {
  id: number;
  nombre: string;
  activo: boolean;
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
