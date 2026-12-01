# Gourmet Bistro POS - Sistema de Gestión Gastronómica & KDS (SENA)

Sistema Full-Stack de gestión de menú, mesas, pedidos y cocina (KDS) para restaurantes pequeños, desarrollado siguiendo la especificación formal del documento SRS versión 3 (SENA - Tecnólogo en Análisis y Desarrollo de Software).

---

## 🚀 Arquitectura y Stack Tecnológica

El sistema implementa una arquitectura desacoplada basada en microservicios, seguridad con cookies HttpOnly y persistencia relacional estricta:

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React, Framer Motion y efecto ambiental `AmbientTwinkle`.
- **Backend (4 Microservicios independientes bajo DDD + Arquitectura Hexagonal en Node.js + Express):**
  - **`ms-usuarios` (Puerto 4001):** Autenticación con bcrypt (`BcryptPasswordHasher`), sesiones revocables en MySQL, cookies HttpOnly y gestión de personal (`/api/auth/*`, `/api/usuarios/*`).
  - **`ms-catalogo` (Puerto 4002):** Catálogo de productos (`Product`) y gestión de mesas (`Table`) con verificación de disponibilidad derivada vía `HttpOrdersGateway` (`/api/productos/*`, `/api/mesas/*`).
  - **`ms-pedidos` (Puerto 4003):** *Aggregate Root* `Order` + *Value Object* `Money`, transacciones SQL atómicas (Batch INSERT), máquina de estados KDS (`Pendiente` → `En preparación` → `Listo` → `Entregado`) y candados de integridad (`/api/pedidos/*`).
  - **`ms-snapshots` (Puerto 4004):** Bounded Context de auditoría y versionamiento Git con exportación/restauración distribuida vía `HttpClusterStateGateway` (`/api/snapshots/*`, `/api/versionamiento/git`).
  - Cada microservicio separa estrictamente sus capas internas: `domain/`, `application/`, `infrastructure/`, `interfaces/http/` y `server.mjs` (*Composition Root*).
- **Base de Datos (MySQL / MariaDB en XAMPP):**
  - Instancia compartida dividida en 3 bases de datos lógicas con aislamiento de usuarios SQL:
    - `restaurante_usuarios` (usuario `gb_usuarios`)
    - `restaurante_catalogo` (usuario `gb_catalogo`)
    - `restaurante_pedidos` (usuario `gb_pedidos`)
- **Control de Versiones & Rollback (Fase 1 / Admin):** Módulo en panel administrativo para supervisar ramas Git, commits, generar snapshots de estado y ejecutar rollback seguro ante errores.

---

## 📁 Estructura del Repositorio

```plaintext
Gourmet-Bistro/
├── docs/                     # Documentación técnica, diseño y trazabilidad (SRS Kit)
│   ├── 01_DIAGNOSTICO_BRECHAS.md
│   ├── 02_CATALOGO_HERRAMIENTAS.md
│   ├── 03_PATRONES_DISENO.md
│   ├── 04_CONTRATOS_API.md
│   ├── 05_TRAZABILIDAD_RF.md
│   ├── 06_GUIA_ANTIGRAVITY.md
│   └── 07_PRUEBAS_Y_ACEPTACION.md
├── backend/                  # Servicios de backend y bases de datos
│   ├── package.json          # Dependencias (bcryptjs, express, mysql2, zod, dotenv)
│   ├── .env.example          # Plantilla de variables de entorno de servicios
│   ├── sql/                  # Scripts DDL de las 3 bases de datos
│   │   ├── 001_usuarios.sql
│   │   ├── 002_catalogo.sql
│   │   └── 003_pedidos.sql
│   ├── services/
│   │   ├── shared/           # Utilidades técnicas transversales (infra.mjs)
│   │   ├── ms-usuarios/      # Microservicio DDD + Hexagonal de Identidad y Roles (Puerto 4001)
│   │   ├── ms-catalogo/      # Microservicio DDD + Hexagonal de Catálogo y Mesas (Puerto 4002)
│   │   ├── ms-pedidos/       # Microservicio DDD + Hexagonal de Pedidos y Cocina KDS (Puerto 4003)
│   │   └── ms-snapshots/     # Microservicio DDD + Hexagonal de Auditoría y Snapshots (Puerto 4004)
│   └── tests/
│       ├── domain.test.mjs   # Pruebas unitarias DDD PU-01 a PU-06
│       ├── e2e.test.js       # Pruebas E2E del clúster de microservicios
│       └── sprint3-integration.test.js
├── src/                      # Código fuente del Frontend React
│   ├── components/           # Componentes (Navbar, LoginView, AmbientTwinkle, StatusBadge, etc.)
│   ├── context/              # RestaurantContext integrado con apiClient.ts
│   ├── domain/               # Reglas de negocio del frontend
│   ├── services/             # apiClient.ts (adaptador HTTP con cookies HttpOnly)
│   ├── types/                # Definiciones TypeScript
│   └── views/                # Vistas por rol (Mesas, Nuevo Pedido, Cocina KDS, Menú, Usuarios, Versionamiento)
├── vite.config.ts            # Configuración de Vite con reverse proxy a los 3 microservicios
└── package.json              # Orquestación global del proyecto
```

---

## ⚙️ Puesta en Marcha Rápida (Para Clonar y Probar en Local)

### 1. Requisitos Previos
- **Node.js 18+** instalado.
- **XAMPP** instalado con el módulo **MySQL** encendido (puerto `3306`).

### 2. Clonar e Inicializar en 2 Comandos
```powershell
git clone https://github.com/LuisTombe/Gourmet-Bistro.git
cd Gourmet-Bistro
npm run setup
```
`npm run setup` instala dependencias (raíz y `backend/`), genera `backend/.env`, crea automáticamente las 3 bases de datos y los usuarios de mínimo privilegio en XAMPP, y carga el catálogo y cuentas de prueba.

### 3. Cuentas de Acceso Preconfiguradas
- **Administrador:** Usuario `admin` | Contraseña definida en `backend/.env` (`ADMIN_PASSWORD`, por defecto `AdminPass2026!`)
- **Mesero:** `carlos_m`
- **Cocinero:** `chef_mateo`

---

## 🏃‍♂️ Ejecución del Sistema

### Modo Completo (Servicios + Frontend en Paralelo):
```powershell
npm run dev
```
*(Inicia los tres microservicios en los puertos 4001, 4002 y 4003, y el frontend de Vite en el puerto 3000 con proxy transparente a `/api/*`)*.

### O ejecutar de forma independiente:
- **Microservicios Backend:**
  ```powershell
  npm run services
  ```
- **Frontend React:**
  ```powershell
  npm run dev:frontend
  ```

---

## 🧪 Pruebas Automatizadas

- **Pruebas Unitarias del SRS Kit (PU-01 a PU-05):**
  ```powershell
  npm run test:services
  ```
- **Comprobación Sintáctica de los 3 Microservicios:**
  ```powershell
  npm run check:services
  ```
- **Pruebas de Reglas de Negocio en Frontend:**
  ```powershell
  npm test
  ```
- **Compilación de Producción:**
  ```powershell
  npm run build
  ```
