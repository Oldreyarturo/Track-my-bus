import { useEffect, useState, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Navbar from '../../components/Navbar';
import api from '../../api/axios';
import {
  distanciaKm,
  buildEtaConVentana,
  calcularETAPolyline,
  formatHoraActualizacion,
} from '../../util/geo';
import BarraFiltrosMapa from '../../components/mapa/BarraFiltrosMapa';
import PanelRuta from '../../components/mapa/PanelRuta';
import TarjetaMiParada from '../../components/mapa/TarjetaMiParada';
import ModalDetalleUnidad from '../../components/mapa/ModalDetalleUnidad';
import GuiaRapidaMapa from '../../components/mapa/GuiaRapidaMapa';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const busIconCache = new Map();
const crearBusIcon = (color = '#1D4ED8', etiqueta = '') => {
  const safeColor = /^#[0-9A-Fa-f]{3,8}$/.test(color || '') ? color : '#1D4ED8';
  const cacheKey = `${safeColor}|${etiqueta}`;
  if (busIconCache.has(cacheKey)) return busIconCache.get(cacheKey);
  const badge = etiqueta ? `<span style="position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#0F172A;color:#fff;font:700 9px system-ui,sans-serif;padding:1px 5px;border-radius:999px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.35)">${String(etiqueta).slice(0, 8)}</span>` : '';
  const icono = L.divIcon({
    className: '',
    iconSize: [40, 44],
    iconAnchor: [20, 22],
    popupAnchor: [0, -22],
    html: `
      <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 4px rgba(15,23,42,.38));">
        <svg viewBox="0 0 48 48" width="38" height="38" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="4" width="32" height="36" rx="8" fill="${safeColor}" stroke="#FFFFFF" stroke-width="2.5"/>
          <rect x="13" y="9" width="22" height="12" rx="3" fill="#E0F2FE"/>
          <rect x="18" y="6" width="12" height="2.2" rx="1.1" fill="#FFFFFF" opacity="0.85"/>
          <circle cx="15.5" cy="28.5" r="2.6" fill="#FEF08A"/>
          <circle cx="32.5" cy="28.5" r="2.6" fill="#FEF08A"/>
          <rect x="20" y="27.2" width="8" height="2.6" rx="1.3" fill="#FFFFFF" opacity="0.85"/>
          <rect x="12" y="39" width="6" height="4.5" rx="2" fill="#0F172A"/>
          <rect x="30" y="39" width="6" height="4.5" rx="2" fill="#0F172A"/>
          <rect x="5" y="13" width="3" height="7" rx="1.5" fill="${safeColor}"/>
          <rect x="40" y="13" width="3" height="7" rx="1.5" fill="${safeColor}"/>
        </svg>
        ${badge}
      </div>
    `,
  });
  busIconCache.set(cacheKey, icono);
  return icono;
};

function reproducirTonoAviso() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {}
}

/** Marcador de autobus con interpolacion fluida a 60 FPS entre pings GPS. */
function SmoothBusMarker({ position, icon, children }) {
  const markerRef = useRef(null);
  const prevPosRef = useRef(position);
  const rafRef = useRef(null);

  useEffect(() => {
    const marker = markerRef.current;
    const from = prevPosRef.current;
    const to = position;
    if (!marker || !from || !to) {
      prevPosRef.current = to;
      return;
    }
    const dLat = to[0] - from[0];
    const dLng = to[1] - from[1];
    // Si no se movio o es un salto enorme (> ~2 km), mover directo sin animar
    if ((Math.abs(dLat) < 1e-7 && Math.abs(dLng) < 1e-7) || Math.abs(dLat) > 0.02 || Math.abs(dLng) > 0.02) {
      marker.setLatLng(to);
      prevPosRef.current = to;
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const duracionMs = 1800;
    const inicio = performance.now();

    const animar = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracionMs);
      const cur = [from[0] + dLat * t, from[1] + dLng * t];
      marker.setLatLng(cur);
      prevPosRef.current = cur;
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animar);
      } else {
        prevPosRef.current = to;
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(animar);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [position[0], position[1]]);

  return (
    <Marker ref={markerRef} position={prevPosRef.current || position} icon={icon}>
      {children}
    </Marker>
  );
}

