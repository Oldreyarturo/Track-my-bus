# Track My Bus

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)

**Track My Bus** es una Aplicación Web Progresiva (PWA) para el seguimiento en tiempo real del transporte público en el corredor **Colima–Villa de Álvarez**, que integra tiempos estimados de llegada (ETA) con ventana de confianza, boletos estudiantiles digitales con código QR firmado criptográficamente, reporte de incidencias, mantenimiento preventivo con MTBF y analítica operativa.

---

## Funcionalidades Principales

- **Mapa en tiempo real**: ubicación de unidades con hora de última actualización, ETA con ventana de confianza (±20 %), selector *"Mi parada"*, filtros por tipo y accesibilidad, paradas cercanas con distancia caminando y detalle de unidad.
- **Panel del Conductor**: muestreo adaptativo de GPS según velocidad (`5 s` / `8 s` / `15 s`), validación anti-Fake GPS en servidor, consentimiento expreso de privacidad, escáner QR y reporte de incidencias.
- **Boletos Estudiantiles QR**: validación de credencial cifrada con **AES-256-GCM**, pago con **Stripe** (modo prueba) verificado en servidor, código QR con **HMAC + firma digital ECDSA P-256** y validación atómica anti-doble uso.
- **Gestión Operativa, Mantenimiento y Analítica**: administración de rutas, paradas, horarios, unidades, empresas, zonas, usuarios, órdenes de mantenimiento, alertas preventivas por kilometraje, cálculo de **MTBF** y panel de analítica.
- **PWA y Modo Offline**: instalable desde el navegador con Service Worker que respalda rutas, paradas y horarios estáticos sin conexión.
- **Privacidad y Marco Legal**: avisos de privacidad diferenciados para usuarios y conductores (LFPDPPP 2025) y deslinde de responsabilidad sobre ETAs aproximados.

---

## Roles del Sistema

| Rol | Permisos principales |
| :--- | :--- |
| **Usuario / Estudiante** | Mapa en vivo, ETAs, horarios, soporte, validación de credencial y compra de boletos QR |
| **Conductor** | Inicio/cierre de turno con GPS adaptativo, escaneo de boletos QR y reporte de incidencias |
| **Operador** | Dashboard, analítica, rutas, horarios, unidades, mantenimiento (órdenes, alertas, MTBF), incidencias y validación de estudiantes |
| **Admin** | Todo lo de Operador más gestión de usuarios, roles, empresas concesionarias y zonas |

---

## Arquitectura

La plataforma está organizada en tres capas desacopladas:

- **Frontend (PWA)**: aplicación web construida con React 19, Vite 8, Tailwind CSS 4, Leaflet y Recharts, con soporte de instalación y caché offline para datos estáticos.
- **Backend (API REST)**: servidor en Node.js (ESM) con Express 5, autenticación basada en sesiones JWT en cookies `httpOnly`, Google OAuth 2.0 y procesamiento de pagos con Stripe.
- **Base de Datos e Infraestructura**: MySQL 8 / MariaDB con esquema relacional normalizado, soporte de contenedores mediante Docker + Nginx TLS y despliegue continuo en Railway.

---

## Instalación y Ejecución Local

### 1. Base de Datos (MySQL 8 / MariaDB)
```sql
SOURCE DB.sql;
-- Opcional: cargar datos y usuarios de prueba
SOURCE seed_prueba.sql;
```
Ejecuta también los scripts SQL de `migrations/` si corresponde.

### 2. Backend
```bash
cd Backend
cp .env.example .env
# Completa las variables en Backend/.env (no subir .env al repositorio)
npm install
npm run dev
```

### 3. Frontend
```bash
cd Frontend
cp .env.example .env.local
# Configura VITE_API_URL y VITE_STRIPE_PUBLIC_KEY
npm install
npm run dev
```

### 4. Pruebas y Compilación
```bash
cd Frontend
npm test -- --run
npm run build
```

---

## Despliegue en Producción (Railway)

1. Configura en el servicio **Backend** las variables definidas en [`Backend/.env.example`](./Backend/.env.example) con `NODE_ENV=production` y `FRONTEND_URL` apuntando al dominio del Frontend.
2. Configura en el servicio **Frontend** `VITE_API_URL` (sin barra diagonal final) y `VITE_STRIPE_PUBLIC_KEY`.

---

## Seguridad

- Sesiones con JWT en cookies `httpOnly`, `Secure` (producción) y `SameSite` por entorno.
- Protección CSRF con `trust proxy` habilitado para entornos detrás de proxy inverso.
- Contraseñas hasheadas con `bcrypt` (factor 12) y datos sensibles cifrados con **AES-256-GCM**.
- Boletos QR firmados con **HMAC + ECDSA P-256**, verificación de pagos en servidor y validación atómica.
- Validación anti-Fake GPS (rango de coordenadas, velocidad máxima y detección de saltos inconsistentes).

---

## Licencias y Autores

Este proyecto se distribuye bajo la licencia **[MIT](./LICENSE)**. Las licencias y atribuciones de componentes de terceros se detallan en [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).

**Autores:**
- **Arturo Michel Rodríguez**
- **José Arturo Vargas Alcántar**
- **Armando Valenzuela Rivera**
