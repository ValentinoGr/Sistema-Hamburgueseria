// Si el id está en la lista lo saca, y si no está lo agrega. Sirve para los checkboxes de selección múltiple.
export function alternarId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}
