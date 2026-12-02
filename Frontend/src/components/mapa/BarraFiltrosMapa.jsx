// Barra de busqueda, filtros y seleccion rapida de rutas/paradas (SRP / KISS).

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
  return (
    <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 shadow-sm z-10">
      <div className="flex gap-2 items-center flex-wrap">
        <input
          type="text"
          placeholder="Buscar ruta o clave..."
          aria-label="Buscar ruta"
          value={busqueda}
          onChange={(e) => onBusquedaChange(e.target.value)}
          className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-40 sm:w-44"
        />

        {nombresParadas.length > 0 && (
          <select
            value={miParadaNombre}
            onChange={(e) => onMiParadaChange(e.target.value)}
            aria-label="Seleccionar mi parada de inicio"
            className="border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[175px]"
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
          className="border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition shrink-0 ${
            soloAccesible
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-300 hover:border-emerald-400 hover:text-emerald-700'
          }`}
        >
          Accesible
        </button>

        <button
          type="button"
          onClick={onUbicarme}
          aria-pressed={ordenCercanas}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition shrink-0 ${
            ordenCercanas
              ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
              : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400 hover:text-blue-700'
          }`}
        >
          Cercanas
        </button>

        {hayFiltrosActivos && (
          <button
            type="button"
            onClick={limpiarFiltros}
            className="text-xs text-slate-500 hover:text-blue-700 underline px-1 shrink-0"
          >
            Limpiar
          </button>
        )}

        <div className="flex gap-1.5 overflow-x-auto flex-1 min-w-[180px] py-0.5">
          {rutasFiltradas.map((r) => {
            const seleccionada = rutaSel?.id === r.id;
            const tieneBus = unidades.some((u) => u.ruta_id === r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSeleccionarRuta(r)}
                className={`flex-shrink-0 px-3 py-1 rounded-full text-xs sm:text-sm font-medium border transition ${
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
            <span className="text-xs text-slate-400 py-1.5">
              Sin rutas con los filtros seleccionados
            </span>
          )}
          {!rutas.length && (
            <span className="text-xs text-slate-400 py-1.5">Cargando rutas...</span>
          )}
        </div>
      </div>
    </div>
  );
}
