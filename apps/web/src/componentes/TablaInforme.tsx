import type { ReactNode } from 'react'

interface Props {
  titulos: string[]
  filas: ReactNode[][]
  vacio?: string // qué mostrar si no hay filas
}

// Una tabla simple para los informes: la primera columna a la izquierda y las demás (números) a la derecha.
// Si no entra en el ancho del celular, se desliza de costado.
export default function TablaInforme({ titulos, filas, vacio = 'No hay datos en este período.' }: Props) {
  if (filas.length === 0) return <p className="text-sm text-stone-500">{vacio}</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-stone-100 text-stone-700">
          <tr>
            {titulos.map((titulo, indice) => (
              <th key={titulo} scope="col" className={`px-3 py-2 font-semibold ${indice > 0 ? 'text-right' : ''}`}>
                {titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, posicion) => (
            <tr key={posicion} className="border-t border-stone-200 text-tinta">
              {fila.map((celda, indice) => (
                <td key={indice} className={`px-3 py-2 ${indice > 0 ? 'text-right' : ''}`}>
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
