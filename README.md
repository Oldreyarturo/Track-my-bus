# 🚌 Track My Bus

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)

**Track My Bus** es una Aplicación Web Progresiva (PWA) para el seguimiento en tiempo real del transporte público en el corredor **Colima–Villa de Álvarez**, que integra tiempos estimados de llegada (ETA) con ventana de confianza, boletos estudiantiles digitales con código QR firmado criptográficamente, reporte de incidencias, mantenimiento preventivo con MTBF y analítica operativa.

---

## ✨ Funcionalidades Principales

- **Mapa en tiempo real (`RF-01`, `RF-02`, `RF-04`, `RF-05`, `RF-06`, `RF-07`)**: ubicación de unidades con hora de última actualización, ETA con ventana de confianza (±20 %), selector *"Mi parada"*, filtros por tipo y accesibilidad, paradas cercanas con distancia caminando y modal de detalle de unidad.
- **Panel del Conductor (`RF-10`, `RF-15`, `RNF-01`, `RNF-05`)**: muestreo adaptativo de GPS según velocidad (`5 s` / `8 s` / `15 s`), validación anti-Fake GPS en servidor, consentimiento expreso de privacidad, escáner QR y reporte de incidencias.
- **Boletos Estudiantiles QR (`RF-09`)**: validación de credencial cifrada con **AES-256-GCM**, pago con **Stripe** (modo prueba) verificado en servidor, código QR con **HMAC + firma digital ECDSA P-256** y validación atómica anti-doble uso.
- **Gestión Operativa, Mantenimiento y Analítica (`RF-11`, `RF-12`, `RF-13`)**: administración de rutas, paradas, horarios, unidades, empresas, zonas, usuarios, órdenes de mantenimiento, alertas preventivas por kilometraje, cálculo de **MTBF** y panel de analítica.
- **PWA y Modo Offline (`RF-14`, `RNF-02`)**: instalable desde el navegador (`manifest.json` + botón *"Instalar app"*) con Service Worker (`sw.js`) que respalda rutas, paradas y horarios estáticos sin conexión.
- **Privacidad y Marco Legal (`/privacidad`)**: avisos de privacidad diferenciados para usuarios y conductores (LFPDPPP 2025) y deslinde de responsabilidad sobre ETAs aproximados.

---

## 👥 Roles del Sistema

| Rol | Permisos principales |
| :--- | :--- |
| **Usuario / Estudiante** | Mapa en vivo, ETAs, horarios, soporte, validación de credencial y compra de boletos QR |
| **Conductor** | Inicio/cierre de turno con GPS adaptativo, escaneo de boletos QR y reporte de incidencias |
| **Operador** | Dashboard, analítica, rutas, horarios, unidades, mantenimiento (órdenes, alertas, MTBF), incidencias y validación de estudiantes |
| **Admin** | Todo lo de Operador + gestión de usuarios, roles, empresas concesionarias y zonas |

---

## 🏗️ Estructura del Repositorio

```text
Track-my-bus/
├── Backend/                 # API REST (Node.js ESM + Express 5 + MySQL)
│   ├── src/
│   │   ├── config/          # Conexión MySQL y Passport Google OAuth 2.0
│   │   ├── controllers/     # Lógica de negocio (GPS, ETA, Boletos, Pagos, Mantenimiento, etc.)
│   │   ├── middlewares/     # JWT, RBAC, CSRF, Helmet, express-validator
│   │   ├── routes/          # Definición de endpoints /api/*
│   │   └── utils/           # AES-256-GCM, HMAC, ECDSA P-256, cookies y notificaciones
│   ├── .env.example         # Plantilla de variables de entorno (sin secretos)
│   └── Dockerfile
├── Frontend/                # PWA (React 19 + Vite 8 + Tailwind CSS 4 + Leaflet)
│   ├── public/              # manifest.json, sw.js e íconos PWA
│   ├── src/                 # Páginas por rol, componentes, contexto y pruebas Vitest
│   └── .env.example
├── docker/                  # docker-compose.yml y proxy inverso Nginx TLS
├── migrations/              # Migraciones SQL incrementales
├── DB.sql                   # Esquema completo de base de datos MySQL 8+
├── seed_prueba.sql          # Datos y cuentas de prueba para entorno local
├── LICENSE                  # Licencia MIT del proyecto
└── THIRD_PARTY_LICENSES.md  # Licencias y atribuciones de terceros
```

---

## 🚀 Instalación y Ejecución Local

### 1. Base de Datos (MySQL 8 / MariaDB)
```sql
SOURCE DB.sql;
-- Opcional: cargar datos y usuarios de prueba (contraseña: Prueba123!)
SOURCE seed_prueba.sql;
```
Ejecuta también los scripts en `migrations/` si corresponde.

### 2. Backend
```bash
cd Backend
cp .env.example .env
# Completa las variables en Backend/.env (nunca subas .env a Git)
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

### 4. Pruebas y Build
```bash
cd Frontend
npm test -- --run
npm run build
```

---

## ☁️ Despliegue en Producción (Railway)

1. Configura en el servicio **Backend** las variables definidas en [`Backend/.env.example`](./Backend/.env.example) con `NODE_ENV=production` y `FRONTEND_URL` apuntando al dominio del Frontend.
2. Configura en el servicio **Frontend** `VITE_API_URL` (sin barra diagonal final) y `VITE_STRIPE_PUBLIC_KEY`.
3. Comprueba el estado de la API en `GET /api/health`.

---

## 🔒 Seguridad

- Sesiones con JWT en cookies `httpOnly`, `Secure` (producción) y `SameSite` por entorno.
- Protección CSRF (`csrf-csrf`) con `trust proxy` habilitado para Railway y Nginx.
- Contraseñas hasheadas con `bcrypt` (factor 12) y datos sensibles cifrados con **AES-256-GCM**.
- Boletos QR firmados con **HMAC + ECDSA P-256**, verificación de `PaymentIntent` en servidor y validación atómica.
- Validación anti-Fake GPS (rango de coordenadas, velocidad máxima y detección de saltos imposibles).

---

## 📄 Licencias y Autores

Este proyecto se distribuye bajo la licencia **[MIT](./LICENSE)**. Las licencias y atribuciones de componentes de terceros se detallan en [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).

**Autores:**
- **Arturo Michel Rodríguez**
- **José Arturo Vargas Alcántar**
- **Armando Valenzuela Rivera**
