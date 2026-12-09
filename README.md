# MesaLink POS (Gourmet Bistro) — Sistema de Gestión Gastronómica & KDS (SENA ADSO)

Producto Mínimo Viable (MVP) Full-Stack para la gestión integral de **menú, mesas, comandas en tiempo real y pantalla de cocina (KDS)** para restaurantes pequeños y medianos, construido bajo **Arquitectura de Microservicios, Domain-Driven Design (DDD) y Arquitectura Hexagonal Limpia**.

---

## Arquitectura del Sistema (4 Microservicios DDD + Hexagonal)

El repositorio está libre de código monolítico y separa estrictamente `domain/`, `application/`, `infrastructure/`, `interfaces/http/` y `server.mjs` (*Composition Root*) en cada microservicio:

- **Frontend (`:3000` en dev / `:8080` en Docker & Cloud Run):** React 19 + TypeScript + Vite + Tailwind CSS v4. Incluye soporte completo escritorio y móvil (`ResponsiveSelect` con Portal, guía deslizable interactiva, visor de contraseña, inicio de sesión por Token aprobado por Admin y recuperación de contraseña).
- **`ms-usuarios` (`:4001` · DB `restaurante_usuarios`):** Autenticación con `bcrypt`, sesiones `HttpOnly`, control de roles (RBAC), rate limiting contra fuerza bruta (`429`), solicitudes de acceso por **Token (`MLK-XXXX-XXXX`)** y **recuperación de contraseña** con aprobación del Administrador.
- **`ms-catalogo` (`:4002` · DB `restaurante_catalogo`):** Gestión de productos del menú (`Product`), disponibilidad en tiempo real y mesas del salón (`Table`).
- **`ms-pedidos` (`:4003` · DB `restaurante_pedidos`):** Agregado `Order` + Value Object `Money` (centavos exactos), transacciones SQL atómicas y máquina de estados KDS (`Pendiente` → `En preparación` → `Listo` → `Entregado`).
- **`ms-snapshots` (`:4004`):** Versionamiento Git, snapshots del clúster y rollback distribuido coordinado por HTTP.

---

## Cómo Clonar y Probar en Local (2 Opciones)

> **Buenas prácticas de repositorio:** Este repositorio no incluye `node_modules/`, `dist/`, `target/` ni archivos `.env` con secretos. Incluye `.env.example`, `backend/.env.example` y `docker-compose.yml` para levantar todo el ecosistema de forma reproducible.

### Opción 1: Con Docker Compose (Recomendada — Levanta BD + 4 Microservicios + Frontend en 1 comando)

**Requisitos:** Docker Desktop / Docker Engine con Docker Compose.

```bash
git clone https://github.com/LuisTombe/Gourmet-Bistro.git
cd Gourmet-Bistro
docker compose up --build
```

Al terminar de iniciar:
- Abrir **`http://localhost:3000`** en el navegador.
- El servicio `db-init` crea automáticamente los esquemas `restaurante_usuarios`, `restaurante_catalogo` y `restaurante_pedidos`, los usuarios SQL de mínimo privilegio y los datos iniciales (usuarios, 9 mesas y 14 platos).
- Nginx enruta `/api/*` automáticamente hacia `ms-usuarios`, `ms-catalogo`, `ms-pedidos` y `ms-snapshots`.

*(Opcional: copiar `.env.example` a `.env` antes de ejecutar `docker compose up --build` para personalizar puertos o contraseñas).*

---

### Opción 2: Ejecución Nativa con Node.js + XAMPP (MySQL/MariaDB)

**Requisitos:** Node.js 18+ y XAMPP (MySQL/MariaDB activo en `127.0.0.1:3306`).

```bash
git clone https://github.com/LuisTombe/Gourmet-Bistro.git
cd Gourmet-Bistro
npm run setup
npm run dev
```

*(En Windows PowerShell, si la política de scripts bloquea `npm`, ejecuta `npm.cmd run setup` y `npm.cmd run dev`).*

- `npm run setup`: instala dependencias de raíz y `backend/`, genera `backend/.env`, crea las 3 bases de datos en XAMPP y siembra usuarios, mesas y productos.
- `npm run dev`: inicia los 4 microservicios (`:4001`–`:4004`) y el frontend Vite (`:3000`) con proxy transparente a `/api/*`.

