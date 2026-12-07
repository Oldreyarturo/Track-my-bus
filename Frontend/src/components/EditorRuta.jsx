// src/components/EditorRuta.jsx
// Editor de mapa para una ruta: traza el recorrido (polyline) y marca las paradas.
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const COLIMA = [19.2433, -103.7241]
const SNAP_PX = 25 // si la parada cae a menos de 25 px del recorrido, se pega a la linea

/** Leaflet calcula su tamano al crearse. Si el contenedor cambia de tamano
 *  (modal que se agranda, rotar el celular) hay que avisarle; si no, la linea se recorta. */
function AjustarTamano() {
  const map = useMap()
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 100)
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(map.getContainer())
    return () => { clearTimeout(t); ro.disconnect() }
  }, [map])
  return null
}

/** Al abrir una ruta existente, centra el mapa en ella. */
function Encuadrar({ puntos, paradas }) {
  const map = useMap()
  const hecho = useRef(false)
  useEffect(() => {
    if (hecho.current) return
    const todos = [...puntos, ...paradas].map(p => [p.lat, p.lng])
    if (todos.length) { map.fitBounds(todos, { padding: [30, 30], maxZoom: 16 }); hecho.current = true }
  }, [map, puntos, paradas])
  return null
}

function Clics({ onClic }) {
  const map = useMapEvents({ click(e) { onClic(e.latlng, map) } })
  return null
}

/** Punto mas cercano del recorrido (en pixeles) para "pegar" la parada a la linea. */
function pegarALinea(latlng, puntos, map) {
  if (puntos.length < 2) return latlng
  const p = map.latLngToLayerPoint(latlng)
  let mejor = null, dist = Infinity
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = map.latLngToLayerPoint([puntos[i].lat, puntos[i].lng])
    const b = map.latLngToLayerPoint([puntos[i + 1].lat, puntos[i + 1].lng])
    const c = L.LineUtil.closestPointOnSegment(p, a, b)
    const d = c.distanceTo(p)
    if (d < dist) { dist = d; mejor = c }
  }
  return dist <= SNAP_PX ? map.layerPointToLatLng(mejor) : latlng
}

const iconoParada = (n, terminal) => L.divIcon({
  className: '',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:${terminal ? '#111827' : '#fff'};
           color:${terminal ? '#fff' : '#111827'};border:3px solid #111827;display:flex;align-items:center;
           justify-content:center;font:700 12px system-ui;box-shadow:0 1px 4px rgba(0,0,0,.4)">${n}</div>`,
  iconSize: [26, 26], iconAnchor: [13, 13],
})

/**
 * @param {{lat:number,lng:number}[]} puntos       recorrido
 * @param {(fn)=>void}                setPuntos
 * @param {{id?:number,nombre:string,lat:number,lng:number,es_terminal:boolean,accesible:boolean}[]} paradas
 * @param {(fn)=>void}                setParadas
 * @param {string}                    color
 */
