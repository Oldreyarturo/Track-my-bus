// src/pages/public/SoporteTicket.jsx
// Conversacion de un ticket de soporte (estilo chat).
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'
import { useAuth } from '../../context/AuthContext'
import { CATEGORIAS, ESTADOS } from '../../util/soporte'

const hora = f => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function SoporteTicket() {
  const { id }      = useParams()
  const { usuario } = useAuth()
  const esStaff     = ['admin', 'operador'].includes(usuario?.rol)
  const [ticket,   setTicket]   = useState(null)
  const [error,    setError]    = useState('')
  const [texto,    setTexto]    = useState('')
  const [enviando, setEnviando] = useState(false)
  const finRef = useRef(null)

  const cargar = async () => {
    try { const { data } = await api.get(`/soporte/tickets/${id}`); setTicket(data); setError('') }
    catch (err) { setError(err.response?.data?.error || 'No se pudo cargar el ticket') }
  }

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, 20000) // refresco ligero para ver respuestas nuevas
    return () => clearInterval(t)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { finRef.current?.scrollIntoView({ block: 'end' }) }, [ticket?.mensajes?.length])

  const enviar = async e => {
    e.preventDefault()
    if (!texto.trim()) return
    setEnviando(true)
    try {
      await api.post(`/soporte/tickets/${id}/mensajes`, { mensaje: texto })
      setTexto('')
      await cargar()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo enviar')
    } finally { setEnviando(false) }
  }

  const cambiarEstado = async estado => {
    try { await api.patch(`/soporte/tickets/${id}/estado`, { estado }); await cargar() }
    catch (err) { setError(err.response?.data?.error || 'No se pudo actualizar') }
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto p-4">
          {error ? <p className="text-red-600">{error}</p> : <p className="text-gray-400 animate-pulse">Cargando...</p>}
          <Link to="/soporte" className="text-blue-700 text-sm hover:underline">← Volver a soporte</Link>
        </div>
      </div>
    )
  }

  const cerrado = ticket.estado === 'cerrado'

  return (
    <div className="h-[100dvh] flex flex-col bg-gray-50">
      <Navbar />

      {/* Encabezado del ticket */}
      <div className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-1">
          <Link to="/soporte" className="text-blue-700 text-sm hover:underline">← Soporte</Link>
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-bold text-gray-800 min-w-0">
              <span className="text-gray-400 font-normal">#{ticket.id}</span> {ticket.asunto}
            </h1>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${ESTADOS[ticket.estado].cls}`}>
              {ESTADOS[ticket.estado].txt}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            {CATEGORIAS[ticket.categoria]}
            {esStaff && <> · {ticket.nombre} {ticket.apellidos} ({ticket.email})</>}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {esStaff && !cerrado && ticket.estado !== 'resuelto' && (
              <button onClick={() => cambiarEstado('resuelto')}
                className="text-xs px-3 py-1.5 rounded-full bg-green-600 text-white font-semibold">Marcar resuelto</button>
            )}
            {!esStaff && !cerrado && ticket.estado !== 'resuelto' && (
              <button onClick={() => cambiarEstado('resuelto')}
                className="text-xs px-3 py-1.5 rounded-full border border-green-600 text-green-700 font-semibold">Ya se resolvió</button>
            )}
            {!cerrado && (
              <button onClick={() => cambiarEstado('cerrado')}
                className="text-xs px-3 py-1.5 rounded-full border border-gray-300 text-gray-600">Cerrar ticket</button>
            )}
            {esStaff && cerrado && (
              <button onClick={() => cambiarEstado('abierto')}
                className="text-xs px-3 py-1.5 rounded-full border border-blue-600 text-blue-700">Reabrir</button>
            )}
          </div>
        </div>
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-4 space-y-3">
          {ticket.mensajes.map(m => {
            const mio = m.autor_id === usuario?.id
            return (
              <div key={m.id} className={`flex ${mio ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm
                  ${mio ? 'bg-blue-700 text-white rounded-br-md' : 'bg-white text-gray-800 rounded-bl-md'}`}>
                  {!mio && (
                    <p className={`text-xs font-semibold mb-0.5 ${m.es_staff ? 'text-blue-700' : 'text-gray-500'}`}>
                      {m.es_staff ? `${m.autor} · Soporte` : m.autor}
                    </p>
                  )}
                  <p className="text-sm whitespace-pre-wrap break-words">{m.mensaje}</p>
                  <p className={`text-[11px] mt-1 text-right ${mio ? 'text-blue-200' : 'text-gray-400'}`}>{hora(m.created_at)}</p>
                </div>
              </div>
            )
          })}
          <div ref={finRef} />
        </div>
      </div>

      {/* Caja de respuesta */}
      <div className="bg-white border-t">
        <div className="max-w-3xl mx-auto px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {error && <p className="text-red-600 text-xs px-1 pb-1">{error}</p>}
          {cerrado ? (
            <p className="text-sm text-gray-500 text-center py-2">
              Este ticket está cerrado. <Link to="/soporte" className="text-blue-700 underline">Abre uno nuevo</Link> si necesitas más ayuda.
            </p>
          ) : (
            <form onSubmit={enviar} className="flex items-end gap-2">
              <textarea rows={1} value={texto} maxLength={2000}
                onChange={e => setTexto(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) { e.preventDefault(); enviar(e) } }}
                placeholder="Escribe un mensaje..."
                className="flex-1 resize-none max-h-32 border rounded-2xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="submit" disabled={enviando || !texto.trim()} aria-label="Enviar"
                className="shrink-0 w-11 h-11 rounded-full bg-blue-700 text-white flex items-center justify-center disabled:opacity-40">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
