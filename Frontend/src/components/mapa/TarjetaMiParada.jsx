// Tarjeta flotante orientativa para la parada de inicio seleccionada (RF-04 / SRP).
import { getEtaBadgeClass } from '../../util/geo';

export default function TarjetaMiParada({
  miParadaNombre,
  rutasEnMiParada,
  alertaActiva,
  onToggleAlerta,
  onSeleccionarRuta,
  onCerrar,
}) {
  if (!miParadaNombre || !rutasEnMiParada.length) return null;

  return (
    <div className="absolute top-3 right-3 z-10 w-72 max-w-[90vw] bg-white/95 backdrop-blur rounded-2xl shadow-lg border border-blue-100 p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
            Esperando en
          </p>
          <p className="text-sm font-bold text-blue-700 truncate">{miParadaNombre}</p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar selección de parada"
          className="text-slate-400 hover:text-slate-700 text-lg font-bold leading-none px-1"
        >
          ×
        </button>
      </div>

      {onToggleAlerta && (
        <button
          type="button"
          onClick={onToggleAlerta}
          className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold transition border ${
            alertaActiva
              ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
          }`}
        >
          {alertaActiva ? 'Alerta activa (avisa al llegar ≤ 3 min)' : 'Avisarme cuando llegue un camión'}
        </button>
      )}

      <div className="space-y-1.5 max-h-52 overflow-y-auto">
        {rutasEnMiParada.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => item.ruta && onSeleccionarRuta(item.ruta)}
            className="w-full flex items-center justify-between text-left bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-xl px-3 py-2 text-xs transition"
          >
            <div className="min-w-0 pr-2">
              <p className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.rutaColor }}
                />
                {item.rutaNombre}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {item.busesActivos
                  ? `${item.busesActivos} unidad(es) en servicio`
                  : 'Sin unidades activas'}
              </p>
            </div>
            {item.eta ? (
              <span className={`shrink-0 font-semibold px-2 py-0.5 rounded-full ${getEtaBadgeClass(item.eta.eta)}`}>
                {item.eta.min}–{item.eta.max} min
              </span>
            ) : (
              <span className="shrink-0 text-slate-400">—</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