export default function EditorRuta({ puntos, setPuntos, paradas, setParadas, color = '#2563EB' }) {
  const [modo, setModo] = useState('recorrido')
  const [confirmando, setConfirmando] = useState(null) // 'recorrido' | 'paradas' | 'todo' | null

  const ejecutarBorrado = () => {
    if (confirmando === 'recorrido') setPuntos([])
    else if (confirmando === 'paradas') setParadas([])
    else if (confirmando === 'todo') { setPuntos([]); setParadas([]) }
    setConfirmando(null)
  }

  const onClic = (latlng, map) => {
    if (modo === 'recorrido') {
      setPuntos(prev => [...prev, { lat: latlng.lat, lng: latlng.lng }])
    } else {
      const pos = pegarALinea(latlng, puntos, map)
      setParadas(prev => [...prev, {
        nombre: `Parada ${prev.length + 1}`, lat: pos.lat, lng: pos.lng,
        es_terminal: prev.length === 0, accesible: false,
      }])
    }
  }

  const moverParada = (i, latlng) =>
    setParadas(prev => prev.map((p, j) => j === i ? { ...p, lat: latlng.lat, lng: latlng.lng } : p))
  const cambiarParada = (i, campo, valor) =>
    setParadas(prev => prev.map((p, j) => j === i ? { ...p, [campo]: valor } : p))
  const quitarParada = i => setParadas(prev => prev.filter((_, j) => j !== i))
  const subirParada = i => i > 0 && setParadas(prev => {
    const n = [...prev]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n
  })

  const linea = useMemo(() => puntos.map(p => [p.lat, p.lng]), [puntos])
  const input = 'border rounded-lg px-2 py-1.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="space-y-3">
      {/* Selector de modo */}
      <div className="grid grid-cols-2 gap-2">
        {[
          ['recorrido', '〰️ Trazar recorrido', `${puntos.length} puntos`],
          ['paradas',   '🚏 Marcar paradas',   `${paradas.length} paradas`],
        ].map(([m, t, sub]) => (
          <button key={m} type="button" onClick={() => setModo(m)}
            className={`rounded-xl border px-3 py-2 text-left transition
              ${modo === m ? 'bg-blue-700 border-blue-700 text-white' : 'bg-white border-gray-300 text-gray-700 hover:border-blue-400'}`}>
            <span className="block text-sm font-semibold">{t}</span>
            <span className={`block text-xs ${modo === m ? 'text-blue-100' : 'text-gray-400'}`}>{sub}</span>
          </button>
        ))}
      </div>

      <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
        {modo === 'recorrido'
          ? 'Toca el mapa siguiendo las calles por donde pasa el camion. Verde = inicio, rojo = final.'
          : 'Toca el mapa donde se detiene el camion. Si tocas cerca de la linea, la parada se pega al recorrido. Puedes arrastrar las paradas para ajustarlas.'}
      </p>

      <div className="h-[55vh] sm:h-96 rounded-xl overflow-hidden border border-gray-200 relative">
        <MapContainer center={COLIMA} zoom={13} className="w-full h-full z-0">
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors" />
          <AjustarTamano />
          <Encuadrar puntos={puntos} paradas={paradas} />
          <Clics onClic={onClic} />

          {linea.length > 1 && (
            <Polyline positions={linea} pathOptions={{ color, weight: 5, opacity: 0.85 }} />
          )}
          {puntos.map((p, i) => (
            <CircleMarker key={`pt-${modo}-${i}-${p.lat}`} center={[p.lat, p.lng]} radius={modo === 'recorrido' ? 6 : 3}
              bubblingMouseEvents={false} interactive={modo === 'recorrido'}
              pathOptions={{
                color: '#fff', weight: 2, fillOpacity: 1,
                fillColor: i === 0 ? '#16a34a' : i === puntos.length - 1 ? '#dc2626' : color,
              }}>
              {modo === 'recorrido' && <Tooltip>Punto {i + 1}</Tooltip>}
            </CircleMarker>
          ))}
          {paradas.map((p, i) => (
            <Marker key={`pa-${i}`} position={[p.lat, p.lng]} draggable
              icon={iconoParada(i + 1, p.es_terminal)}
              eventHandlers={{ dragend: e => moverParada(i, e.target.getLatLng()) }}>
              <Tooltip>{p.nombre}</Tooltip>
            </Marker>
          ))}
        </MapContainer>

        {/* Acciones flotantes */}
        <div className="absolute bottom-2 left-2 right-2 flex flex-wrap justify-between gap-2 z-[500] pointer-events-none">
          {modo === 'recorrido' && puntos.length > 0 && (
            <>
              <button type="button" onClick={() => setPuntos(prev => prev.slice(0, -1))}
                className="pointer-events-auto bg-white shadow rounded-full px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                ↶ Deshacer punto
              </button>
              <button type="button" onClick={() => setConfirmando('recorrido')}
                className="pointer-events-auto bg-white shadow rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                Borrar recorrido
              </button>
            </>
          )}
        </div>
      </div>

      {/* Barra de limpieza rapida y confirmacion segura */}
      {(puntos.length > 0 || paradas.length > 0) && (
        confirmando ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-red-800">
              {confirmando === 'recorrido' && `¿Seguro que deseas borrar los ${puntos.length} puntos del recorrido?`}
              {confirmando === 'paradas' && `¿Seguro que deseas borrar todas las paradas (${paradas.length})?`}
              {confirmando === 'todo' && `¿Seguro que deseas borrar todo el recorrido (${puntos.length} pts) y todas las paradas (${paradas.length})?`}
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmando(null)}
                className="px-3 py-1 rounded-lg bg-white border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50">
                Cancelar
              </button>
              <button type="button" onClick={ejecutarBorrado}
                className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700">
                Sí, borrar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
            {puntos.length > 0 && (
              <button type="button" onClick={() => setConfirmando('recorrido')}
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50">
                Borrar recorrido ({puntos.length})
              </button>
            )}
            {paradas.length > 0 && (
              <button type="button" onClick={() => setConfirmando('paradas')}
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50">
                Borrar paradas ({paradas.length})
              </button>
            )}
            {puntos.length > 0 && paradas.length > 0 && (
              <button type="button" onClick={() => setConfirmando('todo')}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700">
                Limpiar ruta completa
              </button>
            )}
          </div>
        )
      )}

      {/* Lista de paradas */}
      {paradas.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-700">Paradas (en orden de recorrido)</p>
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {paradas.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 bg-gray-50 rounded-lg p-2">
                <span className="w-6 h-6 rounded-full bg-gray-900 text-white text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <input value={p.nombre} maxLength={150} onChange={e => cambiarParada(i, 'nombre', e.target.value)}
                  className={`${input} flex-1 min-w-[150px]`} aria-label={`Nombre de la parada ${i + 1}`} />
                <label className="flex items-center gap-1 text-xs text-gray-600">
                  <input type="checkbox" checked={!!p.es_terminal} onChange={e => cambiarParada(i, 'es_terminal', e.target.checked)} />
                  Terminal
                </label>
                <label className="flex items-center gap-1 text-xs text-gray-600">
                  <input type="checkbox" checked={!!p.accesible} onChange={e => cambiarParada(i, 'accesible', e.target.checked)} />
                  Accesible
                </label>
                <button type="button" onClick={() => subirParada(i)} disabled={i === 0} title="Subir en el orden"
                  className="text-gray-500 disabled:opacity-30 px-1">↑</button>
                <button type="button" onClick={() => quitarParada(i)} title="Quitar parada"
                  className="text-red-500 text-sm px-1">✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
