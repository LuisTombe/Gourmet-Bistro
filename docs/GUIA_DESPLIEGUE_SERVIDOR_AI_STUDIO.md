# Guía de Despliegue en Servidor y Google AI Studio — MesaLink POS

Este documento detalla el procedimiento oficial para desplegar el **Producto Mínimo Viable (MVP)** de **MesaLink POS (Gourmet Bistro)** en producción, combinando el despliegue del frontend mediante **Google AI Studio / Cloud Run** y la ejecución de los **4 microservicios backend + MySQL/MariaDB**.

---

## 1. Arquitectura de Despliegue

```mermaid
flowchart LR
    User["Navegador (Escritorio / Móvil)"] -->|HTTPS| FE["Frontend React + Vite<br/>Google AI Studio / Cloud Run"]
    FE -->|VITE_API_BASE_URL /api/*| GW["API Gateway / Nginx Reverse Proxy"]
    GW -->|/api/auth, /api/usuarios| U["ms-usuarios :4001"]
    GW -->|/api/productos, /api/mesas| C["ms-catalogo :4002"]
    GW -->|/api/pedidos| P["ms-pedidos :4003"]
    GW -->|/api/snapshots, /api/versionamiento| S["ms-snapshots :4004"]
    U --> DB1[(restaurante_usuarios)]
    C --> DB2[(restaurante_catalogo)]
    P --> DB3[(restaurante_pedidos)]
    S --> DB4[(restaurante_snapshots)]
```

---

## 2. Verificación Previa al Despliegue (Checklist)

Antes de subir el proyecto a **Google AI Studio** o a un servidor VPS/Cloud:

1. **Verificar tipos TypeScript:** `npm run lint` → debe terminar con `0` errores.
2. **Verificar sintaxis de los 4 microservicios:** `npm run check:services` → `OK` en los 4 `server.mjs`.
3. **Generar paquete de producción:** `npm run build` → genera `dist/` sin advertencias.
4. **Ejecutar batería completa de pruebas:** `npm run test:all` → 100% aprobado (Frontend, Backend DDD, E2E y Sprint 3).

---

## 3. Despliegue del Frontend en Google AI Studio

**Google AI Studio (Build / Deploy to Cloud Run)** despliega aplicaciones React + Vite directamente en un contenedor HTTPS administrado por Google Cloud.

### Pasos recomendados:
1. **Conectar o importar el repositorio** `https://github.com/LuisTombe/Gourmet-Bistro` (rama `main`) en Google AI Studio.
2. **Configurar la variable de entorno del frontend** en Google AI Studio / Cloud Run:
   - `VITE_API_BASE_URL=https://<URL_BACKEND_API>`
   - *Nota:* El cliente HTTP `src/services/apiClient.ts` lee automáticamente `import.meta.env.VITE_API_BASE_URL`. En desarrollo local (sin esta variable), todas las peticiones `/api/*` continúan funcionando por el proxy de Vite (`:3000` → `:4001`–`:4004`).
3. **Comando de compilación y salida:**
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. **Publicar:** Hacer clic en **Deploy to Cloud Run** y copiar la URL HTTPS pública resultante (por ejemplo, `https://mesalink-pos-xxxxx.run.app`).

---

## 4. Despliegue de los 4 Microservicios y Base de Datos

En el servidor backend (VPS Linux, Railway, Render o Google Cloud Run):

1. **Base de datos MySQL / MariaDB:**
   - Ejecutar `npm run setup:db` para crear los 4 esquemas independientes (`restaurante_usuarios`, `restaurante_catalogo`, `restaurante_pedidos`, `restaurante_snapshots`).
   - Cargar datos iniciales:
     ```bash
     node backend/services/ms-usuarios/seed-admin.mjs
     node backend/services/ms-catalogo/seed-catalogo.mjs
     ```
2. **Variables de entorno en `backend/.env`:**
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=<CLAVE_BD_SEGURA>
   CORS_ORIGIN=https://mesalink-pos-xxxxx.run.app
   ```
3. **Iniciar los 4 microservicios** (con `pm2` o `npm run services`):
   - `ms-usuarios` en puerto `4001`
   - `ms-catalogo` en puerto `4002`
   - `ms-pedidos` en puerto `4003`
   - `ms-snapshots` en puerto `4004`
4. **Reverse Proxy (Nginx / Caddy):**
   Enrutar por prefijo hacia cada microservicio (idéntico al `vite.config.ts`):
   - `/api/auth` y `/api/usuarios` → `http://127.0.0.1:4001`
   - `/api/productos` y `/api/mesas` → `http://127.0.0.1:4002`
   - `/api/pedidos` → `http://127.0.0.1:4003`
   - `/api/snapshots` y `/api/versionamiento` → `http://127.0.0.1:4004`

---

## 5. Verificación Post-Despliegue (Smoke Test)

1. Abrir la URL pública en escritorio y en teléfono móvil.
2. Iniciar sesión con las credenciales de administrador configuradas en el entorno (por defecto `admin` / `AdminPass2026!`), verificando cookie `HttpOnly` y respuesta HTTP `200`.
3. Abrir **Nuevo Pedido**, desplegar el selector **Asignar a Mesa** y confirmar que todas las mesas se ven completas sin recortes.
4. Enviar una comanda → verificar en **KDS Cocina** → marcar `En preparación` y `Listo` → entregar y verificar liberación de mesa.
