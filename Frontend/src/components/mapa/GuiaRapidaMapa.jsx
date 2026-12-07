// Guia orientativa ligera y colapsable para reducir carga cognitiva (HCI / KISS).

export default function GuiaRapidaMapa({ visible, onClose, onOpen }) {
  if (!visible) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 bg-white/95 backdrop-blur border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 shadow-md rounded-full px-3.5 py-2 text-xs font-semibold transition"
      >
        Guía de uso
      </button>
    );
  }

  return (
    <aside
      aria-label="Guía rápida del mapa"
      className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 w-80 sm:w-96 max-w-[92vw] max-h-[72dvh] overflow-y-auto bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-xl p-4 space-y-3 text-xs text-slate-600"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div>
          <p className="font-bold text-slate-800 text-sm">Guía rápida de Track My Bus</p>
          <p className="text-[11px] text-slate-400">Cómo encontrar tu camión en 4 pasos</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía"
          className="text-slate-400 hover:text-slate-700 font-semibold px-2 py-1 rounded-lg hover:bg-slate-100"
        >
          Ocultar
        </button>
      </div>

      <ol className="space-y-2 text-slate-600 leading-relaxed">
        <li className="flex gap-2">
          <span className="shrink-0 w-5 h-5 rounded-full bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center mt-0.5">1</span>
          <span>
            <strong className="text-slate-800">Elige una ruta o toca «Cercanas»:</strong> verás el trazado completo, horarios de servicio y la parada más próxima con distancia caminando.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="shrink-0 w-5 h-5 rounded-full bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center mt-0.5">2</span>
          <span>
            <strong className="text-slate-800">Activa el aviso en tu parada:</strong> toca cualquier parada (en la lista, el mapa o «Mi parada») y presiona <em>«Avisarme cuando llegue un camión»</em> para recibir notificación al estar a ≤ 3 min.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="shrink-0 w-5 h-5 rounded-full bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center mt-0.5">3</span>
          <span>
            <strong className="text-slate-800">Inspecciona una unidad:</strong> toca un autobús en el mapa para ver su velocidad, última señal GPS, accesibilidad y estado de mantenimiento.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="shrink-0 w-5 h-5 rounded-full bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center mt-0.5">4</span>
          <span>
            <strong className="text-slate-800">Instala la app y úsala sin red:</strong> usa el botón <em>«Instalar»</em> para consultar rutas, paradas y horarios offline; si eres estudiante validado, gestiona tus boletos QR en <em>«Mis boletos»</em>.
          </span>
        </li>
      </ol>

      <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
        <p className="font-semibold text-slate-700">Ventana de llegada estimada (ETA ±20 %)</p>
        <div className="flex flex-wrap gap-1.5">
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium">
            Llegando (≤ 5 min)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-medium">
            Próximo (6–15 min)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
            En camino (&gt; 15 min)
          </span>
        </div>
        <p className="text-[11px] text-slate-400">
          El rango (ej. 7–11 min) refleja la variación normal por tráfico o semáforos.
        </p>
      </div>
    </aside>
  );
}
