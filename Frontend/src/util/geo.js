// Utilidades puras y sin estado para calculos geograficos, ETA y formato visual (DRY / SRP).

export function distanciaKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildEtaConVentana(minutos) {
  const eta = Math.max(1, Math.round(minutos));
  const margen = Math.max(1, Math.round(eta * 0.2));
  return { eta, min: Math.max(1, eta - margen), max: eta + margen };
}

export function calcularETAPolyline(bus, parada, polylinePuntos) {
  if (!bus || !parada || !polylinePuntos?.length) return null;
  const vel = Math.max(Number(bus.velocidad_kmh) || 20, 5);

  if (polylinePuntos.length < 2) {
    const dist = distanciaKm(bus.latitud, bus.longitud, parada.latitud, parada.longitud);
    return buildEtaConVentana((dist / vel) * 60);
  }

  let indiceBus = 0;
  let distMinBus = Infinity;
  polylinePuntos.forEach(([lat, lng], i) => {
    const d = distanciaKm(bus.latitud, bus.longitud, lat, lng);
    if (d < distMinBus) { distMinBus = d; indiceBus = i; }
  });

  let indiceParada = 0;
  let distMinParada = Infinity;
  polylinePuntos.forEach(([lat, lng], i) => {
    const d = distanciaKm(parada.latitud, parada.longitud, lat, lng);
    if (d < distMinParada) { distMinParada = d; indiceParada = i; }
  });

  if (indiceParada <= indiceBus) return null;

  let distTotal = distanciaKm(
    bus.latitud, bus.longitud,
    polylinePuntos[indiceBus][0], polylinePuntos[indiceBus][1]
  );
  for (let i = indiceBus; i < indiceParada; i++) {
    distTotal += distanciaKm(
      polylinePuntos[i][0], polylinePuntos[i][1],
      polylinePuntos[i + 1][0], polylinePuntos[i + 1][1]
    );
  }
  distTotal += distanciaKm(
    polylinePuntos[indiceParada][0], polylinePuntos[indiceParada][1],
    parada.latitud, parada.longitud
  );

  return buildEtaConVentana((distTotal / vel) * 60);
}

export function formatHoraActualizacion(iso) {
  if (!iso) return 'Sin registro';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return 'Sin registro';
  const seg = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 1000));
  const hora = fecha.toLocaleTimeString('es-MX', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  if (seg < 60) return `${hora} (hace ${seg} s)`;
  return `${hora} (hace ${Math.round(seg / 60)} min)`;
}

export function formatDistanciaCaminando(metros) {
  if (metros == null) return null;
  const textoDist = metros < 1000 ? `${metros} m` : `${(metros / 1000).toFixed(1)} km`;
  const minCam = Math.max(1, Math.round(metros / 80));
  return `${textoDist} · aprox. ${minCam} min caminando`;
}

export function getEtaBadgeClass(eta) {
  if (eta <= 5)  return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
  if (eta <= 15) return 'bg-amber-100 text-amber-800 border border-amber-200';
  return 'bg-slate-100 text-slate-600 border border-slate-200';
}

export function getTipoRutaClass(tipo) {
  if (tipo === 'urbana')    return 'bg-blue-50 text-blue-700';
  if (tipo === 'suburbana') return 'bg-purple-50 text-purple-700';
  return 'bg-orange-50 text-orange-700';
}