const paradaIcon = (esTerminal) => new L.Icon({
  iconUrl: esTerminal
    ? 'https://cdn-icons-png.flaticon.com/512/684/684908.png'
    : 'https://cdn-icons-png.flaticon.com/512/684/684809.png',
  iconSize:   [24, 24],
  iconAnchor: [12, 24],
});

const COLIMA = [19.2433, -103.7241];
const REFRESH_MS = 2000;
const DIAS = {
  0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
  4: 'Jueves', 5: 'Viernes', 6: 'Sábado',
};

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    if (target.bounds?.length) {
      map.invalidateSize();
      map.fitBounds(target.bounds, { padding: [40, 40], maxZoom: 16, animate: true });
    } else if (target.coords) {
      map.invalidateSize();
      map.flyTo(target.coords, target.zoom || 16, { duration: 0.8 });
    }
  }, [target, map]);
  return null;
}

export default function MapaPublico() {
  const [unidades,       setUnidades]       = useState([]);
  const [rutas,          setRutas]          = useState([]);
  const [todasParadas,   setTodasParadas]   = useState([]);
  const [rutaSel,        setRutaSel]        = useState(null);
  const [polyline,       setPolyline]       = useState([]);
  const [paradas,        setParadas]        = useState([]);
  const [horarios,       setHorarios]       = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [panelOpen,      setPanelOpen]      = useState(false);

  // Filtros y orientacion visual (estado local de UI, cliente-servidor sin estado)
  const [busqueda,       setBusqueda]       = useState('');
  const [tipoFiltro,     setTipoFiltro]     = useState('todas');
  const [soloAccesible,  setSoloAccesible]  = useState(false);
  const [miParadaNombre, setMiParadaNombre] = useState('');
  const [miUbicacion,    setMiUbicacion]    = useState(null);
  const [ordenCercanas,  setOrdenCercanas]  = useState(false);
  const [avisoGeo,       setAvisoGeo]       = useState('');
  const [alertaLlegada,  setAlertaLlegada]  = useState(false);
  const [avisoLlegada,   setAvisoLlegada]   = useState('');
  const notificadosRef = useRef(new Set());
  const [sinConexion,    setSinConexion]    = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );
  const [flyTarget,      setFlyTarget]      = useState(null);
  const [paradaSel,      setParadaSel]      = useState(null);
  const [unidadDetalle,  setUnidadDetalle]  = useState(null);
  const [guiaVisible,    setGuiaVisible]    = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return false;
    return localStorage.getItem('tmb_guia_oculta') !== '1';
  });

  const intervalRef = useRef(null);

  const cargarUnidades = async () => {
    try {
      const { data } = await api.get('/gps/live');
      setUnidades(Array.isArray(data) ? data : []);
    } catch {}
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [rRes, pRes] = await Promise.all([
          api.get('/rutas'),
          api.get('/paradas').catch(() => ({ data: [] })),
        ]);
        const data = rRes.data;
        setRutas(Array.isArray(data) ? data : (data?.data || []));
        setTodasParadas(Array.isArray(pRes.data) ? pRes.data : []);
      } catch {}
      await cargarUnidades();
      setLoading(false);
    };
    init();
    intervalRef.current = setInterval(cargarUnidades, REFRESH_MS);
    const onOnline  = () => { setSinConexion(false); cargarUnidades(); };
    const onOffline = () => setSinConexion(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      clearInterval(intervalRef.current);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const cerrarPanelRuta = () => {
    setPanelOpen(false);
    setRutaSel(null);
    setPolyline([]);
    setParadas([]);
    setHorarios([]);
    setParadaSel(null);
  };

  const seleccionarRuta = async (ruta) => {
    if (rutaSel?.id === ruta.id) {
      cerrarPanelRuta();
      return;
    }
    setRutaSel(ruta);
    setPanelOpen(true);
    setParadaSel(null);
    try {
      const [poly, pars, hors] = await Promise.all([
        api.get(`/rutas/${ruta.id}/polyline`),
        api.get(`/paradas?ruta_id=${ruta.id}`),
        api.get(`/horarios?ruta_id=${ruta.id}`),
      ]);
      const pts = poly.data.map((p) => [Number(p.latitud), Number(p.longitud)]);
      setPolyline(pts);
      setParadas(pars.data);
      setHorarios(hors.data);
      const puntosEncuadre = [
        ...pts,
        ...pars.data.map((p) => [Number(p.latitud), Number(p.longitud)]),
      ];
      if (puntosEncuadre.length >= 2) {
        setFlyTarget({ bounds: puntosEncuadre, ts: Date.now() });
      } else if (puntosEncuadre.length === 1) {
        setFlyTarget({ coords: puntosEncuadre[0], zoom: 15, ts: Date.now() });
      }
    } catch {}
  };

  const ubicarme = () => {
    if (!navigator.geolocation) {
      setAvisoGeo('Tu navegador no admite geolocalización.');
      return;
    }
    setAvisoGeo('');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const coords = [p.coords.latitude, p.coords.longitude];
        setMiUbicacion(coords);
        setOrdenCercanas(true);

        // Recomendar y marcar automáticamente la parada y ruta más cercanas
        const idsRutasValidas = new Set(rutasFiltradas.map((r) => r.id));
        const candidatas = todasParadas.filter((par) =>
          idsRutasValidas.size ? idsRutasValidas.has(par.ruta_id) : true
        );
        if (candidatas.length) {
          let mejor = candidatas[0];
          let minKm = distanciaKm(coords[0], coords[1], mejor.latitud, mejor.longitud);
          for (let i = 1; i < candidatas.length; i++) {
            const d = distanciaKm(coords[0], coords[1], candidatas[i].latitud, candidatas[i].longitud);
            if (d < minKm) { minKm = d; mejor = candidatas[i]; }
          }
          const metros = Math.round(minKm * 1000);
          const minCam = Math.max(1, Math.round(metros / 80));
          const fueraDeZona = minKm > 25;
          if (fueraDeZona) {
            setMiUbicacion(null);
            setOrdenCercanas(false);
            setFlyTarget({ coords: COLIMA, zoom: 13, ts: Date.now() });
            setAvisoGeo('Ubicación aproximada fuera de la zona de cobertura. Elige tu parada en «Mi parada» o usa el GPS en tu teléfono.');
            return;
          }
          setFlyTarget({ coords, zoom: 15, ts: Date.now() });
          setMiParadaNombre(mejor.nombre);
          const rutaCercana = rutas.find((r) => r.id === mejor.ruta_id);
          if (rutaCercana && rutaSel?.id !== rutaCercana.id) {
            seleccionarRuta(rutaCercana);
          }
          setAvisoGeo(
            `Parada más cercana: ${mejor.nombre} (${metros < 1000 ? `${metros} m` : `${(metros / 1000).toFixed(1)} km`}, ~${minCam} min caminando)` +
            (rutaCercana ? ` · Ruta recomendada: ${rutaCercana.nombre}` : '')
          );
        } else {
          setFlyTarget({ coords, zoom: 15, ts: Date.now() });
        }
      },
      () => setAvisoGeo('Activa el permiso de ubicación para recomendar paradas y rutas cercanas.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const limpiarFiltros = () => {
    setBusqueda('');
    setTipoFiltro('todas');
    setSoloAccesible(false);
    setMiParadaNombre('');
    setOrdenCercanas(false);
    setAvisoGeo('');
  };

  const hayFiltrosActivos = Boolean(
    busqueda.trim() || tipoFiltro !== 'todas' || soloAccesible || miParadaNombre || ordenCercanas
  );

  const rutasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return rutas.filter((r) => {
      if (tipoFiltro !== 'todas' && r.tipo !== tipoFiltro) return false;
      if (soloAccesible && !r.accesible) return false;
      if (!q) return true;
      return r.nombre.toLowerCase().includes(q) || (r.clave || '').toLowerCase().includes(q);
    });
  }, [rutas, busqueda, tipoFiltro, soloAccesible]);

  const busesEnRuta = useMemo(
    () => (rutaSel ? unidades.filter((u) => u.ruta_id === rutaSel.id) : []),
    [unidades, rutaSel]
  );

  const horariosPorDia = useMemo(
    () => Object.entries(DIAS)
      .map(([val, nombre]) => ({
        dia: Number(val),
        nombre,
        horarios: horarios.filter((h) => h.dia_semana === Number(val)),
      }))
      .filter((d) => d.horarios.length > 0),
    [horarios]
  );

  const etaPorParada = useMemo(() => {
    const map = {};
    paradas.forEach((parada) => {
      if (!busesEnRuta.length) { map[parada.id] = null; return; }
      const etas = busesEnRuta
        .map((bus) => calcularETAPolyline(bus, parada, polyline))
        .filter(Boolean)
        .sort((a, b) => a.eta - b.eta);
      map[parada.id] = etas[0] || null;
    });
    return map;
  }, [paradas, busesEnRuta, polyline]);

  const nombresParadasUnicos = useMemo(
    () => [...new Set(todasParadas.map((p) => p.nombre))].sort((a, b) => a.localeCompare(b)),
    [todasParadas]
  );

  const rutasEnMiParada = useMemo(() => {
    if (!miParadaNombre) return [];
    return todasParadas
      .filter((p) => p.nombre === miParadaNombre)
      .map((p) => {
        const rutaObj = rutas.find((r) => r.id === p.ruta_id);
        const buses = unidades.filter((u) => u.ruta_id === p.ruta_id);
        const etas = buses
          .map((bus) => {
            const velRaw = Number(bus.velocidad_kmh) || 0;
            const vel = velRaw >= 5 ? velRaw : 20;
            const dist = distanciaKm(Number(bus.latitud), Number(bus.longitud), Number(p.latitud), Number(p.longitud)) * 1.2;
            return buildEtaConVentana((dist / vel) * 60);
          })
          .sort((a, b) => a.eta - b.eta);
        return {
          parada: p,
          ruta: rutaObj,
          rutaNombre: p.ruta_nombre || rutaObj?.nombre || `Ruta ${p.ruta_id}`,
          rutaColor: p.ruta_color || rutaObj?.color_hex || '#2563EB',
          busesActivos: buses.length,
          eta: etas[0] || null,
        };
      });
  }, [miParadaNombre, todasParadas, rutas, unidades]);

  const paradasMostradas = useMemo(() => {
    const conDist = paradas.map((p) => ({
      ...p,
      distMetros: miUbicacion
        ? Math.round(distanciaKm(miUbicacion[0], miUbicacion[1], p.latitud, p.longitud) * 1000)
        : null,
    }));
    if (ordenCercanas && miUbicacion) {
      return [...conDist].sort((a, b) => (a.distMetros ?? Infinity) - (b.distMetros ?? Infinity));
    }
    return conDist;
  }, [paradas, miUbicacion, ordenCercanas]);

  // Reiniciar unidades ya notificadas cuando cambia la parada seleccionada
  useEffect(() => {
    notificadosRef.current.clear();
    setAvisoLlegada('');
    if (!miParadaNombre) setAlertaLlegada(false);
  }, [miParadaNombre]);

  // Vigilar si alguna unidad se acerca (<= 3 min / <= 250 m) o ya llego (<= 80 m) a la parada elegida
  useEffect(() => {
    if (!alertaLlegada || !miParadaNombre || !rutasEnMiParada.length) return;
    for (const item of rutasEnMiParada) {
      if (!item.busesActivos) continue;
      const buses = unidades.filter((u) => u.ruta_id === item.parada.ruta_id);
      for (const bus of buses) {
        const distKm = distanciaKm(
          Number(bus.latitud),
          Number(bus.longitud),
          Number(item.parada.latitud),
          Number(item.parada.longitud)
        );
        const etaMin = item.eta?.eta ?? Infinity;
        const llegoYa = distKm <= 0.08;
        const estaCerca = distKm <= 0.25 || etaMin <= 3;
        const fase = llegoYa ? 'llego' : estaCerca ? 'cerca' : null;
        if (!fase) continue;

        const clave = `${miParadaNombre}:${bus.unidad_id}:${fase}`;
        if (!notificadosRef.current.has(clave)) {
          notificadosRef.current.add(clave);
          const titulo = llegoYa ? 'Track My Bus — ¡Tu camión llegó!' : 'Track My Bus — Camión llegando';
          const msg = llegoYa
            ? `¡Tu unidad (${item.rutaNombre} · ${bus.numero_economico}) ya llegó a ${miParadaNombre}!`
            : `Tu unidad (${item.rutaNombre} · ${bus.numero_economico}) llega en ~${etaMin} min a ${miParadaNombre}.`;
          setAvisoLlegada(msg);
          reproducirTonoAviso();
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(llegoYa ? [250, 100, 250, 100, 250] : [200, 100, 200]); } catch {}
          }
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const notifOpts = {
              body: msg,
              icon: '/icons/icon-192.png?v=2',
              badge: '/icons/icon-192.png?v=2',
              tag: `llegada-${bus.unidad_id}-${fase}`,
            };
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.ready
                .then((reg) => reg.showNotification(titulo, notifOpts))
                .catch(() => {
                  try { new Notification(titulo, notifOpts); } catch {}
                });
            } else {
              try { new Notification(titulo, notifOpts); } catch {}
            }
          }
        }
      }
    }
  }, [alertaLlegada, miParadaNombre, rutasEnMiParada, unidades]);

  const toggleAlertaLlegada = async () => {
    if (alertaLlegada) {
      setAlertaLlegada(false);
      setAvisoLlegada('');
      return;
    }
    notificadosRef.current.clear();
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch {}
      }
      if (Notification.permission === 'denied') {
        setAvisoGeo('Las notificaciones del navegador están bloqueadas; te avisaremos con alerta visual y sonido en esta pantalla.');
      }
    }
    setAlertaLlegada(true);
  };

  const ocultarGuia = () => {
    setGuiaVisible(false);
    localStorage.setItem('tmb_guia_oculta', '1');
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-slate-50">
      <Navbar />

      <BarraFiltrosMapa
        busqueda={busqueda}
        onBusquedaChange={setBusqueda}
        nombresParadas={nombresParadasUnicos}
        miParadaNombre={miParadaNombre}
        onMiParadaChange={(nombre) => {
          setMiParadaNombre(nombre);
          const match = todasParadas.find((p) => p.nombre === nombre);
          if (match) setFlyTarget({ coords: [Number(match.latitud), Number(match.longitud)], zoom: 16, ts: Date.now() });
        }}
        tipoFiltro={tipoFiltro}
        onTipoFiltroChange={setTipoFiltro}
        soloAccesible={soloAccesible}
        onToggleAccesible={() => setSoloAccesible((v) => !v)}
        ordenCercanas={ordenCercanas}
        onUbicarme={ubicarme}
        rutas={rutas}
        rutasFiltradas={rutasFiltradas}
        rutaSel={rutaSel}
        onSeleccionarRuta={seleccionarRuta}
        unidades={unidades}
        limpiarFiltros={limpiarFiltros}
        hayFiltrosActivos={hayFiltrosActivos}
      />

      {sinConexion && (
        <div
          role="status"
          className="bg-red-600 text-white px-4 py-1.5 text-xs font-medium flex items-center justify-center text-center"
        >
          Sin conexión a internet — mostrando rutas, paradas y horarios guardados (modo offline).
        </div>
      )}

      {avisoLlegada && (
        <div
          role="alert"
          className="bg-emerald-600 text-white px-4 py-2 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3"
        >
          <span>{avisoLlegada}</span>
          <button
            type="button"
            onClick={() => setAvisoLlegada('')}
            className="underline text-xs shrink-0"
          >
            Entendido
          </button>
        </div>
      )}

      {avisoGeo && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-800 flex items-center justify-between">
          <span>{avisoGeo}</span>
          <button type="button" onClick={() => setAvisoGeo('')} className="font-semibold underline ml-3">
            Cerrar
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {panelOpen && (
          <PanelRuta
            rutaSel={rutaSel}
            busesEnRuta={busesEnRuta}
            paradasMostradas={paradasMostradas}
            paradaSel={paradaSel}
            etaPorParada={etaPorParada}
            horariosPorDia={horariosPorDia}
            onSeleccionarParada={(p) => {
              setParadaSel(p);
              setMiParadaNombre(p.nombre);
              setFlyTarget({ coords: [Number(p.latitud), Number(p.longitud)], zoom: 16, ts: Date.now() });
              if (window.innerWidth < 768) setPanelOpen(false);
            }}
            onCerrar={cerrarPanelRuta}
          />
        )}

        <div className="flex-1 relative">
          {loading && (
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] z-50 flex items-center justify-center">
              <span className="text-blue-700 font-semibold animate-pulse">Cargando mapa...</span>
            </div>
          )}

          <MapContainer center={COLIMA} zoom={13} className="w-full h-full z-0">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />
            <FlyTo target={flyTarget} />

            {polyline.length > 0 && (
              <Polyline positions={polyline} color={rutaSel?.color_hex || '#2563EB'} weight={4} />
            )}

            {miUbicacion && (
              <CircleMarker
                center={miUbicacion}
                radius={9}
                pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#2563EB', fillOpacity: 0.95 }}
              >
                <Popup>
                  <div className="text-xs font-semibold text-blue-700">Tu ubicación actual</div>
                </Popup>
              </CircleMarker>
            )}

            {paradas.map((p) => (
              <Marker key={p.id} position={[p.latitud, p.longitud]} icon={paradaIcon(p.es_terminal)}>
                <Popup>
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-slate-800">{p.nombre}</p>
                    {!!p.es_terminal && <p className="text-blue-600 text-xs font-medium">Terminal</p>}
                    {!!p.accesible && <p className="text-emerald-600 text-xs font-medium">Accesible</p>}
                    {etaPorParada[p.id] ? (
                      <p className="text-amber-700 text-xs font-semibold">
                        Bus en ~{etaPorParada[p.id].eta} min (ventana {etaPorParada[p.id].min}–{etaPorParada[p.id].max} min)
                      </p>
                    ) : busesEnRuta.length === 0 ? (
                      <p className="text-slate-400 text-xs">Sin buses activos</p>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setParadaSel(p);
                        setMiParadaNombre(p.nombre);
                      }}
                      className="mt-1 w-full bg-blue-700 text-white text-xs font-semibold py-1.5 px-2.5 rounded-lg hover:bg-blue-800 transition"
                    >
                      Elegir esta parada para aviso
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}

            {unidades.map((u) => (
              <SmoothBusMarker
                key={u.unidad_id}
                position={[Number(u.latitud), Number(u.longitud)]}
                icon={crearBusIcon(u.color_hex, u.ruta || u.numero_economico)}
              >
                <Popup>
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-slate-900">{u.ruta || 'Sin ruta'}</p>
                    <p className="text-slate-700">{u.numero_economico} — {u.placa}</p>
                    <p className="text-blue-700 font-medium">{Number(u.velocidad_kmh || 0).toFixed(1)} km/h</p>
                    <p className="text-xs text-slate-500">
                      Actualizado: {formatHoraActualizacion(u.updated_at)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setUnidadDetalle(u)}
                      className="mt-1 w-full bg-blue-700 text-white text-xs font-semibold py-1.5 px-2.5 rounded-lg hover:bg-blue-800 transition"
                    >
                      Ver detalle de unidad
                    </button>
                  </div>
                </Popup>
              </SmoothBusMarker>
            ))}
          </MapContainer>

          <TarjetaMiParada
            miParadaNombre={miParadaNombre}
            rutasEnMiParada={rutasEnMiParada}
            alertaActiva={alertaLlegada}
            onToggleAlerta={toggleAlertaLlegada}
            onSeleccionarRuta={seleccionarRuta}
            onCerrar={() => setMiParadaNombre('')}
          />

          <div data-tour="estado" className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-md px-3 sm:px-4 py-2 text-sm flex flex-col gap-0.5 max-w-[60vw] sm:max-w-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${unidades.length ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              <span className="font-bold text-blue-700">{unidades.length}</span>
              <span className="text-slate-600 text-xs sm:text-sm">
                unidad{unidades.length !== 1 ? 'es' : ''} en circulación
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              ETAs aproximados, sujetos a tráfico o clima.{' '}
              <a href="/privacidad" className="underline text-blue-600">Aviso de privacidad</a>
            </p>
          </div>

          <GuiaRapidaMapa
            visible={guiaVisible}
            onClose={ocultarGuia}
            onOpen={() => setGuiaVisible(true)}
          />
        </div>
      </div>

      <ModalDetalleUnidad unidad={unidadDetalle} onCerrar={() => setUnidadDetalle(null)} />
    </div>
  );
}
