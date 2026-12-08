# MesaLink POS — Documento Comercial, Pitch de 30 Minutos y Guión de Demo en Vivo

<p align="center">
  <img src="assets/mesalink-emblem.png" alt="Logo MesaLink POS" width="84" />
</p>

**Producto:** MesaLink POS (Gourmet Bistro) — Sistema Web de Gestión de Menú, Comandas, Cocina KDS y Mesas  
**Presentación Interactiva:** [PRESENTACION_SUSTENTACION_MESALINK.html](./PRESENTACION_SUSTENTACION_MESALINK.html) *(16 diapositivas con guión, notas `N`, pantalla completa `F` y exportación a PDF)*  
**Documento Word con Imágenes:** `docs/DOCUMENTO_VENTAS_Y_SUSTENTACION_MESALINK.docx`

---

## 1. Propuesta de Valor y Pitch Comercial

### Pitch de 60 Segundos
> *"Los restaurantes pequeños y medianos pierden miles de dólares al año por comandas en papel ilegibles, platos devueltos por falta de comunicación con cocina y mesas estancadas sin visibilidad. **MesaLink POS** es una plataforma web en tiempo real que conecta salón, cocina y administración desde cualquier celular, tablet o computador: el mesero toma el pedido en segundos, cocina lo recibe al instante en su pantalla KDS y el dueño controla precios, personal y respaldos con seguridad empresarial, sin licencias costosas ni hardware atado."*

### A Quién le Sirve y Qué Problema Resuelve
| Perfil | Dolor Actual | Solución con MesaLink POS |
|---|---|---|
| **Dueño / Inversionista** | Pérdida de dinero por reprocesos, cuentas mal sumadas y rotación lenta de mesas. | Cobros exactos en centavos (`Money`), mayor rotación en hora pico y costos predecibles. |
| **Mesero** | Caminar constantemente a cocina, comandas extraviadas y dudas sobre qué mesa está libre. | Toma de comandas desde el celular, estado de mesas en vivo (`Disponible`/`Ocupada`) y liberación automática. |
| **Cocinero** | Tickets de papel manchados, notas poco claras y desorden en hora pico. | Monitor **KDS Cocina** por estados (`Pendiente → En preparación → Listo`) con observaciones visibles por plato. |
| **Administrador** | Cambios lentos de menú, riesgo al compartir claves y miedo a dañar precios. | CRUD inmediato de menú/mesas/personal, aprobación de **Tokens temporales (15 min)** y **Rollback en 1 clic**. |

### Qué Nos Diferencia de la Competencia
1. **100% Web Responsive (Mobile-First real):** Funciona en los celulares y PC que el restaurante ya tiene, sin comprar cajas registradoras cerradas.
2. **Seguridad con Tokens Aprobados por Admin:** Ningún empleado entra sin autorización; además de `bcrypt` + cookies `HttpOnly`, el Administrador puede aprobar tokens temporales de un solo uso desde su panel.
3. **Resiliencia con 4 Microservicios + Snapshots:** Si un módulo se actualiza o hay un error humano cargando precios, la operación nunca se detiene y el sistema revierte cambios en 1 clic.

---

## 2. Stack Tecnológico y Arquitectura (Traducidos a Beneficio de Negocio)

<p align="center">
  <img src="assets/screenshots/stack-logos-banner.png" alt="Stack Tecnológico MesaLink POS" width="760" />
</p>

| Tecnología | Qué hace en el sistema | Beneficio directo para el cliente / inversionista |
|---|---|---|
| **React 19 + TypeScript + Vite 8** | Interfaz web modular, tipado estricto y compilación ultrarrápida. | Pantallas instantáneas sin recargas y cero errores de cálculo en totales o precios. |
| **Tailwind CSS v4** | Sistema visual cálido (Terracotta `#C2410C` / Borgoña `#991B1B`) responsive. | Operación cómoda tanto en monitores grandes como en teléfonos celulares (`390px`). |
| **Node.js 22 + Express + Zod** | Backend ligero de los 4 microservicios con validación estricta de datos. | Soporta alta concurrencia en horas pico con bajo consumo de servidor. |
| **MariaDB / MySQL** | 3 bases de datos lógicas aisladas con transacciones ACID. | Cero costo de licencias de base de datos e integridad financiera garantizada. |
| **Docker Compose + Nginx** | Orquestación de BD + 4 microservicios + Frontend en 1 comando. | Instalación reproducible en minutos en cualquier servidor local o VPS. |
| **Google AI Studio / Cloud Run** | Contenedor Nginx (`:8080`) listo para despliegue en la nube. | Escalamiento automático en la nube y disponibilidad HTTPS desde cualquier lugar. |
| **Arquitectura DDD + Hexagonal** | 4 microservicios (`ms-usuarios`, `ms-catalogo`, `ms-pedidos`, `ms-snapshots`). | Mantenimiento limpio sin monolitos: se puede actualizar un módulo sin apagar el restaurante. |

