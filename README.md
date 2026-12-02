# Track My Bus

Aplicación Web Progresiva (PWA) para el seguimiento en tiempo real del transporte público en el corredor **Colima–Villa de Álvarez**, con estimación de tiempos de llegada (ETA) con ventana de confianza, compra y validación de boletos estudiantiles con código QR firmado criptográficamente, reporte de incidencias, mantenimiento preventivo y analítica operativa.

## Arquitectura y Stack Tecnológico

- **Frontend (PWA)**: React 19, Vite 8, Tailwind CSS 4, React Router 7, Leaflet (`react-leaflet`), Recharts, Stripe Elements, `qrcode.react`, `html5-qrcode`, Service Worker (`public/sw.js`).
- **Backend (API REST)**: Node.js (ESM), Express 5, MySQL (`mysql2/promise`), Passport Google OAuth 2.0, JWT en cookies `httpOnly`, Helmet, `csrf-csrf`, `express-validator`, `bcrypt`, AES-256-GCM, HMAC + ECDSA P-256, Stripe SDK.
- **Base de Datos**: MySQL 8 / MariaDB (`DB.sql` + `migrations/`).
- **Despliegue**: Railway (producción) y Docker + Nginx TLS (`docker/docker-compose.yml`).

## Requisitos Previos

- Node.js 20+ y npm
- MySQL 8.0+ o MariaDB
- Cuenta de Stripe en modo de prueba (`pk_test_...` / `sk_test_...`)
- Credenciales de Google OAuth 2.0 (opcional para inicio de sesión con Google)

## Instalación y Ejecución Local

### 1. Base de Datos
```sql
SOURCE DB.sql;
```
Si aplica, ejecuta también los scripts en `migrations/`.

### 2. Backend
```bash
cd Backend
cp .env.example .env
# Completa las variables en Backend/.env (sin subir .env a Git)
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

## Despliegue en Producción (Railway)

1. Configura en Railway las variables listadas en `Backend/.env.example` (con `NODE_ENV=production` y `FRONTEND_URL` apuntando al dominio del Frontend).
2. En el servicio de Frontend, configura `VITE_API_URL` (sin barra diagonal final) y `VITE_STRIPE_PUBLIC_KEY`.
3. Verifica el estado del servicio en `GET /api/health`.

## Seguridad Implementada

- Cookies de sesión `httpOnly`, `Secure` (producción) y `SameSite` configurado según entorno.
- Protección CSRF (`doubleCsrfProtection`) con `trust proxy` habilitado para entornos detrás de proxy inverso (Railway/Nginx).
- Cifrado AES-256-GCM para credenciales estudiantiles y referencias de Stripe.
- Boletos QR con token HMAC y firma digital ECDSA P-256, verificación de `PaymentIntent` de Stripe en servidor y validación atómica anti-doble uso.
- Validación anti-Fake GPS (rango de coordenadas, velocidad máxima y detección de saltos imposibles entre pings).
- Control de acceso por roles (`admin`, `operador`, `conductor`, `usuario`).

## Pruebas

```bash
cd Frontend
npm test
npm run build
```

## Autores

Proyecto de Innovación — Instituto Tecnológico de Colima (TecNM):
- Arturo Michel Rodríguez
- José Arturo Vargas Alcántar
- Armando Valenzuela Rivera
