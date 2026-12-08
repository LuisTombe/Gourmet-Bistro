# MesaLink POS — Documento Comercial y Técnico del Producto

<p align="center">
  <img src="assets/mesalink-emblem.png" alt="Logo MesaLink POS" width="84" />
</p>

**Producto:** MesaLink POS (Gourmet Bistro) — Sistema Web de Gestión de Menú, Comandas, Cocina KDS y Mesas  
**Presentación Interactiva:** [PRESENTACION_SUSTENTACION_MESALINK.html](./PRESENTACION_SUSTENTACION_MESALINK.html)

---

## 1. Propuesta de Valor

### Descripción Ejecutiva
> MesaLink POS es una plataforma web en tiempo real diseñada para restaurantes pequeños y medianos que conecta salón, cocina y administración desde cualquier celular, tableta o computador. El mesero registra pedidos en segundos, cocina los recibe al instante en su pantalla KDS y la administración controla catálogo, mesas, personal y respaldos sin hardware propietario ni licencias costosas.

### Beneficios por Perfil Operativo
| Perfil | Problema Habitual | Solución en MesaLink POS |
|---|---|---|
| **Dueño / Gerente** | Pérdidas por reprocesos, cuentas mal sumadas y rotación lenta de mesas. | Cobros exactos en centavos (`Money`), mayor rotación en hora pico y costos predecibles. |
| **Mesero** | Desplazamientos constantes a cocina, comandas extraviadas y falta de visibilidad de mesas. | Toma de comandas desde cualquier dispositivo, estado de mesas en vivo (`Disponible`/`Ocupada`) y liberación automática. |
| **Cocinero** | Tickets en papel manchados, notas poco claras y desorden en hora pico. | Monitor **KDS Cocina** por estados (`Pendiente → En preparación → Listo`) con observaciones visibles por plato. |
| **Administrador** | Cambios lentos de menú, riesgo al compartir claves y errores al editar precios. | CRUD inmediato de menú, mesas y personal, aprobación de **Tokens temporales (15 min)** y **Rollback en 1 clic**. |

### Diferenciadores Clave
1. **100% Web Responsive (Mobile-First):** Opera en teléfonos, tabletas y computadores existentes, sin requerir terminales propietarios.
2. **Seguridad con Tokens Aprobados por Administración:** Además de `bcrypt` + cookies `HttpOnly`, el Administrador aprueba tokens temporales de un solo uso desde el panel de control.
3. **Resiliencia con 4 Microservicios + Snapshots:** La separación por dominios permite actualizar módulos sin detener la operación y revertir cambios en el catálogo en un clic.

---

## 2. Stack Tecnológico y Arquitectura

<p align="center">
  <img src="assets/screenshots/stack-logos-banner.png" alt="Stack Tecnológico MesaLink POS" width="760" />
</p>

| Tecnología | Función en el Sistema | Beneficio Operativo |
|---|---|---|
| **React 19 + TypeScript + Vite 8** | Interfaz web modular, tipado estricto y compilación rápida. | Navegación fluida sin recargas y precisión en cálculos de totales y precios. |
| **Tailwind CSS v4** | Sistema visual adaptable (Terracotta `#C2410C` / Borgoña `#991B1B`). | Operación cómoda tanto en monitores de escritorio como en teléfonos móviles (`390px`). |
| **Node.js 22 + Express + Zod** | Backend ligero de los 4 microservicios con validación estricta. | Alta concurrencia en horas pico con bajo consumo de recursos. |
| **MariaDB / MySQL** | 3 bases de datos lógicas aisladas con transacciones ACID. | Cero costo de licenciamiento de motor de base de datos e integridad transaccional. |
| **Docker Compose + Nginx** | Orquestación de BD, 4 microservicios y frontend en un comando. | Despliegue reproducible en servidores locales o VPS. |
| **Google AI Studio / Cloud Run** | Contenedor Nginx (`:8080`) preparado para despliegue en la nube. | Disponibilidad HTTPS y escalado automático en la nube. |
| **Arquitectura DDD + Hexagonal** | 4 microservicios (`ms-usuarios`, `ms-catalogo`, `ms-pedidos`, `ms-snapshots`). | Mantenimiento desacoplado sin monolitos y continuidad operativa independiente. |

---

## 3. Recorrido Funcional del Producto

