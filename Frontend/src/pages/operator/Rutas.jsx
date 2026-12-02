import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Navbar from '../../components/Navbar'
import EditorRuta from '../../components/EditorRuta'

const POR_PAGINA = 10

const TIPO_COLOR = {
  urbana:    'bg-blue-50 text-blue-700',
  suburbana: 'bg-purple-50 text-purple-700',
  foranea:   'bg-orange-50 text-orange-700',
}

function exportarCSV(rutas) {
  const cabecera = ['ID','Nombre','Clave','Tipo','Empresa','Zona','Precio','Accesible']
  const filas = rutas.map(r => [
    r.id, r.nombre, r.clave || '', r.tipo,
    r.empresa || '', r.zona || '', r.precio ?? '0.00',
    r.accesible ? 'Si' : 'No',
  ])
  const csv  = [cabecera, ...filas].map(f => f.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href     = URL.createObjectURL(blob)
  link.download = `rutas-${new Date().toISOString().slice(0,10)}.csv`
  link.click()
}

function ordenar(lista, campo, dir) {
  return [...lista].sort((a, b) => {
    const va = (a[campo] ?? '').toString().toLowerCase()
    const vb = (b[campo] ?? '').toString().toLowerCase()
    return dir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va)
  })
}

const aParadaApi = p => ({ id: p.id, nombre: p.nombre, latitud: p.lat, longitud: p.lng, es_terminal: p.es_terminal, accesible: p.accesible })

/** Guarda recorrido y paradas de una ruta. Devuelve un mensaje de error o null. */
async function guardarMapa(rutaId, puntos, paradas) {
  try {
    if (puntos.length > 1) {
      await api.put(`/rutas/${rutaId}/polyline`, {
        puntos: puntos.map((p, i) => ({ orden: i + 1, latitud: p.lat, longitud: p.lng })),
      })
    }
    await api.put(`/rutas/${rutaId}/paradas`, { paradas: paradas.map(aParadaApi) })
    return null
  } catch (err) {
    return err.response?.data?.error || 'No se pudo guardar el recorrido o las paradas'
  }
}

