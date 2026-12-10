# Actualización de Diseño y Frontend — MesaLink POS

> **Contexto:** Actualización visual y de sistema de diseño desarrollada en la **clase complementaria de diseño**, enfocada en diseño gráfico profesional, accesibilidad WCAG 2.1 AA, jerarquía visual y experiencia de usuario para sistemas POS de restaurantes, sin alterar la lógica de negocio ni la arquitectura de microservicios.

---

## 1. Resumen de la actualización

Esta versión en la rama `Updates` renueva por completo la capa de presentación del frontend de **MesaLink POS**, dejando atrás el estilo plano original y estableciendo una identidad cromática, tipográfica y dimensional unificada en todas las pantallas (Portada/Login, Salón y Mesas, Nuevo Pedido POS, Cocina KDS, Historial de Pedidos y módulos de Administración).

---

## 2. Nueva identidad cromática y tokens reutilizables

Todos los colores se centralizaron como variables y tokens semánticos en `src/styles/design-tokens.css` (`@theme` de Tailwind CSS v4 + `:root`) y `src/index.css`:

| Color de la paleta | Hex oficial | Rol funcional asignado |
| :--- | :---: | :--- |
| **Naranja vibrante** | `#E85D04` | Acento principal, gradientes hero, bordes activos, líneas de movimiento del logotipo y elementos destacados. Ajustado a **`#C44D03`** en botones primarios y texto normal para cumplir WCAG 2.1 AA. |
| **Granate oscuro** | `#45031C` | Títulos, texto principal, contenedor de icono de aplicación y profundidad en cabeceras/gradientes. |
| **Rosa pastel claro** | `#FDBFF2` | Suavizado de superficies y fondos: lienzo global (`#FDF8FC`), superficies suaves (`#FCEBF9`), bordes (`#E8CBE3`) y destellos sobre fondos oscuros. |
| **Burdeos profundo** | `#83043D` | Acciones secundarias, encabezados de sección, badges de estado/administración y alertas de peligro. |
| **Azul eléctrico** | `#3819F7` | Enlaces interactivos, estado activo en cocina KDS (*En preparación*) y foco de teclado global visible (`:focus-visible`). |

### Verificación de contraste (WCAG 2.1 AA)
- **`#C44D03` (ajuste familia naranja) sobre `#FFFFFF`:** `4.76:1` (Cumple AA en texto normal y botones primarios).
- **`#C44D03` sobre `#FDF8FC` (canvas):** `4.54:1` (Cumple AA).
- **`#E85D04` sobre `#45031C` (granate oscuro):** `4.68:1` (Cumple AA).
- **`#45031C` sobre `#FFFFFF` / `#FDF8FC` / `#FDBFF2`:** `16.37:1` / `15.60:1` / `10.84:1` (Cumple AAA).
- **`#83043D` sobre `#FFFFFF` / `#FDBFF2`:** `10.24:1` / `6.79:1` (Cumple AA+ / AAA).
- **`#3819F7` sobre `#FFFFFF` / `#EFECFF` / `#FDBFF2`:** `7.92:1` / `6.83:1` / `5.25:1` (Cumple AA / AAA).

---

## 3. Mejoras de diseño gráfico y frontend

1. **Nuevo logotipo vectorial de MesaLink:**
   - Implementado en `src/components/ui/BrandLogo.tsx` y como favicon en `public/assets/mesalink-emblem.svg`.
   - Incluye el contenedor cuadrado redondeado granate (`#45031C`), campana de servicio con destello rosa pálido y base naranja, recibo dentado rosa con líneas de comanda, cadena de eslabones naranja/burdeos y líneas de movimiento naranjas, acompañado por la tipografía redondeada (`Nunito` + `Plus Jakarta Sans`).
2. **Portada dinámica y elementos ilustrativos (`LoginView.tsx`, `TablesFloorView.tsx`, `CulinaryDecor.tsx`):**
   - Fondo degradado granate-burdeos-naranja enriquecido con trazos vectoriales ilustrativos de pedidos, campana de servicio, curvas de flujo salón-cocina y destellos sutiles.
   - Vitrina de platos (`FoodPlateShowcase.tsx`) dispuesta en **arco dinámico escalonado** con sombras multicapa, halo rosa pastel en la categoría activa y separación vertical garantizada respecto a la cabecera y el panel de acciones.
   - Panel glassmorphic (`.ml-glass-panel`) para equilibrar la composición junto al titular principal.
3. **Estética dimensional en todo el aplicativo:**
   - Tarjetas elevadas (`.ml-card`, `.ml-card-interactive`) con brillo superior y sombras cálidas en tono granate/burdeos.
   - Encabezados de página estructurados (`PageHeader.tsx`) con acento lateral degradado.
   - Tarjetas de mesas (`TableCard.tsx`) y tickets KDS (`KitchenKDSView.tsx`) con franjas superiores semánticas de estado y separadores punteados tipo comanda.
   - Panel de comanda en vivo (`NewOrderView.tsx`) con cabecera en degradado de marca y tablas administrativas elevadas (`.ml-table-shell`).

---

## 4. Cómo clonar y ejecutar esta rama fácilmente

### Opción A — Docker Compose (Recomendada, sin instalar XAMPP ni MySQL)

Requisitos: tener **Docker Desktop** abierto.

```bash
git clone -b Updates https://github.com/LuisTombe/Gourmet-Bistro.git
cd Gourmet-Bistro
docker compose up -d --build
```

Una vez levantados los contenedores, abre en tu navegador:
- **Aplicación completa (Frontend + Microservicios):** `http://localhost:3000`

### Opción B — Desarrollo local (Frontend Vite + Microservicios en Docker)

```bash
git clone -b Updates https://github.com/LuisTombe/Gourmet-Bistro.git
cd Gourmet-Bistro
npm install
docker compose up -d --build mariadb db-init ms-usuarios ms-catalogo ms-pedidos ms-snapshots
npm run dev:frontend
```

### Credenciales iniciales (sembradas automáticamente)
- **Administrador:** usuario `admin` / contraseña `AdminPass2026!`
- **Mesero:** usuario `carlos_m`
- **Cocinero:** usuario `chef_mateo`
