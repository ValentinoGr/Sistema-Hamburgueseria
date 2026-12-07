import { useEffect, useState } from 'react'

// Devuelve la hora actual (en milisegundos) y la actualiza cada cierto tiempo.
// Sirve para que los "minutos transcurridos" se refresquen solos sin que cambie ningún dato.
export function useAhora(intervaloMs = 30000): number {
  const [ahora, setAhora] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])

  return ahora
}
