import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {Provider} from '../src/components/ui/provider'
import { BrowserRouter } from 'react-router-dom'
import {Toaster} from 'sonner'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>
)