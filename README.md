# Cinema Frontend

Aplicacion web frontend (SPA) para la gestion y reserva de entradas de cine, construida con **React 19, TypeScript en modo estricto, Vite 8 y Tailwind CSS v4** para consumir la API REST `api-cinema` (Spring Boot).

---

## Funcionalidades principales

### Experiencia de cliente
- **Cartelera y detalle de peliculas**: listado con filtro por genero, ficha completa, poster con respaldo accesible y horarios agrupados por cine y formato.
- **Directorio de cines**: consulta de sedes con busqueda por ciudad y nombre, formatos disponibles y detalle de ubicacion.
- **Mapa interactivo de butacas**: seleccion accesible por teclado en cuadricula (`SeatMapGrid`), distincion de estados por forma, icono y texto, y validacion de reglas de reserva.
- **Reservas y pagos**: creacion de reserva, temporizador de vencimiento de 15 minutos, historial de reservas, detalle, cancelacion y pago mediante Stripe Checkout (`/payment/success`, `/payment/cancel`).
- **Autenticacion y seguridad de cuenta**: inicio de sesion, registro, verificacion de correo por OTP, flujo OAuth2 (`/auth/callback`), renovacion de `refreshToken` y cambio de contrasena.

### Panel administrativo (`/admin`)
- Panel resumen (`/admin`) con accesos directos a la operacion.
- Gestion de **peliculas** (alta y edicion con carga multipart de poster), **cines**, **formatos de proyeccion**, **salas y distribucion de butacas**, **funciones**, **reservas** y **usuarios**.

### Diseno y accesibilidad
- Tema **claro y oscuro** completo, persistido en `localStorage` y sincronizado con `prefers-color-scheme` sin parpadeo inicial.
- Cumplimiento **WCAG 2.2 AA**: landmarks semanticos, skip link, `:focus-visible` visible en ambos temas, soporte para `prefers-reduced-motion: reduce`, estados completos (`loading`, `empty`, `error`) y verificaciones automatizadas con `axe-core` y `eslint-plugin-jsx-a11y`.

---

## Stack tecnologico

- **UI y estilos**: React 19, TypeScript 5.8 (`strict`), Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `@phosphor-icons/react`, `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-dropdown-menu`.
- **Enrutamiento y estado**: `react-router` v8, `@tanstack/react-query` v5, `zustand` v5.
- **Formularios, validacion y red**: `react-hook-form`, `zod` v4, `@hookform/resolvers`, `axios` encapsulado detras de `HttpClientPort`.
- **Pruebas y calidad**: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `axe-core`, ESLint 9 con `eslint-plugin-jsx-a11y`.

---

## Arquitectura

El proyecto aplica **Clean Architecture + Hexagonal + DDD**, organizado por contextos acotados y un nucleo compartido:

```text
src/
├── app/
│   ├── di/container.ts         # Composition Root e inyeccion de dependencias
│   ├── providers/              # TanStack Query y error boundaries
│   └── router/                 # Arbol de rutas y guardas por autenticacion/rol
├── modules/
│   ├── auth/                   # Autenticacion, OTP, OAuth2 y store de sesion
│   ├── users/                  # Perfil, seguridad de cuenta y admin de usuarios
│   ├── movies/                 # Cartelera, detalle y administracion de peliculas
│   ├── cinemas/                # Cines y formatos de proyeccion
│   ├── rooms/                  # Salas, mapa de butacas (SeatMapGrid) y admin
│   ├── showtimes/              # Funciones y reglas de horarios
│   ├── bookings/               # Reservas, validaciones y temporizador
│   └── payments/               # Checkout con Stripe y vistas de retorno
└── shared/
    ├── domain/                 # Money, LimaDateTime, AppError, PageResult y puertos
    ├── infrastructure/         # AxiosHttpClient, errorNormalizer y BrowserTokenStorage
    └── presentation/           # Componentes UI accesibles, layouts, hooks, stores y tokens
```

Cada contexto acotado separa `domain/`, `application/`, `infrastructure/` y `presentation/`:
- `domain/` no importa `react`, `axios`, `zustand` ni `@tanstack/react-query`.
- Las asimetrias de DTOs del backend se aislan en la capa anti-corrupcion dentro de `infrastructure/`.

---

## Requisitos previos y configuracion

- **Node.js** compatible con Vite 8 y npm.
- Backend **`api-cinema`** ejecutandose en `http://localhost:8080`.

1. Crea el archivo `.env` en la raiz del proyecto tomando como base `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_TAX_RATE=0.18
```

2. Consideraciones de entorno:
   - El servidor de desarrollo usa el puerto fijo **`http://localhost:3000`** (`strictPort: true` en `vite.config.ts`), requerido por CORS, OAuth2 callback y las URLs de retorno de Stripe en `api-cinema`.
   - Moneda configurada: **`PEN`** (`S/`).
   - Zona horaria configurada: **`America/Lima`**.

---

## Instalacion y comandos

```powershell
npm install
```

| Comando | Descripcion |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en `http://localhost:3000` |
| `npm run typecheck` | Ejecuta la verificacion estricta de TypeScript (`tsc --noEmit`) |
| `npm run lint` | Ejecuta ESLint con reglas de TypeScript, React Hooks y `jsx-a11y` |
| `npm run test` | Ejecuta la suite de pruebas en Vitest (`vitest run`) |
| `npm run test:watch` | Ejecuta Vitest en modo observacion |
| `npm run build` | Compila tipos y genera el bundle de produccion en `dist/` |
| `npm run preview` | Previsualiza el build de produccion en el puerto `3000` |

> **Nota para Windows PowerShell**: si la politica de ejecucion bloquea `npm.ps1`, utiliza `npm.cmd` (por ejemplo, `npm.cmd run dev`, `npm.cmd run test`, `npm.cmd run build`).

---

## Rutas principales

| Acceso | Rutas |
| :--- | :--- |
| **Publicas** | `/`, `/movies/:id`, `/cinemas`, `/showtimes/:showTimeId/seats`, `/auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/callback` |
| **Autenticadas** | `/bookings`, `/bookings/:id`, `/payment/success`, `/payment/cancel`, `/account/security` |
| **Administracion (`ROLE_ADMIN`)** | `/admin`, `/admin/movies`, `/admin/cinemas`, `/admin/formats`, `/admin/rooms`, `/admin/showtimes`, `/admin/bookings`, `/admin/users` |

---

## Reglas de negocio destacadas

- **Moneda e impuestos**: montos expresados en soles peruanos (`PEN`, `S/`) con IGV configurable mediante `VITE_TAX_RATE` (`0.18` por defecto).
- **Zona horaria**: todas las fechas y horas de funciones y reservas se interpretan en `America/Lima`.
- **Ventana de funciones**: horarios validos entre `10:00` y `22:59`.
- **Limites de reserva**: seleccion de `1` a `10` asientos por reserva, con al menos `35` minutos de antelacion respecto al inicio de la funcion.