### 3.1. Portada Interactiva y Guía de Acceso
![Portada MesaLink POS](assets/screenshots/01-portada-mesalink.png)
- Escaparate visual de platos de autor y guía interactiva deslizable de cuatro fichas con las instrucciones de acceso y flujo del sistema, 100% en español.

### 3.2. Autenticación Segura, Visor de Clave y Tokens Temporales
![Modal de Inicio de Sesión](assets/screenshots/03-modal-login.png)
- Acceso obligatorio mediante credenciales cifradas con `bcrypt`, botón visor de contraseña, flujo de **Token de Acceso** temporal (válido por 15 minutos tras aprobación del Administrador) y recuperación de contraseña supervisada.

### 3.3. Salón en Vivo y Toma de Comandas
![Salón de Mesas](assets/screenshots/04-salon-mesas.png)
![Nuevo Pedido](assets/screenshots/05-nuevo-pedido.png)
- Visualización en tiempo real de mesas (`Disponible` / `Ocupada`). En **Nuevo Pedido**, el mesero selecciona una mesa disponible mediante `ResponsiveSelect`, agrega platos con observaciones para cocina y confirma la comanda, cambiando automáticamente la mesa a estado **Ocupada**.

### 3.4. Monitor KDS de Cocina y Liberación de Mesas
![Monitor KDS Cocina](assets/screenshots/06-cocina-kds.png)
- Las comandas aparecen al instante en la vista **KDS Cocina**, donde el cocinero gestiona la máquina de estados (`Pendiente` → `En preparación` → `Listo`). Al confirmar la entrega como Mesero o Administrador, el pedido pasa a `Entregado` y la mesa se libera automáticamente.

### 3.5. Panel Administrativo, Tokens y Snapshots
![Panel Personal y Tokens](assets/screenshots/07-admin-personal-tokens.png)
- Gestión integral de **Menú del Restaurante**, **Mesas**, **Personal y Accesos** (aprobación de solicitudes de token y recuperación) y **Versionamiento & Git** con creación de snapshots y rollback en un clic.

### 3.6. Experiencia Móvil Adaptable
![Vista Móvil Responsive](assets/screenshots/08-vista-movil.png)
- Diseño adaptado a pantallas móviles (`390px`), con selectores desplegables renderizados mediante Portal (`ResponsiveSelect`) sin recortes ni solapamientos.

---

## 4. Preguntas Frecuentes (Técnicas y de Negocio)

1. **¿Requiere hardware propietario o servidores dedicados?**
   - No. Funciona en cualquier navegador moderno (celular, tableta o PC) y el backend se despliega en contenedores Docker estándar o servicios cloud.
2. **¿Cómo se protegen las credenciales y sesiones?**
   - Las contraseñas se almacenan con `bcrypt`, las sesiones utilizan cookies `HttpOnly`, el inicio de sesión aplica limitación contra fuerza bruta (`HTTP 429`) y los tokens temporales caducan a los 15 minutos tras aprobación administrativa.
3. **¿Cómo escala ante múltiples sedes o mayor demanda?**
   - Al estar dividido en 4 microservicios independientes (`ms-usuarios`, `ms-catalogo`, `ms-pedidos`, `ms-snapshots`) con bases de datos aisladas, cada componente puede escalar de forma independiente.
4. **¿Qué ocurre si se edita un precio o producto por error?**
   - El microservicio `ms-snapshots` permite restaurar el estado previo del catálogo y del sistema en un clic, además de proteger el historial de pedidos ya facturados.

---

## 5. Modelo Comercial y Hoja de Ruta

### Planes de Suscripción Referenciales
- **Plan Emprendedor — COP 89.000/mes:** 1 sede, hasta 10 mesas, hasta 5 usuarios, Salón + KDS.
- **Plan Restaurante Pro — COP 169.000/mes:** Mesas y usuarios ilimitados, aprobación de Tokens Admin, Snapshots & Rollback y soporte prioritario.
- **Plan Multi-Sede — COP 299.000/mes:** Múltiples sucursales centralizadas, despliegue dedicado en Cloud Run y personalización de marca.

### Hoja de Ruta Post-MVP
- Integración de **Facturación Electrónica DIAN** desde la comanda entregada.
- Habilitación de **pagos QR en mesa** (Nequi, Bancolombia, Wompi).
- Módulo de **analítica de ventas e inventario** por receta.