export default function Rutas() {
  const [rutas,       setRutas]       = useState([])
  const [empresas,    setEmpresas]    = useState([])
  const [zonas,       setZonas]       = useState([])
  const [modal,       setModal]       = useState(false)
  const [modalEditar, setModalEditar] = useState(null)
  const [toast,       setToast]       = useState('')
  const [error,       setError]       = useState('')
  const [loading,     setLoading]     = useState(false)
  const [puntos,      setPuntos]      = useState([])
  const [paradas,     setParadas]     = useState([])
  const [modalMapa,   setModalMapa]   = useState(null) // ruta existente cuyo mapa se edita
  const [cargandoMapa, setCargandoMapa] = useState(false)
  const [paso,        setPaso]        = useState(1)
  const [form, setForm] = useState({
    nombre: '', clave: '', tipo: 'urbana', color_hex: '#2563EB',
    empresa_id: '', zona_id: '', precio: '', accesible: false,
  })

  // Filtros
  const [busqueda,      setBusqueda]      = useState('')
  const [filtroTipo,    setFiltroTipo]    = useState('todos')
  const [filtroEmpresa, setFiltroEmpresa] = useState('todos')
  const [pagina,        setPagina]        = useState(1)
  const [orden,         setOrden]         = useState({ campo: 'nombre', dir: 'asc' })

  const mostrarToast = msg => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const cargar = async () => {
    const [r, e, z] = await Promise.all([api.get('/rutas'), api.get('/empresas'), api.get('/zonas')])
    setRutas(r.data); setEmpresas(e.data); setZonas(z.data)
  }

  useEffect(() => { cargar() }, [])
  useEffect(() => { setPagina(1) }, [busqueda, filtroTipo, filtroEmpresa, orden])

  const toggleOrden = campo => setOrden(o =>
    o.campo === campo ? { campo, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { campo, dir: 'asc' }
  )
  const icono = campo => orden.campo === campo ? (orden.dir === 'asc' ? ' ↑' : ' ↓') : ''

  const rutasFiltradas = useMemo(() => {
    const filtradas = rutas.filter(r => {
      const texto = `${r.nombre} ${r.clave || ''} ${r.empresa || ''}`.toLowerCase()
      if (busqueda && !texto.includes(busqueda.toLowerCase())) return false
      if (filtroTipo    !== 'todos' && r.tipo !== filtroTipo) return false
      if (filtroEmpresa !== 'todos' && String(r.empresa_id) !== filtroEmpresa) return false
      return true
    })
    return ordenar(filtradas, orden.campo, orden.dir)
  }, [rutas, busqueda, filtroTipo, filtroEmpresa, orden])

  const totalPaginas = Math.max(1, Math.ceil(rutasFiltradas.length / POR_PAGINA))
  const rutasPagina  = rutasFiltradas.slice((pagina-1)*POR_PAGINA, pagina*POR_PAGINA)
  const hayFiltros   = busqueda || filtroTipo !== 'todos' || filtroEmpresa !== 'todos'

  const abrirModal = () => {
    setModal(true); setPuntos([]); setParadas([]); setPaso(1); setError('')
    setForm({ nombre:'', clave:'', tipo:'urbana', color_hex:'#2563EB', empresa_id:'', zona_id:'', precio:'', accesible: false })
  }

  const crear = async e => {
    if (e?.preventDefault) e.preventDefault()
    setError(''); setLoading(true)
    try {
      const { data: nuevaRuta } = await api.post('/rutas', form)
      if (nuevaRuta.id && (puntos.length > 1 || paradas.length)) {
        const errMapa = await guardarMapa(nuevaRuta.id, puntos, paradas)
        if (errMapa) {
          // La ruta ya existe: se cierra este modal y se abre el de mapa para corregir
          setModal(false); await cargar()
          setModalMapa({ ...form, id: nuevaRuta.id }); setError(errMapa)
          return
        }
      }
      setModal(false)
      await cargar()
      mostrarToast('Ruta creada correctamente')
    } catch(err) {
      setError(err.response?.data?.error || 'Error al crear ruta')
    } finally { setLoading(false) }
  }

  const guardarEdicion = async e => {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      await api.patch(`/rutas/${modalEditar.id}`, {
        nombre:    modalEditar.nombre,
        clave:     modalEditar.clave,
        tipo:      modalEditar.tipo,
        color_hex: modalEditar.color_hex,
        precio:    modalEditar.precio,
        accesible: modalEditar.accesible,
      })
      setModalEditar(null)
      await cargar()
      mostrarToast('Ruta actualizada correctamente')
    } catch(err) {
      setError(err.response?.data?.error || 'Error al actualizar ruta')
    } finally { setLoading(false) }
  }

  const abrirMapa = async ruta => {
    setError(''); setCargandoMapa(true); setModalMapa(ruta); setPuntos([]); setParadas([])
    try {
      const [pl, pa] = await Promise.all([
        api.get(`/rutas/${ruta.id}/polyline`),
        api.get('/paradas', { params: { ruta_id: ruta.id } }),
      ])
      setPuntos(pl.data.map(p => ({ lat: +p.latitud, lng: +p.longitud })))
      setParadas(pa.data.map(p => ({ id: p.id, nombre: p.nombre, lat: +p.latitud, lng: +p.longitud,
        es_terminal: !!p.es_terminal, accesible: !!p.accesible })))
    } catch { setError('No se pudo cargar el recorrido') }
    finally { setCargandoMapa(false) }
  }

  const guardarMapaExistente = async () => {
    setError('')
    if (paradas.some(p => !p.nombre.trim())) return setError('Todas las paradas necesitan nombre')
    setLoading(true)
    const errMapa = await guardarMapa(modalMapa.id, puntos, paradas)
    setLoading(false)
    if (errMapa) return setError(errMapa)
    setModalMapa(null)
    mostrarToast('Recorrido y paradas guardados')
  }

  const desactivar = async id => {
    if (!confirm('¿Desactivar esta ruta?')) return
    await api.delete(`/rutas/${id}`)
    await cargar()
    mostrarToast('Ruta desactivada')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-2 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to="/dashboard" className="text-blue-700 hover:underline text-sm">← Dashboard</Link>
            <h1 className="text-2xl font-bold text-gray-800">Rutas</h1>
            <span className="text-sm text-gray-400">({rutasFiltradas.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => exportarCSV(rutasFiltradas)}
              className="border border-gray-300 text-gray-600 px-3 py-2 rounded-xl text-sm hover:bg-gray-50 transition">
              Exportar CSV
            </button>
            <button onClick={abrirModal}
              className="bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-800 transition">
              + Nueva ruta
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-3">
          <input type="text" placeholder="Buscar por nombre, clave o empresa..."
            value={busqueda} onChange={e => setBusqueda(e.target.value)}
            className="flex-1 min-w-[200px] border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="todos">Todos los tipos</option>
            <option value="urbana">Urbana</option>
            <option value="suburbana">Suburbana</option>
            <option value="foranea">Foranea</option>
          </select>
          <select value={filtroEmpresa} onChange={e => setFiltroEmpresa(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="todos">Todas las empresas</option>
            {empresas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
          {hayFiltros && (
            <button onClick={() => { setBusqueda(''); setFiltroTipo('todos'); setFiltroEmpresa('todos') }}
              className="text-sm text-gray-500 hover:text-gray-700 px-2">
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                {[['nombre','Nombre'],['clave','Clave'],['tipo','Tipo'],['empresa','Empresa'],['precio','Precio']].map(([c,l]) => (
                  <th key={c} onClick={() => toggleOrden(c)}
                    className="px-4 py-3 text-left cursor-pointer hover:text-gray-700 select-none">
                    {l}{icono(c)}
                  </th>
                ))}
                <th className="px-4 py-3 text-left">Color</th>
                <th className="px-4 py-3 text-left">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rutasPagina.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{r.nombre}</td>
                  <td className="px-4 py-3 text-gray-500">{r.clave || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TIPO_COLOR[r.tipo] || 'bg-gray-100 text-gray-600'}`}>
                      {r.tipo}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{r.empresa || '—'}</td>
                  <td className="px-4 py-3 font-medium text-gray-700">${r.precio ?? '0.00'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block w-5 h-5 rounded-full border" style={{ background: r.color_hex }} />
                  </td>
                  <td className="px-4 py-3 flex gap-3">
                    <button onClick={() => abrirMapa(r)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium whitespace-nowrap">
                      Recorrido y paradas
                    </button>
                    <button onClick={() => { setError(''); setModalEditar({...r}) }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                      Editar
                    </button>
                    <button onClick={() => desactivar(r.id)}
                      className="text-xs text-red-500 hover:text-red-700 font-medium">
                      Desactivar
                    </button>
                  </td>
                </tr>
              ))}
              {!rutasPagina.length && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  {hayFiltros ? 'No se encontraron rutas con esos filtros.' : 'No hay rutas registradas.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPaginas > 1 && (
          <div className="flex items-center justify-between text-sm text-gray-500">
            <p>Mostrando {((pagina-1)*POR_PAGINA)+1}–{Math.min(pagina*POR_PAGINA, rutasFiltradas.length)} de {rutasFiltradas.length}</p>
            <div className="flex gap-1">
              <button disabled={pagina===1} onClick={() => setPagina(p=>p-1)}
                className="px-3 py-1 rounded-lg border hover:bg-gray-50 disabled:opacity-40">Anterior</button>
              {Array.from({length:totalPaginas},(_,i)=>i+1).map(n => (
                <button key={n} onClick={() => setPagina(n)}
                  className={`px-3 py-1 rounded-lg border transition ${pagina===n?'bg-blue-700 text-white border-blue-700':'hover:bg-gray-50'}`}>
                  {n}
                </button>
              ))}
              <button disabled={pagina===totalPaginas} onClick={() => setPagina(p=>p+1)}
                className="px-3 py-1 rounded-lg border hover:bg-gray-50 disabled:opacity-40">Siguiente</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal nueva ruta */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className={`bg-white rounded-2xl shadow-xl w-full ${paso === 2 ? 'max-w-4xl' : 'max-w-md'} p-4 sm:p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-800">Nueva ruta</h2>
              <div className="flex items-center gap-2 text-sm">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${paso===1?'bg-blue-700 text-white':'bg-gray-100 text-gray-500'}`}>1. Datos</span>
                <span className="text-gray-300">→</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${paso===2?'bg-blue-700 text-white':'bg-gray-100 text-gray-500'}`}>2. Trazar ruta</span>
              </div>
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            {paso === 1 && (
              <form onSubmit={e => { e.preventDefault(); setPaso(2) }} className="space-y-3">
                <input placeholder="Nombre *" required value={form.nombre}
                  onChange={e => setForm({...form, nombre: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input placeholder="Clave (ej. R-01)" value={form.clave}
                  onChange={e => setForm({...form, clave: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <select value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="urbana">Urbana</option>
                  <option value="suburbana">Suburbana</option>
                  <option value="foranea">Foranea</option>
                </select>
                <select required value={form.empresa_id} onChange={e => setForm({...form, empresa_id: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Empresa *</option>
                  {empresas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
                <select required value={form.zona_id} onChange={e => setForm({...form, zona_id: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Zona *</option>
                  {zonas.map(z => <option key={z.id} value={z.id}>{z.nombre}</option>)}
                </select>
                <p className="text-xs text-gray-500 -mt-1">
                  ¿No aparece la zona? <Link to="/dashboard/zonas" className="text-blue-700 underline">Crea una zona</Link> (solo administrador).
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex-1">
                    <label className="block text-sm text-gray-600 mb-1">Precio del boleto ($) *</label>
                    <input type="number" min="0" step="0.01" required placeholder="ej. 12.00"
                      value={form.precio} onChange={e => setForm({...form, precio: e.target.value})}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Color</label>
                    <input type="color" value={form.color_hex}
                      onChange={e => setForm({...form, color_hex: e.target.value})}
                      className="w-10 h-9 rounded cursor-pointer border" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={form.accesible}
                    onChange={e => setForm({...form, accesible: e.target.checked})}
                    className="w-4 h-4 accent-blue-700" />
                  Ruta accesible para personas con discapacidad
                </label>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setModal(false)}
                    className="flex-1 border border-gray-300 rounded-xl py-2 text-sm hover:bg-gray-50 transition">Cancelar</button>
                  <button type="submit"
                    className="flex-1 bg-blue-700 text-white rounded-xl py-2 text-sm font-semibold hover:bg-blue-800 transition">
                    Siguiente → Trazar ruta
                  </button>
                </div>
              </form>
            )}

            {paso === 2 && (
              <div className="space-y-3">
                <EditorRuta puntos={puntos} setPuntos={setPuntos} paradas={paradas} setParadas={setParadas} color={form.color_hex} />
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setPaso(1)}
                    className="flex-1 border border-gray-300 rounded-xl py-2 text-sm hover:bg-gray-50 transition">← Atras</button>
                  <button onClick={crear} disabled={loading}
                    className="flex-1 bg-blue-700 text-white rounded-xl py-2 text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition">
                    {loading ? 'Creando...' : puntos.length > 1 ? 'Crear ruta' : 'Crear ruta sin recorrido'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal recorrido y paradas de una ruta existente */}
      {modalMapa && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-800">Recorrido y paradas</h2>
                <p className="text-sm text-gray-500 truncate">{modalMapa.nombre}</p>
              </div>
              <button onClick={() => setModalMapa(null)} aria-label="Cerrar" className="text-gray-400 hover:text-gray-600 text-3xl leading-none">×</button>
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            {cargandoMapa ? (
              <p className="text-gray-400 animate-pulse py-10 text-center">Cargando mapa...</p>
            ) : (
              <EditorRuta puntos={puntos} setPuntos={setPuntos} paradas={paradas} setParadas={setParadas} color={modalMapa.color_hex || '#2563EB'} />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalMapa(null)}
                className="flex-1 border border-gray-300 rounded-xl py-2.5 text-sm hover:bg-gray-50">Cancelar</button>
              <button onClick={guardarMapaExistente} disabled={loading || cargandoMapa}
                className="flex-[2] bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-800 disabled:opacity-50">
                {loading ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal editar ruta */}
      {modalEditar && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-800">Editar ruta</h2>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <form onSubmit={guardarEdicion} className="space-y-3">
              <input placeholder="Nombre *" required value={modalEditar.nombre}
                onChange={e => setModalEditar({...modalEditar, nombre: e.target.value})}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input placeholder="Clave" value={modalEditar.clave || ''}
                onChange={e => setModalEditar({...modalEditar, clave: e.target.value})}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={modalEditar.tipo} onChange={e => setModalEditar({...modalEditar, tipo: e.target.value})}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="urbana">Urbana</option>
                <option value="suburbana">Suburbana</option>
                <option value="foranea">Foranea</option>
              </select>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <div className="flex-1">
                  <label className="block text-sm text-gray-600 mb-1">Precio del boleto ($)</label>
                  <input type="number" min="0" step="0.01" value={modalEditar.precio || ''}
                    onChange={e => setModalEditar({...modalEditar, precio: e.target.value})}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Color</label>
                  <input type="color" value={modalEditar.color_hex || '#2563EB'}
                    onChange={e => setModalEditar({...modalEditar, color_hex: e.target.value})}
                    className="w-10 h-9 rounded cursor-pointer border" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" checked={modalEditar.accesible || false}
                  onChange={e => setModalEditar({...modalEditar, accesible: e.target.checked})}
                  className="w-4 h-4 accent-blue-700" />
                Ruta accesible para personas con discapacidad
              </label>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => { setModalEditar(null); setError('') }}
                  className="flex-1 border border-gray-300 rounded-xl py-2 text-sm hover:bg-gray-50 transition">Cancelar</button>
                <button type="submit" disabled={loading}
                  className="flex-1 bg-blue-700 text-white rounded-xl py-2 text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition">
                  {loading ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
