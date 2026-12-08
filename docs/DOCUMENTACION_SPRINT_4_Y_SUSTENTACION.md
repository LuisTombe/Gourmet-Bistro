# Documentación Sprint 4 y Sustentación Final — MesaLink POS (Gourmet Bistro)

**Proyecto:** MesaLink POS — Sistema Web de Gestión de Menú, Pedidos, Cocina KDS y Mesas para Restaurantes  
**Programa:** SENA — Análisis y Desarrollo de Software (ADSO)  
**Estado:** Producto Mínimo Viable (MVP) 100% funcional y verificado  
**Presentación Interactiva:** [PRESENTACION_SUSTENTACION_MESALINK.html](./PRESENTACION_SUSTENTACION_MESALINK.html)

---

## 1. Resumen de Entregables del Sprint 4

| Entregable | Estado | Evidencia Técnica |
|---|---|---|
| **1. Pruebas funcionales** | Completado (100%) | `npm run test` (8/8), `npm run test:services` (6/6), `npm run test:e2e` (7/7), `npm run test:sprint3` (4/4) |
| **2. Pruebas de usabilidad** | Completado (100%) | Auditoría responsive escritorio/móvil, menús desplegables con Portal, modales con scroll `90dvh`, interfaz 100% en español |
| **3. Corrección de errores** | Completado (100%) | Eliminación de recortes en dropdowns (`overflow-hidden`), fix de menú móvil en `Navbar`, scroll en modales, cero warnings en Vite 8 |
| **4. Despliegue en servidor** | Listo para despliegue | `docker-compose.yml` (BD + 4 microservicios + Frontend), `Dockerfile` Cloud Run (`:8080`), `.env.example`, repositorio limpio sin `node_modules`/`.env`/`dist` |
| **5. Documentación y sustentación** | Completado (100%) | Presentación interactiva de 15 diapositivas (30 min) + documento Word SENA `DOCUMENTACION_SPRINT_4_Y_SUSTENTACION.docx` + catálogo de prompts Sprints 1–4 |

---

## 2. Pruebas Funcionales Ejecutadas

Todas las capas del sistema (Frontend, 4 Microservicios Backend y MariaDB/MySQL) fueron verificadas de forma automatizada:

1. **Reglas de negocio Frontend (`npm run test` — 8/8 aprobadas):**
   - `PU-01`: Cálculo exacto de subtotales y totales de comandas.
   - `PU-02`: Validación de cantidades enteras positivas (> 0).
   - `PU-03`: Validación de precios positivos con máximo 2 decimales.
   - `PU-04`: Máquina de estados KDS estricta por rol (`Pendiente` → `En preparación` → `Listo` → `Entregado`).
   - `PU-05`: Matriz RBAC (Administrador, Mesero, Cocinero).
   - Derivación de estado de mesa y protección de borrado histórico.
2. **Dominio DDD Backend (`npm run test:services` — 6/6 aprobadas):**
   - Agregado `Order` + Value Object `Money` (centavos exactos sin errores de coma flotante).
   - Invariantes de entidades `Product`, `Table`, `User` y `OrderStatus` en sus respectivos Bounded Contexts.
3. **Pruebas E2E de los 4 Microservicios + Base de Datos (`npm run test:e2e` — 7/7 aprobadas):**
   - Login administrador, bloqueo RBAC `403` para mesero en snapshots, consulta catálogo/mesas, persistencia de snapshot en `ms-snapshots :4004`, modificación temporal de precio, rollback verificado en MySQL y logout seguro.
4. **Suite de Integración Sprint 3 (`npm run test:sprint3` — 4/4 aprobadas):**
   - Autenticación con cookie `HttpOnly`, validaciones Zod (`400`/`422`), CRUD completo (Catálogo, Mesas, Usuarios) y Happy Path completo de Comanda → Cocina KDS → Entrega y liberación de mesa.
5. **Compilación y tipado (`npm run lint`, `npm run check:services`, `npm run build`):**
   - `0` errores TypeScript, `0` errores de sintaxis en microservicios y `0` advertencias en build productivo Vite 8.

---

## 3. Pruebas de Usabilidad y Corrección de Errores (Frontend Senior)

### Causa Raíz Identificada en Desplegables y Modales
1. **Recorte por contenedores `overflow-hidden` y `sticky`:** En `src/views/NewOrderView.tsx`, el panel `#order-cart-panel` combinaba `overflow-hidden` con `sticky top-24`, recortando elementos desplegables y anillos de foco.
2. **Posicionamiento rígido en móvil del menú de perfil:** En `src/components/Navbar.tsx`, el desplegable usaba `absolute right-0 w-[calc(100vw-2rem)]`, lo cual podía desalinearse horizontalmente en pantallas estrechas (`320px–430px`) y conservaba colores antiguos (`#f73b20`).
3. **Modales sin desplazamiento vertical y grillas comprimidas en móvil:** En `MenuAdminView.tsx`, `TablesAdminView.tsx` y `UsersAdminView.tsx`, los modales tenían `overflow-hidden` sin `max-h-[90dvh]` ni `overflow-y-auto` en el formulario, y `MenuAdminView.tsx` usaba `grid-cols-2` fijo, comprimiendo los desplegables en teléfonos pequeños.

