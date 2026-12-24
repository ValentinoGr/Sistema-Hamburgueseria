import type { ConfiguracionLocal, DatosZona, LocalAdmin, ZonaAdmin } from '../tipos/admin'
import { pedirApi } from './api'
import { recordarHoraCorte } from './local'

// Local y zonas (todos requieren el token de un ADMIN, salvo GET /local/configuracion que sirve a todo el personal):
//   GET   /api/local/configuracion   -> la configuración, con los horarios y `pedidosPausados`
//   PATCH /api/local/configuracion   -> cambia los campos que se mandan; los horarios se mandan completos (reemplazan a los anteriores)
//   GET   /api/zonas-envio/todas     -> también las inactivas (la pública solo trae las activas)
//   POST  /api/zonas-envio           -> crea { nombre, costo, activa }
//   PATCH /api/zonas-envio/:id       -> cambia los campos que se mandan
// Las zonas no se borran: desactivarlas es mandar { activa: false }.

// El back manda null en el teléfono o el alias si no están cargados. Los formularios esperan texto.
type ConfiguracionApi = Omit<ConfiguracionLocal, 'telefono' | 'aliasTransferencia'> & {
  telefono: string | null
  aliasTransferencia: string | null
}

function aConfiguracion(configuracion: ConfiguracionApi): ConfiguracionLocal {
  recordarHoraCorte(configuracion.horaCorteDia)
  return { ...configuracion, telefono: configuracion.telefono ?? '', aliasTransferencia: configuracion.aliasTransferencia ?? '' }
}

export async function obtenerLocalAdmin(): Promise<LocalAdmin> {
  const [configuracion, zonas] = await Promise.all([
    pedirApi<ConfiguracionApi>('GET', '/local/configuracion'),
    pedirApi<ZonaAdmin[]>('GET', '/zonas-envio/todas'),
  ])
  return { configuracion: aConfiguracion(configuracion), zonas }
}

export async function actualizarConfiguracion(cambios: Partial<ConfiguracionLocal>): Promise<ConfiguracionLocal> {
  return aConfiguracion(await pedirApi<ConfiguracionApi>('PATCH', '/local/configuracion', cambios))
}

export function crearZona(datos: DatosZona): Promise<ZonaAdmin> {
  return pedirApi<ZonaAdmin>('POST', '/zonas-envio', { ...datos, nombre: datos.nombre.trim() })
}

export function actualizarZona(id: number, cambios: Partial<DatosZona>): Promise<ZonaAdmin> {
  const cuerpo = cambios.nombre !== undefined ? { ...cambios, nombre: cambios.nombre.trim() } : cambios
  return pedirApi<ZonaAdmin>('PATCH', `/zonas-envio/${id}`, cuerpo)
}
