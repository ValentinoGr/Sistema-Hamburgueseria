import { useEffect, useRef } from 'react'

// Cuántos paneles hay abiertos a la vez (por ejemplo, la personalización abierta sobre la carga de la caja).
// El scroll de la página se bloquea con el primero y recién se libera al cerrar el último.
// Si cada panel guardara y restaurara el estilo por su cuenta, al cerrarse en otro orden podrían
// dejar la página bloqueada para siempre.
let panelesAbiertos = 0

function bloquearScroll() {
  panelesAbiertos += 1
  document.body.style.overflow = 'hidden'
}

function liberarScroll() {
  panelesAbiertos = Math.max(0, panelesAbiertos - 1)
  if (panelesAbiertos === 0) document.body.style.overflow = ''
}

// Para paneles que se abren sobre la pantalla: se cierran con la tecla Escape y bloquean el scroll de la página de atrás.
// useEffect corre código "de afuera" de React. La función que devuelve se ejecuta al cerrar el panel, para deshacer todo.
export function useDialogo(alCerrar: () => void) {
  // Guardamos la última versión de alCerrar sin volver a bloquear el scroll cada vez que el padre se redibuja
  const alCerrarActual = useRef(alCerrar)
  useEffect(() => {
    alCerrarActual.current = alCerrar
  })

  useEffect(() => {
    function alPresionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') alCerrarActual.current()
    }
    document.addEventListener('keydown', alPresionarTecla)
    bloquearScroll()
    return () => {
      document.removeEventListener('keydown', alPresionarTecla)
      liberarScroll()
    }
  }, [])
}