### Solución Implementada
- **Nuevo componente [`src/components/ui/ResponsiveSelect.tsx`](../src/components/ui/ResponsiveSelect.tsx):**
  - Renderiza el menú desplegable mediante `ReactDOM.createPortal(..., document.body)` con `position: fixed` y `z-index: 9999`, escapando por completo de cualquier `overflow-hidden`, `sticky` o `backdrop-filter`.
  - Calcula su posición dinámicamente con `getBoundingClientRect()`, volteando automáticamente hacia arriba (`openUpward`) si queda poco espacio inferior y limitando ancho y márgenes horizontales al viewport móvil (`margin = 12px`).
  - Incluye soporte completo de teclado (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`), ARIA (`combobox`, `listbox`, `option`), etiquetas de estado (`Disponible` / `Ocupada`) y áreas táctiles de mínimo `44px`.
- **Actualización de vistas:**
  - `src/views/NewOrderView.tsx`: `#order-cart-panel` pasó a `overflow-visible` con bordes redondeados por sección e integra `ResponsiveSelect` con estado visual de cada mesa.
  - `src/components/Navbar.tsx`: El menú desplegable usa `fixed inset-x-4 top-[68px]` en móvil + backdrop táctil + `max-h-[calc(100dvh-5.5rem)] overflow-y-auto` y paleta unificada MesaLink (`#C2410C`).
  - `src/views/MenuAdminView.tsx`, `src/views/TablesAdminView.tsx`, `src/views/UsersAdminView.tsx` y `src/views/TablesFloorView.tsx`: Modales con `max-h-[90dvh] flex flex-col`, formularios `overflow-y-auto overscroll-contain`, grillas `grid-cols-1 sm:grid-cols-2` y todos los selectores migrados a `ResponsiveSelect`.
- **Limpieza técnica adicional:**
  - `vite.config.ts`: Reemplazo de `__dirname` por `import.meta.dirname` (elimina warning de Vite 8).
  - `src/services/apiClient.ts`: Soporte de `VITE_API_BASE_URL` para despliegues en Google AI Studio / servidores remotos.

---

## 4. Catálogo de Prompts Utilizados (Sprints 1 a 4)

| Sprint | Objetivo del Prompt | Prompt Representativo Utilizado | Resultado Obtenido |
|---|---|---|---|
| **Sprint 1** | Levantamiento de requisitos y arquitectura base | *"Diseña el SRS, casos de uso, historias de usuario y el esquema relacional MySQL para un sistema POS de restaurante con gestión de menú, mesas, pedidos y cocina KDS."* | Documentación SRS completa, reglas de negocio (`PU-01` a `PU-05`) y esquemas SQL normalizados. |
| **Sprint 2** | Construcción de microservicios y UI React | *"Implementa los microservicios independientes (usuarios, catálogo y pedidos) con Node.js + Express + MySQL y un frontend en React 19 + TypeScript + Vite con proxy local."* | Backend desacoplado por puertos (`:4001`, `:4002`, `:4003`) y vistas funcionales de Salón, Comandas y KDS. |
| **Sprint 3** | Integración, validaciones, branding y móvil | *"Integra el frontend con la API con cookies HttpOnly y validaciones Zod, aplica la identidad oficial MesaLink sin duplicar textos en el logo, corrige la superposición en móvil y ejecuta las pruebas de integración."* | Validación en 2 niveles, logotipo limpio (`mesalink-emblem.png`), carrusel móvil sin solapamientos y suite `test:sprint3` al 100%. |
| **Sprint 4** | Refactorización DDD + Hexagonal y limpieza de monolito | *"Adapta el proyecto a arquitectura DDD + Microservicios + Hexagonal limpia (prohibido monolito o monolito modular), elimina código legado, extrae snapshots a su propio microservicio y verifica npm run test:all."* | 4 microservicios DDD + Hexagonal (`ms-usuarios`, `ms-catalogo`, `ms-pedidos`, `ms-snapshots`), eliminación total del legado monolítico y 100% de pruebas verdes. |
| **Sprint 4** | Auditoría senior de desplegables, despliegue y sustentación | *"Actúa como desarrollador frontend senior para corregir desplegables y layout en escritorio y móvil, verifica frontend/backend/BD para despliegue en Google AI Studio y crea la presentación de sustentación de 30 minutos."* | `ResponsiveSelect` con Portal, modales responsive, soporte `VITE_API_BASE_URL`, guía de despliegue y presentación interactiva de 15 diapositivas. |

---

## 5. Estructura de la Sustentación (30 Minutos Vendiendo el Producto)

1. **Apertura Comercial y Problema (Min 0–5):** Presentación de MesaLink POS, dolores reales del restaurante y propuesta de valor.
2. **Evolución Ágil Sprints 1–4 (Min 5–9):** Cómo nació el MVP y qué se construyó en cada iteración.
3. **Arquitectura DDD + Hexagonal y Microservicios (Min 9–15):** Demostración técnica de los 4 Bounded Contexts, 4 bases de datos y por qué garantiza escalabilidad sin monolito.
4. **Uso Estratégico de Prompts e Ingeniería con IA (Min 15–18):** Cómo se usaron prompts estructurados para acelerar calidad, arquitectura y pruebas.
5. **Demostración en Vivo del MVP (Min 18–24):** Flujo completo Mesero → Cocina KDS → Entrega → Administrador (Snapshots/Rollback) en escritorio y móvil.
6. **Calidad, Usabilidad, Despliegue y Cierre (Min 24–30):** Evidencia de pruebas al 100%, despliegue en Google AI Studio / servidor y ronda de preguntas.
