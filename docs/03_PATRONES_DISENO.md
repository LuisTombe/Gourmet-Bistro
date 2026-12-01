# 03 — Patrones y decisiones de arquitectura (Microservicios + DDD + Hexagonal)

## Principio rector
El sistema **MesaLink POS** está diseñado estrictamente bajo **Microservicios independientes** con **Domain-Driven Design (DDD)** y **Arquitectura Hexagonal Limpia (Ports & Adapters)** dentro de cada servicio. **La arquitectura monolítica (incluyendo monolitos modulares) está prohibida**; cualquier código legado en `backend/src/` y `src/services/api.ts` fue eliminado.

---

## Bounded Contexts (4 microservicios independientes)
1. **`ms-usuarios` (`:4001`) — Identidad, Autenticación y Roles:**
   - Propietario exclusivo de `restaurante_usuarios.usuarios`.
   - Entidad `User`, invariante `assertNotLastActiveAdmin`, hashing bcrypt, sesiones revocables SHA-256 en cookie `HttpOnly` y endpoints internos `/internal/auth/verify`, `/internal/usuarios/export` y `/internal/usuarios/restore`.
2. **`ms-catalogo` (`:4002`) — Catálogo de Menú y Salón de Mesas:**
   - Propietario exclusivo de `restaurante_catalogo.productos` y `mesas`.
   - Entidades `Product` y `Table`, ocupación derivada (`Disponible` / `Ocupada`) consultando `ms-pedidos` mediante `HttpOrdersGateway`, protección contra borrado con historial (`assertCanDelete`).
3. **`ms-pedidos` (`:4003`) — Pedidos y Cocina KDS:**
   - Propietario exclusivo de `restaurante_pedidos.pedidos` y `detalle_pedido`.
   - *Aggregate Root* `Order` + entidad hija `OrderItem`, *Value Object* inmutable `Money` (centavos exactos), máquina de estados KDS `OrderStatus`, snapshot histórico de precio/nombre y candado atómico de mesa activa (`uq_mesa_activa`).
4. **`ms-snapshots` (`:4004`) — Auditoría, Snapshots y Versionamiento:**
   - Propietario exclusivo de `system_snapshots` y lectura del repositorio Git.
   - Entidad `Snapshot` y adaptador `HttpClusterStateGateway` para exportar y restaurar el estado del clúster vía contratos HTTP internos, sin acceder directamente a las tablas de otros microservicios.

---

## Arquitectura Hexagonal Limpia dentro de cada Microservicio

Cada microservicio sigue la misma estructura interna por capas con regla de dependencia estricta hacia el dominio (`interfaces` → `application` → `domain` ← `infrastructure`):

```text
backend/services/<microservicio>/
├── domain/                  # Dominio puro (Entidades, Value Objects, DomainError). Cero Express/MySQL/Zod.
├── application/             # Casos de uso puros que orquestan dominio y puertos inyectados.
├── infrastructure/          # Adaptadores secundarios (MySql*Repository, Http*Gateway, Bcrypt, GitCli).
├── interfaces/http/         # Adaptadores primarios (Routers Express + validación de entrada Zod).
└── server.mjs               # Composition Root: inyecta dependencias y levanta el puerto HTTP.
```

---

## Patrones aplicados

### 1. Aggregate Root, Entidades y Value Objects (DDD)
- **`ms-pedidos/domain/Order.mjs` y `Money.mjs`:** garantizan que ningún pedido se cree con ítems duplicados, cantidades no enteras, precios negativos o totales desincronizados respecto al catálogo vigente.
- **`ms-pedidos/domain/OrderStatus.mjs`:** máquina de estados KDS estricta (`Pendiente -> En preparación -> Listo -> Entregado`) validada por rol (`cocinero`, `mesero`, `administrador`).
- **`ms-catalogo/domain/Product.mjs` y `Table.mjs`:** encapsulan validación de catálogo, derivación de ocupación y bloqueo de eliminación con historial.
- **`ms-usuarios/domain/User.mjs`:** protege la invariante de mantener siempre al menos un administrador activo.

### 2. Ports & Adapters (Arquitectura Hexagonal)
- **Adaptadores secundarios de persistencia:** `MySqlOrderRepository`, `MySqlCatalogRepository`, `MySqlUserRepository` y `MySqlSnapshotRepository` aíslan el SQL (`mysql2/promise`) de los casos de uso.
- **Adaptadores secundarios HTTP entre microservicios:** `HttpCatalogGateway`, `HttpOrdersGateway` y `HttpClusterStateGateway` encapsulan `internalFetch` autenticado con `INTERNAL_SERVICE_KEY`.
- **Adaptadores primarios HTTP:** `ordersRouter.mjs`, `catalogRouter.mjs`, `usersRouter.mjs` y `snapshotsRouter.mjs` validan contratos DTO con **Zod (`.strict()`)** y delegan toda la lógica a `application/`.

### 3. API Gateway ligero por enrutamiento HTTP
Proxy inverso en `vite.config.ts` (desarrollo) y proxy HTTPS en producción:
- `/api/auth`, `/api/usuarios` → `ms-usuarios` (`:4001`)
- `/api/productos`, `/api/mesas` → `ms-catalogo` (`:4002`)
- `/api/pedidos` → `ms-pedidos` (`:4003`)
- `/api/snapshots`, `/api/versionamiento` → `ms-snapshots` (`:4004`)

### 4. Transacciones ACID y control de concurrencia
- `ms-pedidos` persiste cabecera y detalles en una transacción SQL local con Batch INSERT (sin N+1) y el índice único `uq_mesa_activa`.
- Bloqueos coordinados (`GET_LOCK` con `namedLocks`) en `gb:table:<id>` y `gb:product:<id>` protegen las operaciones críticas contra condiciones de carrera entre servicios.

---

## Diagrama lógico (Mermaid)
```mermaid
flowchart TB
  A[React 19 + Vite :3000] --> P[Proxy HTTP por rutas /api/*]
  P --> U[ms-usuarios :4001]
  P --> C[ms-catalogo :4002]
  P --> O[ms-pedidos :4003]
  P --> S[ms-snapshots :4004]
  O <-->|HttpCatalogGateway / HttpOrdersGateway| C
  O -->|verificar sesión| U
  C -->|verificar sesión| U
  S -->|HttpClusterStateGateway| U
  S -->|HttpClusterStateGateway| C
  S -->|HttpClusterStateGateway| O
  U --> DU[(restaurante_usuarios)]
  C --> DC[(restaurante_catalogo)]
  O --> DO[(restaurante_pedidos)]
  S --> DS[(system_snapshots)]
```

---

## Seguridad
- Sesión revocable mediante hash SHA-256 de token aleatorio en cookie `HttpOnly` y `SameSite=Lax`.
- Solo `ms-usuarios` verifica contraseñas con `bcryptjs` (`BcryptPasswordHasher`).
- `INTERNAL_SERVICE_KEY` confidencial (mínimo 32 caracteres) para todos los endpoints `/internal/*`, nunca expuestos en el proxy público.