---

## 3. Estructura Detallada de los 30 Minutos

| Bloque | Tiempo | Duración | Objetivo y Mensaje Clave |
|---|---:|---:|---|
| **1. Apertura y Problema** | `00:00 – 05:00` | 5 min | Conectar emocionalmente con el caos del viernes en la noche (papel, errores, demoras) y cuánto dinero cuesta. |
| **2. Propuesta de Valor y Mercado** | `05:00 – 09:00` | 4 min | Presentar MesaLink POS, los 4 perfiles beneficiados y la tabla comparativa frente a papel y POS tradicionales. |
| **3. Agenda y Demo en Vivo** | `09:00 – 18:30` | 9.5 min | Recorrido real en pantalla (6 escenas): Portada, Login/Token Admin, Salón, Pedido Mesero, KDS Cocina, Admin/Rollback y Móvil. |
| **4. Tecnología y Arquitectura** | `18:30 – 23:00` | 4.5 min | Explicar el stack con logos y por qué los 4 microservicios DDD protegen la continuidad del negocio. |
| **5. Calidad, Pruebas y Despliegue** | `23:00 – 25:30` | 2.5 min | Mostrar pruebas automatizadas al 100%, seguridad OWASP y despliegue con Docker / Google AI Studio. |
| **6. Monetización, Objeciones y Cierre** | `25:30 – 30:00` | 4.5 min | Planes SaaS, ROI, propuesta de inversión/piloto, respuestas a objeciones y llamado a la acción final. |

---

## 4. Guión Completo del Video de Demostración (Escena por Escena)

### Escena 1 — Portada Comercial y Guía Deslizable (`10:00 – 11:00` · 1 min)
![Portada MesaLink POS](assets/screenshots/01-portada-mesalink.png)
- **En pantalla:** Navega en `http://localhost:3000/` (o URL Cloud Run), haz clic en un plato de autor y luego desplázate a la **Guía interactiva deslizable** (pasa de la Ficha 01 a la 04 con las flechas).
- **Frase exacta a decir:**
  > *"Esta es la puerta de entrada de MesaLink POS. Desde el primer segundo el equipo ve una interfaz limpia, en español, con acceso visual a la carta y una guía interactiva de 4 fichas para que cualquier empleado sepa cómo ingresar."*

### Escena 2 — Inicio de Sesión Seguro y Token Aprobado por Admin (`11:00 – 13:00` · 2 min)
![Modal de Inicio de Sesión](assets/screenshots/03-modal-login.png)
- **En pantalla:** Abre **Iniciar Sesión**, muestra el botón del ojo para ver la contraseña, cambia a **Token Acceso → 1. Solicitar Token**, envía solicitud para `carlos_m`. En otra pestaña como `admin`, ve a **Personal y Accesos**, haz clic en **Aprobar**, copia el token `MLK-XXXX-XXXX` y canjéalo en la pestaña de `carlos_m`.
- **Frase exacta a decir:**
  > *"La seguridad es obligatoria: nadie entra sin credenciales. Además, si un empleado necesita un acceso temporal, solicita un Token y el Administrador lo aprueba en vivo desde su panel generando un código único válido por 15 minutos."*

### Escena 3 — Salón en Vivo y Toma de Comanda del Mesero (`13:00 – 14:30` · 1.5 min)
![Salón de Mesas](assets/screenshots/04-salon-mesas.png)
![Nuevo Pedido](assets/screenshots/05-nuevo-pedido.png)
- **En pantalla:** Como `carlos_m`, muestra **Portada & Salón** con mesas `Disponible` / `Ocupada`. Entra a **Nuevo Pedido**, abre el selector **Asignar a Mesa**, agrega 2 platos, escribe nota *"Término medio"* y pulsa **Confirmar y Enviar a Cocina**. Regresa al Salón y muestra la mesa en estado **Ocupada**.
- **Frase exacta a decir:**
  > *"Miren qué rápido toma un pedido el mesero: elige la mesa disponible, agrega los platos con notas exactas para cocina y al confirmar, la mesa pasa automáticamente a Ocupada para evitar duplicados."*

