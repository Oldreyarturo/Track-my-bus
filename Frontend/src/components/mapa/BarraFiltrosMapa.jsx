// Barra de busqueda, filtros y seleccion rapida de rutas/paradas (responsiva para movil y escritorio).
import { useState } from 'react';

export default function BarraFiltrosMapa({
  busqueda,
  onBusquedaChange,
  nombresParadas,
  miParadaNombre,
  onMiParadaChange,
  tipoFiltro,
  onTipoFiltroChange,
  soloAccesible,
  onToggleAccesible,
  ordenCercanas,
  onUbicarme,
  rutas,
  rutasFiltradas,
  rutaSel,
  onSeleccionarRuta,
  unidades,
  limpiarFiltros,
  hayFiltrosActivos,
}) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  const conteoFiltros =
    (miParadaNombre ? 1 : 0) +
    (tipoFiltro !== 'todas' ? 1 : 0) +
    (soloAccesible ? 1 : 0);

  return (
    <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2 shadow-sm z-10 space-y-2">
      {/* Fila 1: busqueda + boton de filtros (movil) + Cercanas + filtros inline en escritorio */}
      <div className="flex gap-2 items-center flex-wrap md:flex-nowrap">
        <input
          data-tour="buscar"
          type="text"
          placeholder="Buscar ruta o clave..."
          aria-label="Buscar ruta"
          value={busqueda}
          onChange={(e) => onBusquedaChange(e.target.value)}
          className="border border-slate-300 rounded-xl px-3 py-2 md:py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 min-w-[140px] md:flex-none md:w-44"
        />

        {/* Boton desplegable de filtros solo en movil */}
        <button
          data-tour="filtros"
          type="button"
          onClick={() => setFiltrosAbiertos((v) => !v)}
          aria-expanded={filtrosAbiertos}
          className={`md:hidden px-3 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
            filtrosAbiertos || conteoFiltros > 0
              ? 'bg-blue-50 text-blue-700 border-blue-300'
              : 'bg-white text-slate-700 border-slate-300'
          }`}
        >
          Filtros{conteoFiltros > 0 ? ` (${conteoFiltros})` : ''}
        </button>

        <button
          data-tour="cercanas"
          type="button"
          onClick={onUbicarme}
          aria-pressed={ordenCercanas}
          className={`px-3 py-2 md:py-1.5 rounded-xl text-xs font-semibold border transition shrink-0 ${
            ordenCercanas
              ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
              : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400 hover:text-blue-700'
          }`}
        >
          Cercanas
        </button>

        {/* Controles secundarios: desplegables en movil, siempre visibles en escritorio */}
        <div
          className={`${
            filtrosAbiertos ? 'flex' : 'hidden'
          } md:flex w-full md:w-auto gap-2 items-center flex-wrap md:flex-nowrap pt-1 md:pt-0 border-t md:border-t-0 border-slate-100`}
        >
          {nombresParadas.length > 0 && (
            <select
              data-tour="miparada"
              value={miParadaNombre}
              onChange={(e) => {
                onMiParadaChange(e.target.value);
                setFiltrosAbiertos(false);
              }}
              aria-label="Seleccionar mi parada de inicio"
              className="border border-slate-300 rounded-xl px-2.5 py-2 md:py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 md:flex-none md:max-w-[175px]"
            >
              <option value="">Mi parada...</option>
              {nombresParadas.map((nombre) => (
                <option key={nombre} value={nombre}>{nombre}</option>
              ))}
            </select>
          )}

          <select
            value={tipoFiltro}
            onChange={(e) => onTipoFiltroChange(e.target.value)}
            aria-label="Filtrar por tipo de ruta"
            className="border border-slate-300 rounded-xl px-2.5 py-2 md:py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="todas">Todos los tipos</option>
            <option value="urbana">Urbana</option>
            <option value="suburbana">Suburbana</option>
            <option value="foranea">Foránea</option>
          </select>

          <button
            type="button"
            onClick={onToggleAccesible}
            aria-pressed={soloAccesible}
            className={`px-3 py-2 md:py-1.5 rounded-xl text-xs font-semibold border transition shrink-0 ${
              soloAccesible
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-300 hover:border-emerald-400 hover:text-emerald-700'
            }`}
          >
            Accesible
          </button>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={() => {
                limpiarFiltros();
                setFiltrosAbiertos(false);
              }}
              className="text-xs text-slate-500 hover:text-blue-700 underline px-1 shrink-0"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Fila 2: tira horizontal deslizable de rutas */}
      <div data-tour="rutas" className="flex gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1">
        {rutasFiltradas.map((r) => {
          const seleccionada = rutaSel?.id === r.id;
          const tieneBus = unidades.some((u) => u.ruta_id === r.id);
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSeleccionarRuta(r)}
              className={`flex-shrink-0 px-3.5 py-1.5 md:py-1 rounded-full text-xs sm:text-sm font-medium border transition ${
                seleccionada
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-white'
              }`}
              style={{
                backgroundColor: seleccionada ? r.color_hex : undefined,
                borderColor: seleccionada ? r.color_hex : undefined,
              }}
            >
              {r.nombre}
              {tieneBus && (
                <span
                  title="Unidad activa en ruta"
                  className="ml-1.5 inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
                />
              )}
            </button>
          );
        })}
        {!rutasFiltradas.length && rutas.length > 0 && (
          <span className="text-xs text-slate-400 py-1">
            Sin rutas con los filtros seleccionados
          </span>
        )}
        {!rutas.length && (
          <span className="text-xs text-slate-400 py-1">Cargando rutas...</span>
        )}
      </div>
    </div>
  );
}
