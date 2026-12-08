<div align="center">

<img src="./assets/sena-logo.png" width="90" alt="Logo SENA" />

# MesaLink POS — Documentación Sprint 3
## SISTEMA WEB DE GESTIÓN DE MENÚ, PEDIDOS, COCINA Y MESAS

**Integrantes:**  
Luis Yamit Tombe Cabrera  

**Instructor:**  
Javier Humberto Pinto  

**Neiva / Huila**  
30/11/2026  
**Sede Industria La Empresa y Los servicios**  

</div>

---

| DESARROLLO SPRINT 3 |
| :--- |

En este documento se describe el trabajo realizado y los objetivos cumplidos para el Sprint 3 del proyecto **MesaLink POS** (anteriormente Gourmet Bistro / SysFood). El sistema está compuesto por una arquitectura frontend moderna en React 19 + TypeScript + Vite y **cuatro microservicios backend independientes en Node.js estructurados bajo DDD (Domain-Driven Design) y Arquitectura Hexagonal Limpia** (`domain/`, `application/`, `infrastructure/`, `interfaces/http/` y `server.mjs` como *Composition Root*), conectados a MySQL (XAMPP) sin arquitectura monolítica.

A continuación, se documenta el cumplimiento de los cinco entregables requeridos:

---

## 1. Construir Interfaces

Se diseñaron e implementaron las vistas del frontend necesarias para cubrir todo el flujo operativo del restaurante, siguiendo los tokens de diseño de la marca MesaLink (colores cálidos, tipografía sans-serif y tarjetas con sombras suaves):

1. **Vista de Salón y Control de Mesas (`TablesFloorView.tsx`):**
   - Muestra la distribución de las mesas en cuadrícula interactiva según su área (Salón Principal, Terraza Gourmet, Zona VIP).
   - Indicador visual de estado en tiempo real mediante tarjetas: Verde para mesas "Disponible" y Naranja/Borgoña para mesas "Ocupada".
   - Muestra el tiempo transcurrido en minutos para cada mesa ocupada y alerta visual si el servicio supera los 25 minutos.
   - En la cabecera cuenta con el carrusel de platos de autor con desplazamiento táctil horizontal (`snap-x`), optimizado para móviles sin colisión de textos.

2. **Vista de Toma de Pedidos y Comandas (`NewOrderView.tsx`):**
   - Catálogo interactivo de platos organizados por categorías (Carnes & Grill, Pastas & Risottos, Entradas, Postres, Bebidas & Bar).
   - Carrito de compras con selector de cantidad, notas especiales por plato (ej. "sin cebolla", "término medio") y resumen con subtotal, IVA (19%) y total en tiempo real.
   - Selector de mesa disponible y validación previa antes de registrar la comanda.

3. **Monitor de Cocina KDS en Tiempo Real (`KitchenKdsView.tsx`):**
   - Pantalla operativa diseñada para el personal de cocina organizada por columnas según el estado de la comanda: *Pendientes*, *En preparación* y *Listos*.
   - Cronómetro visual por pedido para medir tiempos de preparación.
   - Botones táctiles de cambio de estado para avanzar comandas a preparación y marcarlas como listas para entrega.

4. **Administración de Catálogo y Menú (`MenuAdminView.tsx`):**
   - Tabla administrativa con listado de platos, precios, categorías y disponibilidad.
   - Formulario modal para crear nuevos productos y editar existentes con previsualización de imagen.
   - Acción para alternar disponibilidad (disponible / no disponible) y borrado protegido de platos.

5. **Administración de Mesas (`TablesAdminView.tsx`):**
   - Gestión de mesas del restaurante con asignación de número físico, capacidad de comensales y área física.
   - Creación y edición rápida con verificación de números duplicados.

6. **Administración de Usuarios y Roles (`UsersAdminView.tsx`):**
   - Gestión de accesos del personal con roles definidos: `administrador`, `mesero` y `cocinero`.
   - Modales para crear usuarios y actualizar credenciales de forma segura.

7. **Pantalla de Inicio y Acceso (`LoginView.tsx`):**
   - Portada de bienvenida con escaparate visual interactivo de platos de autor.
   - Modal de inicio de sesión con validación de credenciales cifradas, visor de contraseña, solicitud de Token temporal aprobado por el Administrador y recuperación de contraseña.

8. **Componentes Reutilizables:**
   - `BrandLogo.tsx`: Isotipo de la campana y comanda con eslabón MesaLink y logotipo tipográfico.
   - `StatusBadge.tsx`: Badges semánticos para estados de pedidos y mesas.
   - `TableCard.tsx`: Tarjeta interactiva de mesa con información de servicio y botones de acción rápida.
   - `FoodDetailModal.tsx`: Modal con detalle de productos de cada categoría culinaria.

---

## 2. Integrar Frontend con API

Se conectó cada interfaz de usuario con su correspondiente microservicio backend, centralizando el estado a través del contexto de React (`RestaurantContext.tsx`):

