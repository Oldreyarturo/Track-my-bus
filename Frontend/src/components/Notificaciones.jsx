// src/components/Notificaciones.jsx
// Campana con contador de no leidas y lista desplegable.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

const ICONO = { credencial: '🎓', soporte: '💬', boleto: '🎫', incidencia: '⚠️', eta: '🚌', mantenimiento: '🔧', sistema: '🔔' }

function hace(fecha) {
  const min = Math.round((Date.now() - new Date(fecha)) / 60000)
  if (min < 1)  return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24)   return `hace ${h} h`
  return new Date(fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

export default function Notificaciones() {
  const [lista,   setLista]   = useState([])
  const [abierto, setAbierto] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  // Si falla (sin conexion) simplemente se reintenta en el siguiente ciclo
  const cargar = () => api.get('/notificaciones').then(r => setLista(r.data)).catch(() => null)

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, 30000)
    const onFocus = () => cargar()
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus) }
  }, [])

  // Cerrar al tocar fuera
  useEffect(() => {
    if (!abierto) return
    const fuera = e => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false) }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [abierto])

  const noLeidas = lista.filter(n => !n.leida).length

  const abrir = async n => {
    setAbierto(false)
    if (!n.leida) {
      setLista(l => l.map(x => x.id === n.id ? { ...x, leida: 1 } : x))
      await api.patch(`/notificaciones/${n.id}/leida`).catch(() => null)
    }
    const extra = typeof n.datos_extra === 'string' ? JSON.parse(n.datos_extra || 'null') : n.datos_extra
    if (extra?.url) navigate(extra.url)
  }

  const leerTodas = async () => {
    setLista(l => l.map(x => ({ ...x, leida: 1 })))
    await api.patch('/notificaciones/leidas').catch(() => null)
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => { setAbierto(a => !a); if (!abierto) cargar() }}
        aria-label={`Notificaciones${noLeidas ? `, ${noLeidas} sin leer` : ''}`}
        className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-blue-600 transition">
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {noLeidas > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-16 sm:top-12 sm:w-96 bg-white text-gray-800 rounded-2xl shadow-2xl border border-gray-100 z-[1100] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="font-semibold text-sm">Notificaciones</p>
            {noLeidas > 0 && (
              <button onClick={leerTodas} className="text-xs text-blue-700 font-medium hover:underline">
                Marcar todas como leidas
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-50">
            {lista.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">No tienes notificaciones</p>
            ) : lista.map(n => (
              <button key={n.id} onClick={() => abrir(n)}
                className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-gray-50 transition ${n.leida ? '' : 'bg-blue-50/60'}`}>
                <span className="text-lg leading-none mt-0.5" aria-hidden>{ICONO[n.tipo] || '🔔'}</span>
                <span className="flex-1 min-w-0">
                  <span className={`block text-sm ${n.leida ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>{n.titulo}</span>
                  {n.cuerpo && <span className="block text-xs text-gray-500 truncate">{n.cuerpo}</span>}
                  <span className="block text-[11px] text-gray-400 mt-0.5">{hace(n.created_at)}</span>
                </span>
                {!n.leida && <span className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
