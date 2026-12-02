// Modal de detalle operativo de una unidad en circulacion (RF-07 / SRP).
import { formatHoraActualizacion } from '../../util/geo';

export default function ModalDetalleUnidad({ unidad, onCerrar }) {
  if (!unidad) return null;

  const porcentajeOcupacion = unidad.capacidad
    ? unidad.ocupacion_estimada != null
      ? Math.min(100, Math.round((unidad.ocupacion_estimada / unidad.capacidad) * 100))
      : 35
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de unidad ${unidad.numero_economico}`}
      className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] z-[1100] flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-sm p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Unidad {unidad.numero_economico}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {unidad.ruta || 'Sin ruta'} · Placa {unidad.placa}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar detalle de unidad"
            className="text-slate-400 hover:text-slate-700 text-xl font-bold leading-none px-1"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-slate-400">Conductor</p>
            <p className="font-semibold text-slate-800 truncate mt-0.5">
              {unidad.conductor_nombre?.trim() || 'Asignado en turno'}
            </p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-slate-400">Vehículo</p>
            <p className="font-semibold text-slate-800 truncate mt-0.5">
              {[unidad.marca, unidad.modelo].filter(Boolean).join(' ') || 'Urbano'}
            </p>
          </div>
        </div>

        {porcentajeOcupacion !== null && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Ocupación estimada (histórica)</span>
              <span className="font-semibold text-slate-700">
                {unidad.ocupacion_estimada != null
                  ? `${Math.min(unidad.ocupacion_estimada, unidad.capacidad)} / ${unidad.capacidad}`
                  : `Cap. ${unidad.capacidad} pas.`}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{ width: `${porcentajeOcupacion}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">
            En servicio
          </span>
          {!!unidad.accesible && (
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
              Acceso silla de ruedas
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
            {Number(unidad.velocidad_kmh || 0).toFixed(1)} km/h
          </span>
        </div>

        <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 space-y-1.5">
          <p className="font-semibold text-slate-800">Estado de mantenimiento</p>
          <div className="flex justify-between">
            <span className="text-slate-400">Último mantenimiento</span>
            <span>
              {unidad.ultimo_mantenimiento
                ? new Date(unidad.ultimo_mantenimiento).toLocaleDateString('es-MX')
                : 'Sin registro'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Próximo programado</span>
            <span>
              {unidad.proximo_mantenimiento
                ? new Date(unidad.proximo_mantenimiento).toLocaleDateString('es-MX')
                : 'Sin programar'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 pt-1">
            Última actualización GPS: {formatHoraActualizacion(unidad.updated_at)}
          </p>
        </div>

        <button
          type="button"
          onClick={onCerrar}
          className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
