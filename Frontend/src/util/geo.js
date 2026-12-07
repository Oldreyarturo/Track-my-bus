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
  if (!bus || !parada) return null;
  const latBus = Number(bus.latitud);
  const lngBus = Number(bus.longitud);
  const latPar = Number(parada.latitud);
  const lngPar = Number(parada.longitud);
  if (!Number.isFinite(latBus) || !Number.isFinite(lngBus) || !Number.isFinite(latPar) || !Number.isFinite(lngPar)) {
    return null;
  }

  // Si el camion esta detenido o en semaforo (< 10 km/h), usar promedio urbano 20 km/h para evitar saltos bruscos
  const velRaw = Number(bus.velocidad_kmh) || 0;
  const vel = velRaw >= 10 ? velRaw : 20;

  if (!polylinePuntos?.length || polylinePuntos.length < 2) {
    const dist = distanciaKm(latBus, lngBus, latPar, lngPar) * 1.2;
    return buildEtaConVentana((dist / vel) * 60);
  }

  let indiceBus = 0;
  let distMinBus = Infinity;
  polylinePuntos.forEach(([lat, lng], i) => {
    const d = distanciaKm(latBus, lngBus, Number(lat), Number(lng));
    if (d < distMinBus) { distMinBus = d; indiceBus = i; }
  });

  let indiceParada = 0;
  let distMinParada = Infinity;
  polylinePuntos.forEach(([lat, lng], i) => {
    const d = distanciaKm(latPar, lngPar, Number(lat), Number(lng));
    if (d < distMinParada) { distMinParada = d; indiceParada = i; }
  });

  // Si la parada esta en el mismo tramo o detras (ruta circular / rebote GPS), usar distancia directa con factor vial
  if (indiceParada <= indiceBus) {
    const distDirecta = distanciaKm(latBus, lngBus, latPar, lngPar) * 1.25;
    return buildEtaConVentana((distDirecta / vel) * 60);
  }

  let distTotal = distanciaKm(
    latBus, lngBus,
    Number(polylinePuntos[indiceBus][0]), Number(polylinePuntos[indiceBus][1])
  );
  for (let i = indiceBus; i < indiceParada; i++) {
    distTotal += distanciaKm(
      Number(polylinePuntos[i][0]), Number(polylinePuntos[i][1]),
      Number(polylinePuntos[i + 1][0]), Number(polylinePuntos[i + 1][1])
    );
  }
  distTotal += distanciaKm(
    Number(polylinePuntos[indiceParada][0]), Number(polylinePuntos[indiceParada][1]),
    latPar, lngPar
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
