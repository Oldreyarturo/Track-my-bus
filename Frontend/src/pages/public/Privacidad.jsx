import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";

export default function Privacidad() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="bg-white rounded-2xl shadow p-6 space-y-4">
          <h1 className="text-2xl font-bold text-blue-700">
            Avisos de Privacidad y Términos de Uso
          </h1>
          <p className="text-xs text-gray-500">
            Track My Bus — Corredor Colima–Villa de Álvarez · Marco normativo: LFPDPPP (2025) y
            Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Colima.
          </p>

          <section className="space-y-2 border-t pt-4">
            <h2 className="text-lg font-semibold text-gray-800">
              1. Aviso de Privacidad para Pasajeros y Estudiantes
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Bajo los principios de minimización de datos y privacidad por diseño, Track My Bus
              recaba únicamente los datos estrictamente necesarios para tu cuenta (nombre, correo
              electrónico y contraseña cifrada con bcrypt) y, en caso de solicitar tarifa estudiantil,
              los datos mínimos de validación de credencial, almacenados de forma cifrada mediante
              AES-256-GCM.
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              Los pagos de boletos estudiantiles se procesan mediante Stripe (actualmente en modo de
              prueba); Track My Bus nunca almacena datos de tarjetas bancarias. Tus datos de cuenta y
              credencial se conservan mientras la cuenta permanezca activa o hasta que solicites su
              eliminación.
            </p>
          </section>

          <section className="space-y-2 border-t pt-4">
            <h2 className="text-lg font-semibold text-gray-800">
              2. Aviso de Privacidad para Conductores y Operadores
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              La geolocalización en tiempo real se trata como dato sensible en entorno laboral y se
              rige por consentimiento expreso antes de iniciar cada turno. La ubicación del dispositivo
              se envía <strong>únicamente mientras el turno está activo</strong> y se desactiva
              automáticamente al cerrarlo.
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              La vista completa del historial de posiciones está restringida por rol a personal
              administrativo autorizado y se utiliza exclusivamente para seguimiento operativo,
              cálculo de tiempos estimados (ETA) y analítica de rutas. El historial detallado se
              retiene por un plazo propuesto de 12 meses, tras el cual se conservan únicamente
              agregados anónimos.
            </p>
          </section>

          <section className="space-y-2 border-t pt-4">
            <h2 className="text-lg font-semibold text-gray-800">
              3. Deslinde de Responsabilidad sobre Tiempos Estimados (ETA)
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Los tiempos estimados de llegada (ETA) y sus ventanas de confianza son referencias
              aproximadas calculadas a partir de velocidad actual, trayectoria de la ruta y promedios
              históricos. No constituyen garantías absolutas de puntualidad, ya que pueden verse
              afectados por tráfico, clima, desvíos o incidencias operativas.
            </p>
          </section>

          <section className="space-y-1 border-t pt-4 text-xs text-gray-500">
            <p className="font-semibold text-gray-700">Atribución y Licencias de Terceros</p>
            <p>
              Mapas base: © colaboradores de OpenStreetMap (ODbL) · Renderizado: Leaflet (BSD-2-Clause)
              · Interfaz y servidor: React, Vite, Node.js y Express (MIT).
            </p>
          </section>

          <div className="pt-2">
            <Link to="/" className="text-sm text-blue-700 font-semibold hover:underline">
              ← Volver al mapa
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
