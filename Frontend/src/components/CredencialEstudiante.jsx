// src/components/CredencialEstudiante.jsx
// Tarjeta del perfil para solicitar la validacion como estudiante:
// numero de control + institucion + foto de la credencial.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const INSTITUCIONES = [
  'Instituto Tecnologico de Colima',
  'Universidad de Colima',
  'Universidad Vizcaya de las Americas',
  'Universidad Multitecnica Profesional',
  'CBTIS / CETIS',
  'COBAEC',
]

/** Reduce la foto a max 1600 px y la convierte a JPEG para que pese poco. */
async function comprimir(file) {
  const bitmap = await createImageBitmap(file)
  const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width  = Math.round(bitmap.width  * escala)
  canvas.height = Math.round(bitmap.height * escala)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}

const ESTADO = {
  pendiente: { txt: 'En revision',  cls: 'bg-yellow-100 text-yellow-800' },
  aprobada:  { txt: 'Validada',     cls: 'bg-green-100 text-green-700' },
  rechazada: { txt: 'Rechazada',    cls: 'bg-red-100 text-red-700' },
}

export default function CredencialEstudiante() {
  const { usuario, actualizarUsuario } = useAuth()
  const [solicitud, setSolicitud] = useState(undefined) // undefined = cargando
  const [editando,  setEditando]  = useState(false)
  const [form,      setForm]      = useState({ numero_control: '', institucion: '', carrera: '' })
  const [foto,      setFoto]      = useState(null)      // data URL comprimida
  const [enviando,  setEnviando]  = useState(false)
  const [error,     setError]     = useState('')
  const [ok,        setOk]        = useState('')
  const fileRef = useRef(null)

  const [validaServidor, setValidaServidor] = useState(false)

  const cargar = async () => {
    try {
      // /auth/me es la fuente de verdad (incluye estudiantes validados antes de existir este formulario)
      const [{ data: yo }, { data }] = await Promise.all([api.get('/auth/me'), api.get('/credenciales/mia')])
      setSolicitud(data)
      setValidaServidor(!!yo.credencial_valida)
      if (!!usuario?.credencial_valida !== !!yo.credencial_valida || !!usuario?.es_estudiante !== !!yo.es_estudiante)
        actualizarUsuario({ credencial_valida: yo.credencial_valida, es_estudiante: yo.es_estudiante })
    } catch { setSolicitud(null) }
  }
  useEffect(() => { cargar() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const elegirFoto = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!file.type.startsWith('image/')) return setError('Selecciona una imagen (foto de tu credencial)')
    try { setFoto(await comprimir(file)) }
    catch { setError('No pudimos leer esa imagen. Intenta con una foto JPG o PNG.') }
  }

  const enviar = async e => {
    e.preventDefault(); setError('')
    if (!foto) return setError('Toma o sube una foto de tu credencial')
    setEnviando(true)
    try {
      const { data } = await api.post('/credenciales', { ...form, imagen: foto })
      setOk(data.message); setTimeout(() => setOk(''), 4000)
      setEditando(false); setFoto(null)
      await cargar()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo enviar. Intenta de nuevo.')
    } finally { setEnviando(false) }
  }

  const empezar = () => {
    setForm({
      numero_control: solicitud?.numero_control || '',
      institucion:    solicitud?.institucion    || '',
      carrera:        solicitud?.carrera        || '',
    })
    setFoto(null); setError(''); setEditando(true)
  }

  if (solicitud === undefined)
    return <div className="bg-white rounded-2xl shadow p-6 text-sm text-gray-400 animate-pulse">Cargando credencial...</div>

  const estado = solicitud ? ESTADO[solicitud.estado] : validaServidor ? ESTADO.aprobada : null
  const input  = 'w-full border rounded-lg px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="bg-white rounded-2xl shadow p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-gray-700">Credencial estudiantil</h2>
          <p className="text-xs text-gray-400 mt-0.5">Validala para comprar boletos con tarifa de estudiante</p>
        </div>
        {estado && <span className={`text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${estado.cls}`}>{estado.txt}</span>}
      </div>

      {ok && <p className="bg-green-50 text-green-700 text-sm rounded-lg px-3 py-2">{ok}</p>}

      {/* Resumen del estado actual */}
      {!editando && solicitud && (
        <div className="space-y-3">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div><dt className="text-xs text-gray-400">Numero de control</dt><dd className="font-medium">{solicitud.numero_control}</dd></div>
            <div><dt className="text-xs text-gray-400">Institucion</dt><dd className="font-medium">{solicitud.institucion}</dd></div>
            {solicitud.carrera && <div><dt className="text-xs text-gray-400">Carrera</dt><dd className="font-medium">{solicitud.carrera}</dd></div>}
            <div><dt className="text-xs text-gray-400">Enviada</dt><dd>{new Date(solicitud.created_at).toLocaleDateString('es-MX')}</dd></div>
          </dl>

          {solicitud.estado === 'pendiente' && (
            <p className="text-sm text-gray-600 bg-yellow-50 rounded-lg px-3 py-2">
              Un administrador revisara tu credencial. Te llegara una notificacion con el resultado.
            </p>
          )}
          {solicitud.estado === 'rechazada' && (
            <div className="text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2">
              <p className="font-semibold">Motivo del rechazo</p>
              <p>{solicitud.motivo_rechazo}</p>
            </div>
          )}
          {solicitud.estado === 'aprobada' ? (
            <Link to="/boletos" className="block text-center w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800">
              Comprar boletos
            </Link>
          ) : (
            <button onClick={empezar}
              className="w-full border border-blue-700 text-blue-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-50">
              {solicitud.estado === 'rechazada' ? 'Corregir y enviar de nuevo' : 'Reemplazar datos o foto'}
            </button>
          )}
        </div>
      )}

      {!editando && !solicitud && validaServidor && (
        <Link to="/boletos" className="block text-center w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800">
          Comprar boletos
        </Link>
      )}

      {!editando && !solicitud && !validaServidor && (
        <button onClick={empezar}
          className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800">
          Soy estudiante — validar credencial
        </button>
      )}

      {/* Formulario */}
      {editando && (
        <form onSubmit={enviar} className="space-y-3">
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Numero de control *</label>
              <input required inputMode="text" autoCapitalize="characters" maxLength={20}
                value={form.numero_control} placeholder="22460311"
                onChange={e => setForm({ ...form, numero_control: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') })}
                className={input} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Institucion *</label>
              <input required list="instituciones" maxLength={150}
                value={form.institucion} placeholder="Escribe o elige"
                onChange={e => setForm({ ...form, institucion: e.target.value })}
                className={input} />
              <datalist id="instituciones">{INSTITUCIONES.map(i => <option key={i} value={i} />)}</datalist>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Carrera (opcional)</label>
            <input maxLength={150} value={form.carrera}
              onChange={e => setForm({ ...form, carrera: e.target.value })} className={input} />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Foto de tu credencial *</label>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={elegirFoto} />
            {foto ? (
              <div className="relative rounded-xl overflow-hidden border bg-gray-50">
                <img src={foto} alt="Vista previa de la credencial" className="w-full max-h-64 object-contain" />
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="absolute bottom-2 right-2 bg-white/90 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-full shadow">
                  Cambiar foto
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-gray-300 rounded-xl py-8 flex flex-col items-center gap-1 text-gray-500 hover:border-blue-400 hover:text-blue-700 transition">
                <span className="text-3xl" aria-hidden>📷</span>
                <span className="text-sm font-medium">Tomar o subir foto</span>
                <span className="text-xs text-gray-400">Que se lea tu nombre, numero de control y vigencia</span>
              </button>
            )}
            <p className="text-[11px] text-gray-400 mt-1.5">
              Tu foto se guarda cifrada y solo la ve el personal que valida credenciales.
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setEditando(false)}
              className="flex-1 border border-gray-300 rounded-xl py-2.5 text-sm hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" disabled={enviando}
              className="flex-[2] bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-50">
              {enviando ? 'Enviando...' : 'Enviar para revision'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