---

## Credenciales de Prueba (Entorno Inicial)

> El sistema **no permite acceso sin credenciales**. Ingresa manualmente mediante el botón **Iniciar Sesión**:

| Rol | Usuario | Contraseña | Módulos Autorizados |
|---|---|---|---|
| **Administrador** | `admin` | `AdminPass2026!` | Salón, Pedidos, KDS, Menú, Mesas, Personal + Aprobación de Tokens/Claves, Snapshots |
| **Mesero** | `carlos_m` | `MeseroPass2026!` | Salón de Mesas, Nuevo Pedido y confirmación de entregas |
| **Cocinero** | `chef_mateo` | `CocinaPass2026!` | Monitor KDS de Cocina y listado de pedidos |

### Flujo de Acceso por Token (Administración)
1. En **Iniciar Sesión → Token Acceso**, un usuario envía una solicitud indicando su usuario y motivo.
2. El **Administrador** entra a **Personal y Accesos**, aprueba la solicitud y copia el token temporal (`MLK-XXXX-XXXX`, válido 15 minutos, un solo uso).
3. El usuario canjea el token en **Ya tengo Token** e ingresa al sistema.

---

## Despliegue en Google AI Studio / Cloud Run

El proyecto incluye `Dockerfile`, `nginx.conf` y `metadata.json` configurados para publicar el frontend en **Google AI Studio / Cloud Run** (puerto `8080`). Consulta la guía completa paso a paso en [docs/GUIA_DESPLIEGUE_SERVIDOR_AI_STUDIO.md](./docs/GUIA_DESPLIEGUE_SERVIDOR_AI_STUDIO.md).

---

## Pruebas Automatizadas y Calidad

```bash
npm run lint            # Verificación estricta TypeScript (0 errores)
npm run check:services  # Comprobación sintáctica de los 4 microservicios
npm run build           # Compilación de producción en dist/
npm test                # Pruebas unitarias de reglas de negocio frontend (8/8)
npm run test:services   # Pruebas unitarias de dominio DDD backend (6/6)
npm run test:e2e        # Pruebas E2E contra los 4 microservicios + MariaDB (7/7)
npm run test:sprint3    # Suites de integración completa (4/4)
npm run test:all        # Ejecuta toda la batería de pruebas
```

---

## Documentación del Proyecto

- **Sprint 1 — SRS (Especificación de Requisitos):** [docs/Sprint_1_SRS_Sistema_Pedidos_Restaurante.docx](./docs/Sprint_1_SRS_Sistema_Pedidos_Restaurante.docx)
- **Sprint 2 — Backend y Base de Datos:** [docs/Sprint_2_Gourmet_Bistro.docx](./docs/Sprint_2_Gourmet_Bistro.docx)
- **Sprint 3 — Interfaces y Conexión API:** [docs/Sprint_3_MesaLink_Interfaces_y_API.docx](./docs/Sprint_3_MesaLink_Interfaces_y_API.docx)
- **Sprint 4 — Pruebas Finales, Despliegue y Documentación:** [docs/Sprint 4 - MesaLink POS Pruebas Despliegue y Documentacion.docx](./docs/Sprint%204%20-%20MesaLink%20POS%20Pruebas%20Despliegue%20y%20Documentacion.docx)
- **Presentación del Producto:** [docs/PRESENTACION_SUSTENTACION_MESALINK.html](./docs/PRESENTACION_SUSTENTACION_MESALINK.html)
- **Resumen Comercial y Técnico:** [docs/DOCUMENTO_VENTAS_Y_SUSTENTACION_MESALINK.md](./docs/DOCUMENTO_VENTAS_Y_SUSTENTACION_MESALINK.md)
- **Arquitectura y Patrones DDD:** [docs/03_PATRONES_DISENO.md](./docs/03_PATRONES_DISENO.md)
- **Guía de Despliegue:** [docs/GUIA_DESPLIEGUE_SERVIDOR_AI_STUDIO.md](./docs/GUIA_DESPLIEGUE_SERVIDOR_AI_STUDIO.md)
