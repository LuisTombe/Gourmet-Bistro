# Contexto del Proyecto: MesaLink POS (SENA ADSO)

Este archivo configura el contexto operacional y las directivas para los agentes de Antigravity IDE que interactúan con este repositorio.

---

## 1. Identidad y Dominio del Sistema
- **Proyecto:** MesaLink POS (Sistema Web de Gestión de Menú, Pedidos, Cocina KDS y Mesas para Restaurantes Pequeños).
- **Idioma del Frontend y Documentación:** Español obligatorio (sin textos en inglés en la interfaz de usuario).
- **Entorno de Datos:** XAMPP MySQL / MariaDB local en el puerto `3306` (`127.0.0.1:3306`).

---

## 2. Arquitectura de Microservicios + DDD + Hexagonal Limpia
El sistema **no es un monolito** (la arquitectura monolítica y los monolitos modulares están prohibidos). Utiliza **4 microservicios Express independientes**, cada uno organizado internamente en capas **DDD + Arquitectura Hexagonal** (`domain/`, `application/`, `infrastructure/`, `interfaces/http/`, `server.mjs`):

1. **Frontend (`/` en `:3000`):**
   - React 19, TypeScript, Vite, Tailwind CSS.
   - Proxies configurados en `vite.config.ts`:
     - `/api/auth`, `/api/usuarios` -> `http://127.0.0.1:4001`
     - `/api/productos`, `/api/mesas` -> `http://127.0.0.1:4002`
     - `/api/pedidos` -> `http://127.0.0.1:4003`
     - `/api/snapshots`, `/api/versionamiento` -> `http://127.0.0.1:4004`

2. **`ms-usuarios` (`:4001`) — Identidad, Sesiones y Roles:**
   - Base de datos: `restaurante_usuarios` (usuario `gb_usuarios`).
   - Dominio: `User`, invariante de último administrador activo (`assertNotLastActiveAdmin`).
   - Endpoints: `/api/auth/*`, `/api/usuarios/*`, `/internal/auth/verify`, `/internal/usuarios/*`.

3. **`ms-catalogo` (`:4002`) — Catálogo de Menú y Mesas:**
   - Base de datos: `restaurante_catalogo` (usuario `gb_catalogo`).
   - Dominio: `Product`, `Table`, ocupación derivada y protección contra borrado con historial.
   - Endpoints: `/api/productos/*`, `/api/mesas/*`, `/internal/catalog/*`.

4. **`ms-pedidos` (`:4003`) — Pedidos y Cocina KDS:**
   - Base de datos: `restaurante_pedidos` (usuario `gb_pedidos`).
   - Dominio: *Aggregate Root* `Order` + `OrderItem`, *Value Object* `Money`, máquina de estados `OrderStatus` (`Pendiente` -> `En preparación` -> `Listo` -> `Entregado`).
   - Candado de ocupación de mesa a nivel de BD (`uq_mesa_activa`) y Batch INSERT atómico.

5. **`ms-snapshots` (`:4004`) — Auditoría, Snapshots y Versionamiento:**
   - Dominio: `Snapshot`.
   - Adaptadores: `MySqlSnapshotRepository`, `GitCliAdapter`, `HttpClusterStateGateway`.
   - Endpoints: `/api/snapshots/*`, `/api/versionamiento/git`.

---

## 3. Comandos Oficiales del Proyecto
- **Iniciar sistema completo (4 Microservicios + Frontend):** `npm run dev`
- **Iniciar solo microservicios:** `npm run services`
- **Iniciar solo frontend:** `npm run dev:frontend`
- **Suite completa de pruebas:** `npm run test:all`
- **Pruebas de dominio frontend:** `npm run test`
- **Pruebas de dominio DDD backend:** `npm run test:services`
- **Pruebas de integración E2E:** `npm run test:e2e`
- **Pruebas de integración Sprint 3:** `npm run test:sprint3`
- **Verificación sintáctica de servicios:** `npm run check:services`
- **Chequeo de tipos TypeScript:** `npm run lint`
- **Inicialización de base de datos:** `npm run setup`

---

## 4. Reglas de Modificación de Código
1. **Arquitectura Hexagonal:** Nunca introducir SQL en `interfaces/http/` ni imports de Express/MySQL/Zod en `domain/`.
2. **Prohibición de Monolito:** Cada Bounded Context se mantiene en su propio microservicio y se comunica solo por contratos HTTP (`/internal/*`).
3. **Seguridad:** Nunca hardcodear contraseñas en el repositorio. Mantener `.env` y `backend/.env` excluidos en `.gitignore`.
4. **Validación Dual:** Toda entrada de datos debe validarse en el cliente (`src/domain/rules.ts`) y ratificarse en el adaptador HTTP con Zod (`.strict()`) y en las entidades de dominio.
