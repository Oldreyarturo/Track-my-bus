import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notificaciones from "./Notificaciones";

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [esStandalone, setEsStandalone] = useState(
    () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone)
  );

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setEsStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const instalarPWA = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleLogout = async () => {
    setMenu(false);
    await logout();
    navigate("/login");
  };

  const esAdmin     = usuario?.rol === "admin";
  const esOperador  = usuario?.rol === "operador";
  const esConductor = usuario?.rol === "conductor";
  const esStaff     = esAdmin || esOperador;

  const links = usuario ? [
    { to: "/", label: "Mapa", end: true },
    esStaff     && { to: "/dashboard", label: "Dashboard" },
    esConductor && { to: "/conductor", label: "Mi panel" },
    usuario.es_estudiante == 1 && usuario.credencial_valida && { to: "/boletos", label: "Mis boletos" },
    { to: "/soporte", label: "Soporte" },
    { to: "/perfil",  label: "Mi perfil", desktop: usuario.nombre },
  ].filter(Boolean) : [];

  const claseLink = ({ isActive }) =>
    `px-3 py-2 rounded-lg transition ${isActive ? "bg-blue-800 font-semibold" : "hover:bg-blue-600"}`;

  return (
    <nav className="bg-blue-700 text-white shadow-md sticky top-0 z-[1000]">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg whitespace-nowrap">
          <img
            src="/icons/icon-192.png?v=2"
            alt="Track My Bus"
            className="w-8 h-8 rounded-lg bg-white p-0.5 object-contain shrink-0"
          />
          <span>Track My Bus</span>
        </Link>

        {!usuario ? (
          <div className="flex items-center gap-1.5 sm:gap-2 text-sm">
            {installPrompt && !esStandalone && (
              <button type="button" onClick={instalarPWA}
                className="bg-emerald-500 text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-emerald-600 whitespace-nowrap shadow-sm">
                Instalar app
              </button>
            )}
            <Link to="/login" className="px-2.5 sm:px-3 py-2 rounded-lg hover:bg-blue-600 whitespace-nowrap">
              Iniciar sesión
            </Link>
            <Link to="/registro"
              className="bg-white text-blue-700 px-2.5 sm:px-3 py-1.5 rounded-full font-semibold hover:bg-blue-50 whitespace-nowrap">
              Registrarse
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            {/* Escritorio */}
            <div className="hidden md:flex items-center gap-1 text-sm">
              {links.map(l => (
                <NavLink key={l.to} to={l.to} end={l.end} className={claseLink}>{l.desktop || l.label}</NavLink>
              ))}
              {installPrompt && !esStandalone && (
                <button type="button" onClick={instalarPWA}
                  className="bg-emerald-500 text-white px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-emerald-600 whitespace-nowrap">
                  Instalar app
                </button>
              )}
            </div>

            {/* Boton instalar rapido en movil cuando este disponible */}
            {installPrompt && !esStandalone && (
              <button type="button" onClick={instalarPWA}
                className="md:hidden bg-emerald-500 text-white px-2.5 py-1.5 rounded-full text-xs font-semibold hover:bg-emerald-600 whitespace-nowrap">
                Instalar
              </button>
            )}

            <Notificaciones />

            <button onClick={handleLogout}
              className="hidden md:block ml-1 bg-white text-blue-700 px-3 py-1.5 rounded-full text-sm font-semibold hover:bg-blue-50">
              Salir
            </button>

            {/* Boton hamburguesa (movil) */}
            <button onClick={() => setMenu(m => !m)} aria-label="Abrir menu" aria-expanded={menu}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-full hover:bg-blue-600">
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Menu movil */}
      {usuario && menu && (
        <div className="md:hidden border-t border-blue-600 px-3 pb-3 pt-2 space-y-1 text-base">
          <p className="px-3 py-2 text-sm text-blue-100 truncate">
            {usuario.nombre} {usuario.apellidos} · <span className="capitalize">{usuario.rol}</span>
          </p>
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setMenu(false)}
              className={({ isActive }) => `block ${claseLink({ isActive })}`}>
              {l.label}
            </NavLink>
          ))}
          {installPrompt && !esStandalone && (
            <button type="button" onClick={() => { setMenu(false); instalarPWA(); }}
              className="w-full mt-1 bg-emerald-500 text-white py-2.5 rounded-xl font-semibold hover:bg-emerald-600">
              Instalar app en este dispositivo
            </button>
          )}
          <button onClick={handleLogout}
            className="w-full mt-2 bg-white text-blue-700 py-2.5 rounded-xl font-semibold hover:bg-blue-50">
            Cerrar sesion
          </button>
        </div>
      )}
    </nav>
  );
}
