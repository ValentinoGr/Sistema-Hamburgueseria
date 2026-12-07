interface Props {
  titulo: string
  valor: string
  detalle?: string // una línea chica abajo, por ejemplo la comparación con el período anterior
}

// Un número grande con su título: la pieza básica del dashboard y de los informes
export default function TarjetaCifra({ titulo, valor, detalle }: Props) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <p className="text-sm text-stone-600">{titulo}</p>
      <p className="text-2xl font-extrabold text-tinta">{valor}</p>
      {detalle && <p className="text-sm text-stone-600">{detalle}</p>}
    </div>
  )
}
