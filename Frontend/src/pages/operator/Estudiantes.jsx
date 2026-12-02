import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'

const FILTROS = [
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'aprobada',  label: 'Aprobadas' },
  { value: 'rechazada', label: 'Rechazadas' },
  { value: '',          label: 'Todas' },
]

const ESTADO = {
  pendiente: { txt: 'Pendiente', cls: 'bg-yellow-100 text-yellow-800' },
  aprobada:  { txt: 'Aprobada',  cls: 'bg-green-100 text-green-700' },
  rechazada: { txt: 'Rechazada', cls: 'bg-red-100 text-red-700' },
}

const MOTIVOS = [
  'La foto esta borrosa o no se lee',
  'La credencial esta vencida',
  'El nombre no coincide con tu cuenta',
  'El numero de control no coincide con la credencial',
  'No es una credencial estudiantil',
]

const fecha = f => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function ModalRevision({ sol, onCerrar, onListo }) {
  const [img,       setImg]       = useState(null)
  const [errorImg,  setErrorImg]  = useState(false)
  const [rechazar,  setRechazar]  = useState(false)
  const [motivo,    setMotivo]    = useState('')
  const [enviando,  setEnviando]  = useState(false)
  const [error,     setError]     = useState('')

  // La imagen viene de un endpoint protegido: se descarga con la sesion y se muestra como blob
  useEffect(() => {
    let url
    api.get(`/credenciales/${sol.id}/imagen`, { responseType: 'blob' })
      .then(r => { url = URL.createObjectURL(r.data); setImg(url) })
      .catch(() => setErrorImg(true))
    return () => url && URL.revokeObjectURL(url)
  }, [sol.id])

  const resolver = async estado => {
    setError('')
    if (estado === 'rechazada' && motivo.trim().length < 5) return setError('Escribe el motivo del rechazo')
    setEnviando(true)
    try {
      await api.patch(`/credenciales/${sol.id}`, { estado, motivo })
      onListo(estado === 'aprobada' ? 'Credencial aprobada' : 'Credencial rechazada')
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally { setEnviando(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[1100] flex items-end sm:items-center justify-center sm:p-4" onClick={onCerrar}>
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-white px-5 pt-4 pb-3 border-b flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-800">Revisar credencial</h2>
            <p className="text-sm text-gray-500 truncate">{sol.nombre} {sol.apellidos} · {sol.email}</p>
          </div>
          <button onClick={onCerrar} aria-label="Cerrar" className="text-gray-400 hover:text-gray-600 text-3xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl overflow-hidden bg-gray-100 min-h-48 flex items-center justify-center">
            {img ? (
              <a href={img} target="_blank" rel="noopener noreferrer" title="Abrir en tamano completo">
                <img src={img} alt="Credencial del estudiante" className="max-w-full max-h-[50vh] object-contain" />
              </a>
            ) : errorImg ? (
              <p className="text-sm text-red-500 p-6">No se pudo cargar la imagen</p>
            ) : (
              <p className="text-sm text-gray-400 animate-pulse p-6">Cargando imagen...</p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm bg-gray-50 rounded-xl p-3">
            <div><dt className="text-xs text-gray-400">Numero de control</dt><dd className="font-semibold font-mono">{sol.numero_control}</dd></div>
            <div><dt className="text-xs text-gray-400">Institucion</dt><dd className="font-medium">{sol.institucion}</dd></div>
            <div><dt className="text-xs text-gray-400">Carrera</dt><dd>{sol.carrera || '—'}</dd></div>
            <div><dt className="text-xs text-gray-400">Enviada</dt><dd>{fecha(sol.created_at)}</dd></div>
          </dl>
          <p className="text-xs text-gray-500">
            Verifica que el <b>nombre</b> y el <b>numero de control</b> coincidan con la foto y que la credencial este <b>vigente</b>.
          </p>

          {sol.estado !== 'pendiente' && (
            <p className="text-sm text-gray-600">
              Estado actual: <b>{ESTADO[sol.estado].txt}</b>
              {sol.revisor_nombre && <> por {sol.revisor_nombre}</>}
              {sol.motivo_rechazo && <> — “{sol.motivo_rechazo}”</>}
            </p>
          )}

          {error && <p className="text-red-600 text-sm">{error}</p>}

          {rechazar ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-500">Motivo (el alumno lo vera)</label>
              <div className="flex flex-wrap gap-1.5">
                {MOTIVOS.map(m => (
                  <button key={m} type="button" onClick={() => setMotivo(m)}
                    className={`text-xs px-2.5 py-1 rounded-full border ${motivo === m ? 'bg-red-50 border-red-400 text-red-700' : 'border-gray-300 text-gray-600'}`}>
                    {m}
                  </button>
                ))}
              </div>
              <textarea rows={2} maxLength={500} value={motivo} onChange={e => setMotivo(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
              <div className="flex gap-2">
                <button onClick={() => setRechazar(false)} className="flex-1 border border-gray-300 rounded-xl py-2.5 text-sm">Volver</button>
                <button onClick={() => resolver('rechazada')} disabled={enviando}
                  className="flex-[2] bg-red-500 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-red-600 disabled:opacity-50">
                  {enviando ? 'Guardando...' : 'Confirmar rechazo'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setRechazar(true)}
                className="flex-1 border border-red-300 text-red-600 rounded-xl py-2.5 text-sm font-semibold hover:bg-red-50">
                {sol.estado === 'aprobada' ? 'Revocar' : 'Rechazar'}
              </button>
              {sol.estado !== 'aprobada' && (
                <button onClick={() => resolver('aprobada')} disabled={enviando}
                  className="flex-[2] bg-green-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-green-700 disabled:opacity-50">
                  {enviando ? 'Guardando...' : 'Aprobar'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Estudiantes() {
  const [lista,   setLista]   = useState([])
  const [loading, setLoading] = useState(true)
  const [filtro,  setFiltro]  = useState('pendiente')
  const [busca,   setBusca]   = useState('')
  const [abierta, setAbierta] = useState(null)
  const [toast,   setToast]   = useState('')

  const cargar = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/credenciales', { params: filtro ? { estado: filtro } : {} })
      setLista(data)
    } catch { setLista([]) } finally { setLoading(false) }
  }
  useEffect(() => { cargar() }, [filtro]) // eslint-disable-line react-hooks/exhaustive-deps

  const q = busca.trim().toLowerCase()
  const filtrados = q
    ? lista.filter(s => `${s.nombre} ${s.apellidos} ${s.email} ${s.numero_control} ${s.institucion}`.toLowerCase().includes(q))
    : lista

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {toast && (
        <div className="fixed top-16 left-4 right-4 sm:left-auto z-[1001] bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm text-center">
          {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link to="/dashboard" className="text-blue-700 hover:underline text-sm">← Dashboard</Link>
          <h1 className="text-2xl font-bold text-gray-800">Credenciales estudiantiles</h1>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {FILTROS.map(f => (
            <button key={f.value} onClick={() => setFiltro(f.value)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition
                ${filtro === f.value ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}>
              {f.label}
            </button>
          ))}
        </div>

        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por nombre, correo o numero de control"
          className="w-full border rounded-lg px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />

        {loading ? (
          <p className="text-gray-400 animate-pulse">Cargando...</p>
        ) : filtrados.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-8 text-center text-gray-400">
            {filtro === 'pendiente' ? 'No hay credenciales pendientes de revisar 🎉' : 'No hay resultados'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtrados.map(s => (
              <button key={s.id} onClick={() => setAbierta(s)}
                className="text-left bg-white rounded-2xl shadow p-4 hover:ring-2 hover:ring-blue-300 transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 truncate">{s.nombre} {s.apellidos}</p>
                    <p className="text-xs text-gray-500 truncate">{s.email}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${ESTADO[s.estado].cls}`}>
                    {ESTADO[s.estado].txt}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                  <span>No. control: <b className="font-mono">{s.numero_control}</b></span>
                  <span className="truncate">{s.institucion}</span>
                </div>
                <p className="mt-2 text-xs text-gray-400">
                  Enviada {fecha(s.created_at)}
                  {s.estado === 'rechazada' && s.motivo_rechazo && <> · {s.motivo_rechazo}</>}
                </p>
                {s.estado === 'pendiente' && <p className="mt-2 text-sm font-semibold text-blue-700">Revisar →</p>}
              </button>
            ))}
          </div>
        )}
      </div>

      {abierta && (
        <ModalRevision sol={abierta} onCerrar={() => setAbierta(null)}
          onListo={msg => { setAbierta(null); setToast(msg); setTimeout(() => setToast(''), 3000); cargar() }} />
      )}
    </div>
  )
}
