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
      className="absolute bottom-4 right-4 z-10 w-80 max-w-[92vw] bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-lg p-4 space-y-3 text-xs text-slate-600"
    >
      <div className="flex items-center justify-between">
        <p className="font-bold text-slate-800 text-sm">Cómo usar el mapa</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía"
          className="text-slate-400 hover:text-slate-700 font-semibold px-1.5 py-0.5 rounded"
        >
          Ocultar
        </button>
      </div>

      <ol className="space-y-1.5 list-decimal list-inside text-slate-600 leading-relaxed">
        <li>
          <span className="font-semibold text-slate-800">Elige una ruta o "Mi parada"</span> en la barra superior para ver recorridos y horarios.
        </li>
        <li>
          <span className="font-semibold text-slate-800">Usa "Cercanas"</span> para ordenar las paradas según tu ubicación y tiempo caminando.
        </li>
        <li>
          <span className="font-semibold text-slate-800">Toca un autobús</span> en el mapa para consultar su velocidad, actualización y detalle.
        </li>
      </ol>

      <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
        <p className="font-semibold text-slate-700">Ventana de llegada (ETA)</p>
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
      </div>
    </aside>
  );
}
