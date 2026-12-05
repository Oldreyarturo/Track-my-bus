// Panel lateral de detalle de ruta: tarifa, paradas con ETA y horarios (SRP).
import { formatDistanciaCaminando, getEtaBadgeClass, getTipoRutaClass } from '../../util/geo';

export default function PanelRuta({
  rutaSel,
  busesEnRuta,
  paradasMostradas,
  paradaSel,
  etaPorParada,
  horariosPorDia,
  onSeleccionarParada,
  onCerrar,
}) {
  if (!rutaSel) return null;

  return (
    <>
      {/* Fondo semitransparente solo en movil para cerrar tocando fuera */}
      <div
        onClick={onCerrar}
        aria-hidden="true"
        className="md:hidden fixed inset-0 bg-slate-900/35 z-[890]"
      />
      <aside
        aria-label={`Detalle de ruta ${rutaSel.nombre}`}
        className="fixed inset-x-0 bottom-0 h-[62dvh] rounded-t-3xl z-[900] md:static md:inset-auto md:h-auto md:rounded-none md:w-80 bg-white md:border-r border-slate-200 shadow-2xl md:shadow-lg flex flex-col overflow-hidden"
      >
        {/* Indicador visual de hoja inferior en movil */}
        <div className="md:hidden flex justify-center pt-2 pb-1">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div
          className="flex items-start justify-between px-4 py-3 border-b border-slate-100"
          style={{ borderLeftColor: rutaSel.color_hex, borderLeftWidth: 5 }}
        >
        <div className="min-w-0 pr-2">
          <p className="font-bold text-slate-900 truncate">{rutaSel.nombre}</p>
          <div className="flex items-center flex-wrap gap-1.5 mt-1">
            {rutaSel.clave && (
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                {rutaSel.clave}
              </span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${getTipoRutaClass(rutaSel.tipo)}`}>
              {rutaSel.tipo}
            </span>
            {!!rutaSel.accesible && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                Accesible
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar panel de ruta"
          className="text-slate-400 hover:text-slate-700 text-xl font-bold leading-none px-1"
        >
          ×
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-slate-500 text-xs">Tarifa estudiantil</p>
          <p className="font-bold text-blue-700 text-lg">${rutaSel.precio} MXN</p>
        </div>
        <div className="text-right">
          <p className="text-slate-500 text-xs">Unidades activas</p>
          <p className={`font-bold text-lg ${busesEnRuta.length ? 'text-emerald-600' : 'text-slate-400'}`}>
            {busesEnRuta.length}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {paradasMostradas.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-slate-800 text-sm">
                Paradas ({paradasMostradas.length})
              </h3>
              <span className="text-[11px] text-slate-400">Toca para ubicar</span>
            </div>
            {busesEnRuta.length === 0 && (
              <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 mb-2">
                Sin unidades activas en esta ruta por el momento.
              </p>
            )}
            <div className="space-y-1">
              {paradasMostradas.map((p) => {
                const etaObj = etaPorParada[p.id];
                const distTexto = formatDistanciaCaminando(p.distMetros);
                const activa = paradaSel?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSeleccionarParada(p)}
                    className={`w-full flex items-center justify-between text-sm py-2 px-3 rounded-xl text-left transition ${
                      activa
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`shrink-0 w-2 h-2 rounded-full ${
                            p.es_terminal ? 'bg-blue-700' : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate text-slate-700 font-medium">{p.nombre}</span>
                      </div>
                      <div className="flex items-center gap-2 pl-4 mt-0.5">
                        {!!p.es_terminal && (
                          <span className="text-[10px] uppercase tracking-wide text-blue-700 font-semibold">
                            Terminal
                          </span>
                        )}
                        {!!p.accesible && (
                          <span className="text-[10px] text-emerald-600 font-medium">Accesible</span>
                        )}
                      </div>
                      {distTexto && (
                        <p className="text-[11px] text-slate-400 pl-4 mt-0.5">{distTexto}</p>
                      )}
                    </div>
                    {etaObj && (
                      <span
                        className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${getEtaBadgeClass(etaObj.eta)}`}
                        title={`Ventana de confianza: ${etaObj.min}–${etaObj.max} min`}
                      >
                        {etaObj.min}–{etaObj.max} min
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="border-t border-slate-100 pt-4">
          <h3 className="font-semibold text-slate-800 text-sm mb-2">Horarios de servicio</h3>
          {horariosPorDia.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-3 bg-slate-50 rounded-xl">
              Sin horarios registrados para esta ruta
            </p>
          ) : (
            horariosPorDia.map((d) => (
              <div key={d.dia} className="mb-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  {d.nombre}
                </p>
                <div className="space-y-1">
                  {d.horarios.map((h) => (
                    <div
                      key={h.id}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${
                        h.es_hora_pico
                          ? 'bg-rose-50 border border-rose-100'
                          : 'bg-slate-50 border border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-blue-700">{h.hora_salida}</span>
                        <span className="text-slate-400">a</span>
                        <span className="font-mono text-slate-600">{h.hora_llegada}</span>
                      </div>
                      {!!h.es_hora_pico && (
                        <span className="text-[10px] font-semibold text-rose-600 uppercase">
                          Hora pico
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
      </aside>
    </>
  );
}
