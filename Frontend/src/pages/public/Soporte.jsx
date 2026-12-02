// src/pages/public/Soporte.jsx
// Lista de tickets. Usuarios ven los suyos; admin/operador ven todos.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'
import { useAuth } from '../../context/AuthContext'
import { CATEGORIAS, ESTADOS } from '../../util/soporte'

const fecha = f => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function NuevoTicket({ onCreado, onCancelar }) {
  const [form,     setForm]     = useState({ categoria: 'boletos', asunto: '', mensaje: '' })
  const [enviando, setEnviando] = useState(false)
  const [error,    setError]    = useState('')
  const input = 'w-full border rounded-lg px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  const enviar = async e => {
    e.preventDefault(); setError(''); setEnviando(true)
    try {
      const { data } = await api.post('/soporte/tickets', form)
      onCreado(data.id)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo enviar')
    } finally { setEnviando(false) }
  }

  return (
    <form onSubmit={enviar} className="bg-white rounded-2xl shadow p-5 space-y-3">
      <h2 className="font-semibold text-gray-800">Nuevo ticket</h2>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">¿Con que necesitas ayuda?</label>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(CATEGORIAS).map(([k, v]) => (
            <button key={k} type="button" onClick={() => setForm({ ...form, categoria: k })}
              className={`text-sm px-3 py-1.5 rounded-full border transition ${form.categoria === k ? 'bg-blue-700 text-white border-blue-700' : 'border-gray-300 text-gray-600'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Asunto *</label>
        <input required maxLength={150} value={form.asunto} placeholder="Ej. Pague mi boleto y no aparece"
          onChange={e => setForm({ ...form, asunto: e.target.value })} className={input} />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Describe el problema *</label>
        <textarea required rows={4} maxLength={2000} value={form.mensaje}
          placeholder="Cuéntanos qué pasó, cuándo y qué esperabas que pasara"
          onChange={e => setForm({ ...form, mensaje: e.target.value })} className={input} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancelar} className="flex-1 border border-gray-300 rounded-xl py-2.5 text-sm">Cancelar</button>
        <button type="submit" disabled={enviando}
          className="flex-[2] bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-800 disabled:opacity-50">
          {enviando ? 'Enviando...' : 'Enviar'}
        </button>
      </div>
    </form>
  )
}

export default function Soporte() {
  const { usuario } = useAuth()
  const navigate    = useNavigate()
  const esStaff     = ['admin', 'operador'].includes(usuario?.rol)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtro,  setFiltro]  = useState(esStaff ? 'pendientes' : 'todos')
  const [nuevo,   setNuevo]   = useState(false)

  useEffect(() => {
    api.get('/soporte/tickets')
      .then(r => setTickets(r.data)).catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const visibles = tickets.filter(t =>
    filtro === 'pendientes' ? ['abierto', 'en_proceso'].includes(t.estado)
    : filtro === 'cerrados'  ? ['resuelto', 'cerrado'].includes(t.estado)
    : true)

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to={esStaff ? '/dashboard' : '/'} className="text-blue-700 hover:underline text-sm inline-block mb-1">
              ← {esStaff ? 'Dashboard' : 'Volver al mapa'}
            </Link>
            <h1 className="text-2xl font-bold text-gray-800">Soporte</h1>
            <p className="text-sm text-gray-500">
              {esStaff ? 'Tickets de todos los usuarios' : '¿Algo no funciona? Escríbenos y te respondemos aquí.'}
            </p>
          </div>
          {!nuevo && (
            <button onClick={() => setNuevo(true)}
              className="bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800">
              + Nuevo ticket
            </button>
          )}
        </div>

        {nuevo && <NuevoTicket onCancelar={() => setNuevo(false)} onCreado={id => navigate(`/soporte/${id}`)} />}

        <div className="flex gap-2">
          {[['pendientes', 'Pendientes'], ['cerrados', 'Resueltos'], ['todos', 'Todos']].map(([v, l]) => (
            <button key={v} onClick={() => setFiltro(v)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border ${filtro === v ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-gray-600 border-gray-300'}`}>
              {l}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-gray-400 animate-pulse">Cargando...</p>
        ) : visibles.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-8 text-center text-gray-400 text-sm">
            {tickets.length === 0 && !esStaff ? 'Aún no has abierto ningún ticket.' : 'No hay tickets en esta vista.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {visibles.map(t => {
              const esperaRespuesta = esStaff ? !t.ultimo_es_staff : !!t.ultimo_es_staff
              return (
                <li key={t.id}>
                  <Link to={`/soporte/${t.id}`}
                    className="block bg-white rounded-2xl shadow p-4 hover:ring-2 hover:ring-blue-300 transition">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-gray-800 min-w-0 truncate">
                        <span className="text-gray-400 font-normal">#{t.id}</span> {t.asunto}
                      </p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${ESTADOS[t.estado].cls}`}>
                        {ESTADOS[t.estado].txt}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 truncate mt-1">{t.ultimo_mensaje}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-400">
                      <span>{CATEGORIAS[t.categoria]}</span>
                      {esStaff && <span className="truncate">{t.nombre} {t.apellidos}</span>}
                      <span>{fecha(t.updated_at)}</span>
                      {esperaRespuesta && ['abierto', 'en_proceso'].includes(t.estado) && (
                        <span className="text-blue-700 font-semibold">
                          {esStaff ? '● Espera tu respuesta' : '● Nueva respuesta'}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
