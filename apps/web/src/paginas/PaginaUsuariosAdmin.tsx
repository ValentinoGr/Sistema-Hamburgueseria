import { useState } from 'react'
import AvisosAdmin from '../componentes/AvisosAdmin'
import DialogoPassword from '../componentes/DialogoPassword'
import FormularioUsuario from '../componentes/FormularioUsuario'
import { useAuth } from '../contexto/authContexto'
import { useRecursoAdmin } from '../hooks/useRecursoAdmin'
import { cambiarActivo, cambiarRol, crearUsuario, listarUsuarios, resetearPassword } from '../servicios/adminUsuarios'
import type { Rol, UsuarioAdmin } from '../tipos/auth'
import { NOMBRES_ROL, ROLES } from '../utilidades/etiquetas'

const botonTexto = 'flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-marca underline disabled:opacity-50'

export default function PaginaUsuariosAdmin() {
  const { usuario: yo } = useAuth()
  const { datos: usuarios, carga, ocupado, errorAccion, ejecutar, guardar } = useRecursoAdmin(listarUsuarios)

  const [nuevo, setNuevo] = useState(false)
  const [reseteando, setReseteando] = useState<UsuarioAdmin | null>(null)

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-tinta">Usuarios</h2>
          <p className="mt-1 text-sm text-stone-600">
            Los usuarios no se borran: se desactivan. Siempre tiene que quedar un administrador activo, y no podés desactivarte a vos mismo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNuevo(true)}
          disabled={carga !== 'listo' || ocupado}
          className="min-h-11 shrink-0 rounded-xl bg-marca px-4 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          Nuevo usuario
        </button>
      </div>

      <AvisosAdmin carga={carga} errorAccion={errorAccion} que="los usuarios" />

      {usuarios && (
        <ul className="grid gap-2 md:grid-cols-2">
          {usuarios.map((usuario) => {
            const esYo = usuario.id === yo?.id
            return (
              <li key={usuario.id} className={`rounded-xl border border-stone-200 bg-white p-3 ${usuario.activo ? '' : 'opacity-70'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-tinta">
                      {usuario.nombre}
                      {esYo && <span className="ml-2 text-sm font-normal text-stone-500">(vos)</span>}
                    </p>
                    <p className="truncate text-sm text-stone-600">{usuario.email}</p>
                  </div>
                  {!usuario.activo && <span className="rounded-full bg-stone-200 px-3 py-0.5 text-xs font-bold text-tinta">Desactivado</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-2">
                  <label className="flex items-center gap-2 text-sm text-stone-700">
                    Rol
                    <select
                      value={usuario.rol}
                      disabled={ocupado || esYo}
                      onChange={(evento) => ejecutar(() => cambiarRol(usuario.id, evento.target.value as Rol))}
                      className="min-h-11 rounded-lg border border-stone-300 bg-white px-2 text-tinta disabled:opacity-60"
                    >
                      {ROLES.map((rol) => (
                        <option key={rol} value={rol}>
                          {NOMBRES_ROL[rol]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" disabled={ocupado} onClick={() => setReseteando(usuario)} className={botonTexto}>
                    Resetear contraseña
                  </button>
                  <button
                    type="button"
                    disabled={ocupado || esYo}
                    onClick={() => ejecutar(() => cambiarActivo(usuario.id, !usuario.activo))}
                    className={botonTexto}
                  >
                    {usuario.activo ? 'Desactivar' : 'Reactivar'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {nuevo && <FormularioUsuario alGuardar={(datos) => guardar(() => crearUsuario(datos))} alCerrar={() => setNuevo(false)} />}
      {reseteando && (
        <DialogoPassword
          nombre={reseteando.nombre}
          alGuardar={(password) => resetearPassword(reseteando.id, password)}
          alCerrar={() => setReseteando(null)}
        />
      )}
    </main>
  )
}
