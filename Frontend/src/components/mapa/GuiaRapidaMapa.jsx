// Tour interactivo paso a paso con efecto spotlight real (HCI / KISS, sin librerias externas).
import { useEffect, useState } from 'react';

const PASOS = [
  {
    selector: '[data-tour="rutas"]',
    titulo: '1. Selecciona tu ruta',
    texto: 'Toca cualquier ruta en esta barra para ver su recorrido trazado en el mapa, sus paradas oficiales, tarifa estudiantil y horarios de servicio. El punto verde indica unidades activas ahora mismo.',
  },
  {
    selector: '[data-tour="cercanas"]',
    titulo: '2. Encuentra paradas cercanas',
    texto: 'Presiona «Cercanas» para ubicarte en el mapa, detectar automáticamente tu parada más próxima con distancia caminando y recomendarte la ruta que pasa por ahí.',
  },
  {
    selector: '[data-tour="miparada"], [data-tour="filtros"]',
    titulo: '3. Elige tu parada y activa avisos',
    texto: 'Selecciona una parada en «Mi parada» (o toca cualquier parada en la lista o el mapa) y presiona «Avisarme cuando llegue un camión» para recibir alerta y notificación cuando falten ≤ 3 min.',
  },
  {
    selector: '[data-tour="buscar"]',
    titulo: '4. Busca por nombre o clave',
    texto: 'Escribe el número o nombre de una ruta para filtrarla al instante. También puedes filtrar por tipo de ruta o unidades accesibles.',
  },
  {
    selector: '[data-tour="estado"]',
    titulo: '5. Unidades en vivo y ventana ETA ±20 %',
    texto: 'Aquí ves cuántas unidades están transmitiendo en vivo. Toca cualquier autobús en el mapa para ver su velocidad, última actualización GPS, accesibilidad y mantenimiento.',
    mostrarLeyenda: true,
  },
];

function obtenerRectVisible(selector) {
  const candidatos = document.querySelectorAll(selector);
  for (const el of candidatos) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  return null;
}

export default function GuiaRapidaMapa({ visible, onClose, onOpen }) {
  const [paso, setPaso] = useState(0);
  const [rect, setRect] = useState(null);

  useEffect(() => {
    if (!visible) return;
    setPaso(0);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const actualizar = () => {
      const actual = PASOS[paso];
      if (!actual) return;
      setRect(obtenerRectVisible(actual.selector));
    };
    actualizar();
    const t = setTimeout(actualizar, 80);
    window.addEventListener('resize', actualizar);
    window.addEventListener('scroll', actualizar, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', actualizar);
      window.removeEventListener('scroll', actualizar, true);
    };
  }, [visible, paso]);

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

  const actual = PASOS[paso];
  const esUltimo = paso === PASOS.length - 1;
  const pad = 6;

  // Posicionar tarjeta del tutorial evitando salirse de pantalla
  const cardWidth = Math.min(340, typeof window !== 'undefined' ? window.innerWidth - 24 : 320);
  let cardStyle = {
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: cardWidth,
  };
  if (rect && typeof window !== 'undefined') {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const espacioAbajo = vh - (rect.bottom + pad);
    const left = Math.max(12, Math.min(rect.left, vw - cardWidth - 12));
    if (espacioAbajo >= 230) {
      cardStyle = { top: rect.bottom + pad + 12, left, width: cardWidth };
    } else {
      cardStyle = { bottom: vh - rect.top + pad + 12, left, width: cardWidth };
    }
  }

  return (
    <div className="fixed inset-0 z-[2000]" role="dialog" aria-modal="true" aria-label="Tutorial interactivo del mapa">
      {/* Fondo oscuro clicable para cerrar si no hay spotlight */}
      {!rect && (
        <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]" />
      )}

      {/* Recuadro spotlight que ilumina y remarca el control real */}
      {rect && (
        <div
          className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out ring-4 ring-blue-400/90"
          style={{
            top: Math.max(2, rect.top - pad),
            left: Math.max(2, rect.left - pad),
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      )}

      {/* Tarjeta flotante del paso actual */}
      <div
        style={cardStyle}
        className="fixed bg-white rounded-2xl shadow-2xl border border-blue-100 p-4 space-y-3 text-xs text-slate-600 transition-all duration-300"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
            Paso {paso + 1} de {PASOS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 font-semibold text-xs px-1.5 py-0.5 rounded"
          >
            Saltar
          </button>
        </div>

        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-sm">{actual.titulo}</h3>
          <p className="leading-relaxed text-slate-600">{actual.texto}</p>
        </div>

        {actual.mostrarLeyenda && (
          <div className="border-t border-slate-100 pt-2 space-y-1.5">
            <p className="font-semibold text-slate-700">Colores de llegada (ETA ±20 %)</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium">
                ≤ 5 min
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-medium">
                6–15 min
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                &gt; 15 min
              </span>
            </div>
          </div>
        )}

        {/* Indicador de progreso y navegacion */}
        <div className="flex items-center justify-between pt-1 gap-2">
          <div className="flex gap-1">
            {PASOS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === paso ? 'w-5 bg-blue-700' : 'w-1.5 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="flex gap-1.5">
            {paso > 0 && (
              <button
                type="button"
                onClick={() => setPaso((p) => p - 1)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Anterior
              </button>
            )}
            <button
              type="button"
              onClick={() => (esUltimo ? onClose() : setPaso((p) => p + 1))}
              className="px-3.5 py-1.5 rounded-xl bg-blue-700 text-white font-semibold hover:bg-blue-800 transition"
            >
              {esUltimo ? '¡Entendido!' : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