### Escena 4 — Monitor KDS de Cocina y Liberación de Mesa (`14:30 – 16:00` · 1.5 min)
![Monitor KDS Cocina](assets/screenshots/06-cocina-kds.png)
- **En pantalla:** Entra como `chef_mateo` en **KDS Cocina**, avanza la comanda de `Pendiente` a `En preparación` y luego a `Listo`. Vuelve al Mesero y marca **Entregado**, mostrando cómo la mesa vuelve automáticamente a `Disponible`.
- **Frase exacta a decir:**
  > *"Al instante aparece en la pantalla KDS de cocina sin papel ni gritos. Cuando cocina marca Listo, el mesero entrega el pedido y la mesa se libera sola para recibir al siguiente cliente."*

### Escena 5 — Panel Administrativo, Tokens y Rollback (`16:00 – 17:30` · 1.5 min)
![Panel Personal y Tokens](assets/screenshots/07-admin-personal-tokens.png)
- **En pantalla:** Como `admin`, recorre **Menú del Restaurante**, **Personal y Accesos** (mostrando la tabla de usuarios y solicitudes de token/recuperación) y **Versionamiento & Git** (creando un snapshot o mostrando el botón de Rollback).
- **Frase exacta a decir:**
  > *"El administrador tiene control total: actualiza precios en segundos, gestiona permisos por rol y cuenta con Snapshots para revertir cualquier error en la carta con un solo clic."*

### Escena 6 — Experiencia Móvil (`17:30 – 18:30` · 1 min)
![Vista Móvil Responsive](assets/screenshots/08-vista-movil.png)
- **En pantalla:** Abre DevTools (`F12`) en modo móvil (`390px`) y despliega **Asignar a Mesa** en **Nuevo Pedido** mostrando que todas las opciones se leen completas sin recortes.
- **Frase exacta a decir:**
  > *"Todo esto funciona igual de fluido en el celular del mesero, sin recortes ni solapamientos, ahorrando miles de pesos en tablets o terminales propietarias."*

---

## 5. Manejo de Objeciones (Preguntas Difíciles y Respuestas)

1. **"Ya usamos cuaderno o un POS instalado, ¿por qué cambiar?"**
   - *Respuesta:* "Con MesaLink no compras servidores ni pierdes días configurando: importamos tu menú en 15 minutos, usas los celulares que ya tienes y desde la primera semana eliminas errores en cocina y aceleras tus mesas."
2. **"¿Qué tan seguros están mis datos y mis ventas?"**
   - *Respuesta:* "Cada contraseña se cifra con `bcrypt`, las sesiones viajan en cookies `HttpOnly` inmunes a XSS, el login bloquea ataques por fuerza bruta (`429`) y los tokens temporales vencen en 15 minutos tras aprobación del Administrador."
3. **"¿Este sistema aguanta si abro otra sede o crecen los pedidos?"**
   - *Respuesta:* "Sí. No es un programa monolítico: está dividido en 4 microservicios independientes (Usuarios, Catálogo, Pedidos y Snapshots) con bases de datos aisladas, listos para escalar en Google Cloud Run o Docker."
4. **"¿Es caro el mantenimiento o qué pasa si alguien daña los precios?"**
   - *Respuesta:* "El mantenimiento es mínimo porque corre en contenedores Docker reproducibles, y si alguien modifica precios por error, el módulo de Snapshots restaura el estado anterior en 1 clic."

---

## 6. Modelo de Monetización, Inversión y Llamado a la Acción

*(Supuestos comerciales B2B validados para restaurantes pequeños y medianos en Colombia/LATAM):*
- **Plan Emprendedor — \$89.000 COP/mes:** 1 sede, hasta 10 mesas, hasta 5 usuarios, Salón + KDS.
- **Plan Restaurante Pro — \$169.000 COP/mes (Recomendado):** Mesas y usuarios ilimitados, aprobación de Tokens Admin, Snapshots & Rollback y soporte prioritario.
- **Plan Multi-Sede — \$299.000 COP/mes:** Múltiples sucursales centralizadas, despliegue dedicado Cloud Run y personalización de marca.

### Propuesta para Inversionistas (Fase Post-MVP)
- **Estado actual:** MVP 100% construido, probado y desplegable (riesgo técnico inicial superado).
- **Hoja de ruta Q1–Q2:** Incorporar 20 restaurantes piloto, integrar **Facturación Electrónica DIAN**, **pagos QR (Nequi/Bancolombia)** y **analítica de inventario/ventas**.

### Llamado a la Acción Final
> *"Los invito hoy a iniciar un **piloto gratuito de 14 días** en su restaurante con su carta real cargada, o a clonar el repositorio y levantarlo en un minuto con `docker compose up --build` para comprobar cada funcionalidad."*
