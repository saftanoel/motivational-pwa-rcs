import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/outfit/wght.css'
import '@fontsource-variable/pixelify-sans/wght.css'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './contexts/ThemeContext'
import { bootstrapLocalData } from './lib/storage'
import { nowMs } from './lib/clock'

// Synchronous, before React renders: probe storage and preserve any unreadable data.
bootstrapLocalData(nowMs())

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element')

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
