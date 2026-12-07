import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import AuthProvider from './contexto/AuthProvider.tsx'
import CarritoProvider from './contexto/CarritoProvider.tsx'

// BrowserRouter permite que la URL cambie (/cocina, /admin) sin recargar la página.
// CarritoProvider y AuthProvider van por fuera de App para que todas las páginas compartan el carrito y la sesión.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CarritoProvider>
          <App />
        </CarritoProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