### 2.1. Conexión con Microservicios
- **`ms-usuarios` (Puerto :4001):**
  - `POST /api/auth/login`: Autenticación con contraseña cifrada (bcrypt), emisión de cookie `HttpOnly` y registro de sesión.
  - `GET /api/auth/me`: Verificación de sesión activa y carga del perfil del usuario actual al abrir o recargar la aplicación.
  - `POST /api/auth/logout`: Revocación del token de sesión y limpieza de la cookie de seguridad.
  - `GET /api/usuarios`, `POST /api/usuarios`, `PUT /api/usuarios/:id`: Endpoints de gestión de personal.

- **`ms-catalogo` (Puerto :4002):**
  - `GET /api/products`: Obtención del listado completo de platos y productos disponibles.
  - `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`: Operaciones CRUD sobre el catálogo.
  - `GET /api/tables`, `POST /api/tables`, `PUT /api/tables/:id`, `DELETE /api/tables/:id`: Operaciones CRUD sobre mesas.

- **`ms-pedidos` (Puerto :4003):**
  - `GET /api/pedidos`: Consulta de comandas con filtrado por estado y mesa.
  - `POST /api/pedidos`: Creación atómica de pedidos con sus líneas de detalle en una única transacción de base de datos, respaldada por el *Aggregate Root* `Order` y el *Value Object* `Money`.
  - `PATCH /api/pedidos/:id/estado`: Transición controlada del estado del pedido en la máquina de estados KDS (`OrderStatus`).

- **`ms-snapshots` (Puerto :4004):**
  - Bounded Context independiente de auditoría y versionamiento Git (`GET /api/versionamiento/git`, `GET /api/snapshots`, `POST /api/snapshots`, `POST /api/snapshots/:id/rollback`).
  - Orquesta exportación y restauración del clúster mediante `HttpClusterStateGateway` vía HTTP interno, sin acoplamiento con `ms-usuarios`.

### 2.1.1. Arquitectura Hexagonal Limpia y DDD por Microservicio
Cada microservicio separa estrictamente sus capas internas (sin arquitectura monolítica):
- `domain/`: Entidades (`Order`, `OrderItem`, `Product`, `Table`, `User`, `Snapshot`), *Value Objects* (`Money`, `OrderStatus`) e invariantes puras sin dependencias de Express ni MySQL.
- `application/`: Casos de uso puros que orquestan puertos inyectados.
- `infrastructure/`: Adaptadores secundarios (`MySql*Repository`, `Http*Gateway`, `BcryptPasswordHasher`, `GitCliAdapter`).
- `interfaces/http/`: Adaptadores primarios (Routers Express + validación Zod `.strict()`).
- `server.mjs`: *Composition Root* que inyecta dependencias y levanta cada servicio en su puerto independiente.

### 2.2. Manejo de Estados y Respuestas
- **Estados de Carga:** Se implementaron indicadores `isLoading` y esqueletos visuales durante la comunicación de red para evitar clics dobles.
- **Respuestas Exitosas:** Las mutaciones actualizan de inmediato el estado global local y disparan notificaciones Toast de confirmación (ej. *"Pedido registrado con éxito"*).
- **Manejo de Errores de Red y Servidor:** Respuestas 400 (Bad Request), 401 (No autorizado) o 500 (Error interno) se capturan explícitamente y se presentan al usuario con mensajes claros en español.

---

## 3. Implementar Validaciones

Se establecieron validaciones de dos capas (en cliente y en servidor) para asegurar la integridad de los datos:

### 3.1. Validaciones en Cliente (Frontend con TypeScript)
- **Formularios de Platos y Productos:** Nombre obligatorio (mínimo 3 caracteres), precio numérico mayor a cero con máximo 2 decimales y categoría válida.
- **Formularios de Mesas:** Número de mesa entero positivo único y capacidad entre 1 y 12 personas.
- **Toma de Comandas:** Se bloquea el botón de envío si el carrito no tiene al menos un producto seleccionado o si las cantidades son menores a 1.
- **Validación de Roles (RBAC):** La interfaz oculta o deshabilita botones según el rol del usuario conectado (por ejemplo, el cocinero solo puede cambiar pedidos a "En preparación" o "Listo", mientras que el mesero puede crear comandas y marcarlas como "Entregado").

### 3.2. Validaciones en Servidor (API con Zod y Reglas de Negocio)
Cada microservicio ejecuta validación con esquemas Zod antes de consultar la base de datos:
- `ms-usuarios`: Comprueba longitud mínima de nombre de usuario y complejidad de contraseña.
- `ms-catalogo`: Rechaza productos con precio menor o igual a cero con código HTTP 400.
- `ms-pedidos`: Verifica que la mesa exista, que no tenga ya un pedido activo (RN-04) y que el arreglo de ítems contenga productos válidos con cantidades enteras positivas.

---

## 4. Incorporar Funcionalidades Principales

Se completaron e integraron de punta a punta las cinco funcionalidades operativas clave:

1. **Flujo de Comanda Integral:**
   El mesero selecciona una mesa disponible, agrega los platos solicitados por los clientes, añade notas de cocina y confirma el pedido. La comanda se registra atómicamente en la base de datos y la mesa cambia automáticamente a estado "Ocupada".

