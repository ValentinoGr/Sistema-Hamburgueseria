import type { ConfiguracionLocal, DatosZona, LocalAdmin, ZonaAdmin } from '../tipos/admin'
import { horaValida } from '../utilidades/horarios'
import { esperar } from '../utilidades/tiempo'
import { guardarLocal, leerLocal } from './localSimulado'

// TEMPORAL: simulan la API del local. Los endpoints son una PROPUESTA para confirmar con el back
// (todos requieren el token de un ADMIN):
//   GET   /api/local/configuracion   -> la configuración, con los horarios y `pedidosPausados`
//   PATCH /api/local/configuracion   -> cambia los campos que se mandan; los horarios se mandan completos (reemplazan a los anteriores)
//   GET   /api/zonas-envio/todas     -> también las inactivas (la pública solo trae las activas)
//   POST  /api/zonas-envio           -> crea { nombre, costo, activa }
//   PATCH /api/zonas-envio/:id       -> cambia los campos que se mandan
// Las zonas no se borran: desactivarlas es mandar { activa: false }.

function validarConfiguracion(cambios: Partial<ConfiguracionLocal>) {
  if (cambios.nombreLocal !== undefined && cambios.nombreLocal.trim().length < 2) {
    throw new Error('El nombre del local es obligatorio.')
  }
  if (cambios.aliasTransferencia !== undefined && cambios.aliasTransferencia.trim().length < 2) {
    throw new Error('El alias para las transferencias es obligatorio.')
  }
  if (cambios.minutosAlerta !== undefined && (!Number.isInteger(cambios.minutosAlerta) || cambios.minutosAlerta < 1)) {
    throw new Error('Los minutos de alerta tienen que ser un número entero mayor a cero.')
  }
  if (cambios.horaCorteDia !== undefined && !horaValida(cambios.horaCorteDia)) {
    throw new Error('La hora de corte del día no es válida.')
  }
  for (const horario of cambios.horarios ?? []) {
    if (!horaValida(horario.abre) || !horaValida(horario.cierra)) throw new Error('Completá la hora de todos los turnos.')
    if (horario.abre === horario.cierra) throw new Error('Un turno no puede abrir y cerrar a la misma hora.')
  }
}

function validarZona(datos: Partial<DatosZona>, lista: ZonaAdmin[], id: number | null) {
  if (datos.nombre !== undefined) {
    if (datos.nombre.trim().length < 2) throw new Error('El nombre es obligatorio.')
    const repetida = lista.some((otra) => otra.id !== id && otra.nombre.toLowerCase() === datos.nombre?.trim().toLowerCase())
    if (repetida) throw new Error('Ya existe una zona con ese nombre.')
  }
  if (datos.costo !== undefined && (!Number.isInteger(datos.costo) || datos.costo < 0)) {
    throw new Error('El costo tiene que ser un número entero, 0 si el envío es gratis.')
  }
}

export async function obtenerLocalAdmin(): Promise<LocalAdmin> {
  await esperar(300)
  return leerLocal()
}

export async function actualizarConfiguracion(cambios: Partial<ConfiguracionLocal>): Promise<ConfiguracionLocal> {
  await esperar(300)
  validarConfiguracion(cambios)
  const local = leerLocal()
  const configuracion: ConfiguracionLocal = { ...local.configuracion, ...cambios }
  guardarLocal({ ...local, configuracion })
  return configuracion
}

export async function crearZona(datos: DatosZona): Promise<ZonaAdmin> {
  await esperar(300)
  const local = leerLocal()
  validarZona(datos, local.zonas, null)
  const nueva: ZonaAdmin = {
    id: Math.max(0, ...local.zonas.map((zona) => zona.id)) + 1,
    ...datos,
    nombre: datos.nombre.trim(),
  }
  guardarLocal({ ...local, zonas: [...local.zonas, nueva] })
  return nueva
}

export async function actualizarZona(id: number, cambios: Partial<DatosZona>): Promise<ZonaAdmin> {
  await esperar(300)
  const local = leerLocal()
  const actual = local.zonas.find((zona) => zona.id === id)
  if (!actual) throw new Error('La zona no existe.')
  validarZona(cambios, local.zonas, id)
  const actualizada: ZonaAdmin = {
    ...actual,
    ...cambios,
    nombre: cambios.nombre !== undefined ? cambios.nombre.trim() : actual.nombre,
  }
  guardarLocal({ ...local, zonas: local.zonas.map((zona) => (zona.id === id ? actualizada : zona)) })
  return actualizada
}
