// Aviso sonoro para la cocina. Genera el sonido con la Web Audio API, así que no hace falta ningún archivo de audio.
//
// Los navegadores NO dejan reproducir sonido hasta que la persona toca algo en la página.
// Por eso la pantalla de cocina tiene un botón "Activar sonido": al tocarlo se llama a habilitarSonido().

let contexto: AudioContext | null = null
let habilitado = false

// Un tono simple: arranca suave, sube rápido y se apaga (así no hace "clic" al empezar ni al terminar).
function tono(audio: AudioContext, frecuencia: number, inicio: number, duracion: number) {
  const oscilador = audio.createOscillator()
  const volumen = audio.createGain()
  oscilador.type = 'sine'
  oscilador.frequency.value = frecuencia
  volumen.gain.setValueAtTime(0.0001, inicio)
  volumen.gain.exponentialRampToValueAtTime(0.4, inicio + 0.02)
  volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion)
  oscilador.connect(volumen)
  volumen.connect(audio.destination)
  oscilador.start(inicio)
  oscilador.stop(inicio + duracion)
}

// "Ding-dong" repetido tres veces, para que se escuche aunque haya ruido en la cocina.
export function reproducirAviso() {
  if (!habilitado || !contexto) return
  const ahora = contexto.currentTime
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const base = ahora + vuelta * 0.7
    tono(contexto, 880, base, 0.3)
    tono(contexto, 1175, base + 0.25, 0.4)
  }
}

// Devuelve true si el sonido quedó activo. Tiene que llamarse desde un toque del usuario.
export function habilitarSonido(): boolean {
  try {
    contexto ??= new AudioContext()
    void contexto.resume()
    habilitado = true
    reproducirAviso() // suena una vez para que la persona confirme que anda
    return true
  } catch {
    return false
  }
}

export function silenciarSonido() {
  habilitado = false
}