2. **Control KDS en Cocina:**
   El pedido aparece al instante en la pantalla de cocina. El cocinero puede avanzar la comanda a "En preparación" (mostrando el tiempo transcurrido) y posteriormente a "Listo".

3. **Entrega y Liberación de Mesas:**
   Una vez listo el pedido, el mesero o administrador presiona el botón "Entregar" en la tarjeta de la mesa. El pedido pasa a estado "Entregado" y la mesa se libera automáticamente, volviendo a quedar "Disponible" para nuevos clientes.

4. **Módulos CRUD de Administración:**
   Los administradores pueden gestionar el personal, las mesas físicas del restaurante y los productos del menú con actualización instantánea.

5. **Identidad de Marca MesaLink y Diseño Adaptable (Mobile):**
   Se integró la paleta oficial (Naranja `#C2410C`, Borgoña `#991B1B` y Canvas `#FAF8F5`), el isotipo oficial sin duplicación de texto y se corrigió el diseño móvil posicionando los platos en la parte superior para evitar que el texto se sobreponga a las imágenes.

---

## 5. Ejecutar Pruebas de Integración

Se escribieron y ejecutaron pruebas automatizadas que cubren las reglas de negocio, la API y la integración completa del sistema:

### 5.1. Pruebas Unitarias de Reglas de Negocio (`npm run test`)
Ejecutadas con el runner nativo de Node.js sobre `src/domain/rules.test.ts`:
- **PU-01:** Cálculo de subtotal y cálculo total con centavos e IVA: **Aprobado**.
- **PU-02:** Validación de cantidad entera positiva: **Aprobado**.
- **PU-03:** Validación de precio válido positivo con 2 decimales: **Aprobado**.
- **PU-04:** Máquina de estados KDS y permisos de transición por rol: **Aprobado**.
- **PU-05:** Matriz de permisos RBAC: **Aprobado**.
- **PU-06:** Derivación automática de ocupación de mesa: **Aprobado**.
- **PU-07:** Protección contra borrado de productos y mesas con historial: **Aprobado**.
- **Resultado:** 8 pruebas ejecutadas, **8 aprobadas (100%)**.

### 5.2. Pruebas de Integración del Sprint 3 (`npm run test:sprint3`)
Ejecutadas sobre los microservicios backend y endpoints API (`backend/tests/sprint3-integration.test.js`):
- **Entregable 1 & 2:** Autenticación, sesión por cookie HttpOnly y navegación por rol: **Aprobado**.
- **Entregable 3:** Validaciones de entrada en cliente y servidor (Zod y Reglas de Negocio): **Aprobado**.
- **Entregable 4:** Funcionalidades CRUD completas de Catálogo, Mesas y Usuarios: **Aprobado**.
- **Entregable 5:** Happy Path completo de Comanda, Cocina KDS y Liberación de Mesas: **Aprobado**.
- **Resultado:** 4 suites de prueba, **4 aprobadas (100%)**.

### 5.3. Pruebas Unitarias DDD de Microservicios (`npm run test:services`)
Ejecutadas sobre `backend/tests/domain.test.mjs` validando `Order`, `Money`, `OrderStatus`, `Product`, `Table` y `User`:
- **Resultado:** 6 pruebas ejecutadas, **6 aprobadas (100%)**.

### 5.4. Pruebas E2E del Clúster de 4 Microservicios (`npm run test:e2e`)
Ejecutadas sobre `backend/tests/e2e.test.js` (login, RBAC 403, catálogo, snapshot en `:4004`, modificación, rollback y logout):
- **Resultado:** 7 pruebas ejecutadas, **7 aprobadas (100%)**.

### 5.5. Verificación de Tipos TypeScript y Sintaxis (`npm run lint` y `npm run check:services`)
- **Resultado:** **0 errores de compilación y sintaxis**.

---

## Resumen de Cumplimiento de Entregables

| Entregable | Estado | Evidencia y Ubicación en Código |
| :--- | :---: | :--- |
| **1. Construir interfaces** | **Cumplido** | Vistas en `src/views/` (`TablesFloorView`, `NewOrderView`, `KitchenKdsView`, etc.) y componentes en `src/components/`. |
| **2. Integrar frontend con API** | **Cumplido** | Integración en `src/context/RestaurantContext.tsx` con microservicios `:4001`, `:4002` y `:4003`. |
| **3. Implementar validaciones** | **Cumplido** | Reglas en `src/domain/rules.ts` y esquemas Zod en `backend/services/`. |
| **4. Incorporar funcionalidades principales** | **Cumplido** | Flujo completo de comanda, KDS de cocina, entrega, liberación de mesas y CRUDs administrativos. |
| **5. Ejecutar pruebas de integración** | **Cumplido** | 100% pruebas aprobadas (`npm run test`, `npm run test:sprint3`, `npm run test:services`). |

---

*Documento elaborado para entrega del Sprint 3 — MesaLink POS (SENA ADSO). Documento formal completo disponible en [Sprint_3_MesaLink_Interfaces_y_API.docx](./Sprint_3_MesaLink_Interfaces_y_API.docx).*
