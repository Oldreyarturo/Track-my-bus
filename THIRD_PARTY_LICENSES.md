# Licencias y Atribuciones de Componentes de Terceros

Este documento registra las licencias y obligaciones de atribución de los componentes, bibliotecas y servicios de terceros utilizados en **Track My Bus** (correspondiente al apartado 2.4.3 y 2.4.5 del documento del proyecto).

| Componente | Uso en el proyecto | Licencia | Obligación principal |
| :--- | :--- | :--- | :--- |
| **OpenStreetMap (datos)** | Mapa base y trazado de calles | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) | Atribución visible `"© OpenStreetMap contributors"` en el mapa |
| **Leaflet / react-leaflet** | Renderizado interactivo de mapas | BSD-2-Clause | Conservar el aviso de copyright y la licencia |
| **React y React DOM** | Interfaz de usuario web (PWA) | MIT | Conservar el aviso de licencia |
| **Vite** | Empaquetado y entorno de desarrollo | MIT | Conservar el aviso de licencia |
| **Tailwind CSS** | Estilos responsivos | MIT | Conservar el aviso de licencia |
| **Recharts** | Gráficas de analítica operativa | MIT | Conservar el aviso de licencia |
| **Node.js y Express** | Servidor y API REST | MIT | Conservar el aviso de licencia |
| **MariaDB / MySQL** | Base de datos relacional (servicio) | GPL v2 | Cumplir GPL si se redistribuye el motor; el uso como servicio no la activa |
| **Stripe SDK / Elements** | Procesamiento de pagos (modo prueba) | Términos de servicio de Stripe | Cumplir los términos del proveedor y no almacenar datos de tarjeta |

## Notas de cumplimiento

- La atribución de OpenStreetMap se muestra de forma permanente en todos los mapas renderizados con Leaflet.
- El código fuente, diseño de interfaz, mockups y logotipo de **Track My Bus** son propiedad y autoría exclusiva de Arturo Michel Rodríguez, José Arturo Vargas Alcántar y Armando Valenzuela Rivera, publicados bajo licencia [MIT](./LICENSE).
