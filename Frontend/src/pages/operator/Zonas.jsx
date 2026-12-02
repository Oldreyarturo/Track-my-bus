// src/pages/operator/Zonas.jsx
// Zonas (areas conurbadas) a las que pertenecen las rutas. Solo admin.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'

const VACIO = { nombre: '', descripcion: '' }

export default function Zonas() {
  const [zonas,    setZonas]    = useState([])
  const [loading,  setLoading]  = useState(true)
  const [form,     setForm]     = useState(null) // null = cerrado; {id?} = crear/editar
  const [guardando, setGuardando] = useState(false)
  const [error,    setError]    = useState('')
  const [toast,    setToast]    = useState('')

  const aviso = msg => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  const cargar = () =>
    api.get('/zonas').then(r => setZonas(r.data)).catch(() => setZonas([])).finally(() => setLoading(false))

  useEffect(() => { cargar() }, [])

  const guardar = async e => {
    e.preventDefault(); setError(''); setGuardando(true)
    try {
      if (form.id) await api.put(`/zonas/${form.id}`, form)
      else         await api.post('/zonas', form)
      aviso(form.id ? 'Zona actualizada' : 'Zona creada')
      setForm(null); cargar()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally { setGuardando(false) }
  }

  const eliminar = async z => {
    if (!confirm(`¿Eliminar la zona "${z.nombre}"?`)) return
    try { await api.delete(`/zonas/${z.id}`); aviso('Zona eliminada'); cargar() }
    catch (err) { alert(err.response?.data?.error || 'No se pudo eliminar') }
  }

  const input = 'w-full border rounded-lg px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      {toast && (
        <div className="fixed top-16 left-4 right-4 sm:left-auto z-[1001] bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm text-center">{toast}</div>
      )}

      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to="/dashboard" className="text-blue-700 hover:underline text-sm">← Dashboard</Link>
            <h1 className="text-2xl font-bold text-gray-800">Zonas</h1>
          </div>
          <button onClick={() => { setError(''); setForm({ ...VACIO }) }}
            className="bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-800">
            + Nueva zona
          </button>
        </div>
        <p className="text-sm text-gray-500">
          Una zona es el área conurbada donde opera un grupo de rutas (por ejemplo, Colima–Villa de Álvarez o Manzanillo).
          Cada ruta pertenece a una zona.
        </p>

        {loading ? (
          <p className="text-gray-400 animate-pulse">Cargando...</p>
        ) : zonas.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-8 text-center text-gray-400">Aún no hay zonas. Crea la primera.</div>
        ) : (
          <ul className="space-y-2">
            {zonas.map(z => (
              <li key={z.id} className="bg-white rounded-2xl shadow p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800">{z.nombre}</p>
                  {z.descripcion && <p className="text-sm text-gray-500">{z.descripcion}</p>}
                  <p className="text-xs text-gray-400 mt-1">{z.total_rutas} ruta{z.total_rutas == 1 ? '' : 's'} activa{z.total_rutas == 1 ? '' : 's'}</p>
                </div>
                <div className="flex gap-3 shrink-0 text-xs font-medium">
                  <button onClick={() => { setError(''); setForm({ id: z.id, nombre: z.nombre, descripcion: z.descripcion || '' }) }}
                    className="text-blue-600 hover:text-blue-800">Editar</button>
                  <button onClick={() => eliminar(z)} className="text-red-500 hover:text-red-700">Eliminar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/40 z-[1100] flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={guardar} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3">
            <h2 className="text-lg font-bold text-gray-800">{form.id ? 'Editar zona' : 'Nueva zona'}</h2>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Nombre *</label>
              <input required maxLength={100} value={form.nombre} placeholder="Ej. Manzanillo"
                onChange={e => setForm({ ...form, nombre: e.target.value })} className={input} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Descripción</label>
              <input maxLength={255} value={form.descripcion} placeholder="Opcional"
                onChange={e => setForm({ ...form, descripcion: e.target.value })} className={input} />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setForm(null)} className="flex-1 border border-gray-300 rounded-xl py-2.5 text-sm">Cancelar</button>
              <button type="submit" disabled={guardando}
                className="flex-1 bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-800 disabled:opacity-50">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
