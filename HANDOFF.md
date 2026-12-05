# HANDOFF: Estado Vivo de Cinema Frontend

Ultima actualizacion: 2026-12-05
Workspace: `E:\universidad\APP_WEB\cinema`
Backend de referencia: `E:\universidad\APP_SPRING_BOOT\sistema` (`api-cinema`)

> Regla clave de mantenimiento: lee este archivo al iniciar cada sesion y **sobrescribelo completo** al terminar cada bloque de trabajo. No lo conviertas en un diario historico acumulativo, porque informacion obsoleta confunde al siguiente agente.

---

## 1. En que tarea estamos hoy

Validacion funcional de punta a punta (E2E) del frontend `Cinema` (`http://localhost:3000`) conectado a `api-cinema` (`http://localhost:8080`), cubriendo flujo completo de cliente (cartelera, funciones, mapa de butacas, reserva, Stripe) y panel administrativo (`/admin/*`).

---

## 2. Que se completo

- **Control de versiones y GitHub**: repositorio inicializado en `main` conectado a `https://github.com/juan-martin2005/cinema.git` (preservando el commit inicial remoto `770422c`), `.gitignore` endurecido para secretos y archivos locales, y codigo organizado en 8 commits atomicos bajo Conventional Commits v1.0.0.
- **Gobernanza y documentacion**: `AGENTS.md`, `.agent/rules/` (arquitectura DDD/Hexagonal, diseno/accesibilidad, contrato `api-cinema`, calidad/pruebas) y `.agent/skills/` (4 skills del proyecto).
- **Base tecnologica y build**: React 19, TypeScript strict (`5.8.3`), Vite 8 (`server.port: 3000`), Tailwind CSS v4 (`@tailwindcss/vite`), React Router v8 (`react-router`), TanStack Query v5, Zustand v5, React Hook Form + Zod v4, Axios, Radix UI (`dialog`, `tabs`, `dropdown-menu`), Phosphor Icons, Vitest + Testing Library + `axe-core` + ESLint (`jsx-a11y`).
- **Arquitectura Clean + Hexagonal + DDD**:
  - `src/shared/`: `AppError`, `PageResult`, `Money` (`PEN`), `LimaDateTime` (`America/Lima`), puertos `HttpClientPort` y `TokenStoragePort`, `AxiosHttpClient` (cola unica de renovacion `refreshToken` ante `401`), `errorNormalizer`, `BrowserTokenStorage`, stores (`themeStore`, `toastStore`) y componentes UI accesibles (`PosterImage`, `ModalDialog`, `DataStateView`, `ThemeToggle`, etc.).
  - `src/modules/`: 8 contextos acotados (`auth`, `users`, `movies`, `cinemas`, `rooms`, `showtimes`, `bookings`, `payments`) conectados via Composition Root (`src/app/di/container.ts`) y `src/app/router/router.tsx`.
- **Diseno claro/oscuro y accesibilidad**: paleta editorial calida sin neones ni guiones largos (`tokens.css`), script anti-flash en `index.html`, contraste WCAG AA/AAA verificado, `:focus-visible`, skip link, landmarks, navegacion por teclado en `SeatMapGrid` y distincion de estados por forma + icono + texto.
- **Ajustes tras prueba en vivo contra `api-cinema`**:
  - `HttpCinemaRepository.search` envia `city: ''` y `name: ''` cuando no hay filtros activos (evita `401` por `NULL` en PostgreSQL JPQL).
  - `HomeCatalogPage` usa `<Select>` con los generos exactos del catalogo para coincidir con `LOWER(m.genre) = LOWER(:genre)`.
  - `PosterImage` agrega fallback editorial accesible si falla la carga de un poster remoto.
- **Verificaciones recientes en verde**:
  - `npm.cmd run typecheck`: 0 errores.
  - `npm.cmd run lint`: 0 errores, 0 advertencias.
  - `npm.cmd run test`: 8 archivos, 15 pruebas aprobadas (incluye `axe-core`).
  - `npm.cmd run build`: compilacion limpia en `dist/`.
  - Comprobacion en vivo: `http://localhost:3000` (`200`), `/api/movies` (`200`), `/api/cinemas/filtered?city=&name=` (`200`), `/api/show-times` (`200`), `/api/cinema-rooms` (`200`), `/api/seats/room/{id}` (`200`), `/api/bookings/showtime/{id}/occupied-seats` (`200`).

---

## 3. Decisiones clave

- **Vite SPA en puerto `3000` (en lugar de Next.js)**: `api-cinema` es una API Spring Boot stateless con JWT Bearer y CORS configurado en `http://localhost:3000`; Vite evita un servidor BFF intermedio innecesario.
- **Marca temporal**: usar **Cinema** con logotipo tipografico en `Fraunces` hasta contar con logotipo definitivo.
- **Filtro `antislop`**: modo `during` activo durante todo el desarrollo; cero neones, cero glow, cero cifras inventadas y cero guiones largos (`\u2013` / `\u2014`).
- **Hidratacion de sesion sin `/me`**: el backend no expone `/api/auth/me`; `jwtDecoder.ts` decodifica de forma segura (UTF-8 Base64URL) los claims firmados por `JwtService` (`sub`, `name`, `lastName`, `roles`, `verified`, `sessionVersion`, `exp`).
- **Capa Anti-Corrupcion (ACL) obligatoria**: todas las asimetrias del backend (`creatAt` -> `createdAt`, `rooms` -> `room`, `rowLetter` vs `row`) se aislan exclusivamente en `infrastructure/`.
- **Reglas de negocio**: moneda `PEN` (`S/`), IGV configurable (`VITE_TAX_RATE=0.18`), zona `America/Lima`, funciones validas de `10:00` a `22:59`, reservas de `1` a `10` asientos con al menos `35` minutos de antelacion.

---

## 4. Que fallo o esta pendiente

- **Funciones demo con fecha pasada**: las 25 funciones de `V1000__demo_catalog.sql` estan fechadas en `2026-08-20` (anteriores a `2026-12-05`). Por ello `GET /api/movies` devuelve `cinemas: []` hasta crear funciones con fecha futura.
- **Stripe Sandbox sin claves locales**: si el backend no tiene `STRIPE_ENABLED=true` y claves de prueba, `POST /api/bookings/{id}/checkout` devuelve `503` (el frontend muestra el aviso sin simular exito).
- **Tamano de bundle**: `vite build` genera `dist/assets/index-*.js` de `~801 kB` (aviso de chunk > 500 kB); falta aplicar code-splitting con `React.lazy` para `/admin/*` si se desea optimizar.

---

## 5. Trampas / intentos descartados

1. **PowerShell `npm` / `npx` bloqueados**: en este Windows falla `npm.ps1` por ExecutionPolicy. Usar siempre `npm.cmd` y `npx.cmd`.
2. **`GET /api/cinemas/filtered` sin parametros**: omitir `city` o `name` pasa `NULL` al `CONCAT('%', :city, '%')` en PostgreSQL y Spring devuelve `401`. **No** enviar `undefined`; enviar siempre `city: ''` y `name: ''`.
3. **Filtro libre por texto en `genre`**: descartado porque `PostgreSqlMovieRepository` usa `LOWER(m.genre) = LOWER(:genre)` (igualdad exacta, no `LIKE`). Usar `<Select>` poblado desde el catalogo.
4. **Versiones `typescript@7` y `eslint@10`**: descartadas por incompatibilidad de `peerDependencies` con `typescript-eslint@8` (`<6.1.0`) y `eslint-plugin-jsx-a11y@6` (`^9`). Mantener `typescript@^5.8.3` y `eslint@^9.39.5`.
5. **Zod v4 `z.coerce.number()` con `zodResolver`**: genera error de tipo `unknown` vs `number` en `tsc -b`. Usar `z.number(...)` junto a `register('campo', { valueAsNumber: true })`.
6. **`setState` sincrono dentro de `useEffect`**: rechazado por `eslint-plugin-react-hooks` v7 (`react-hooks/set-state-in-effect`). Derivar estado inicial o usar `query.state.dataUpdateCount` y ticks de intervalo.
7. **Contratos estrictos (`fail-on-unknown-properties: true`)**:
   - **No** enviar campos extra en ningun JSON.
   - `POST /api/movies/create` y `PUT /api/movies/update/{id}` requieren `movieRequest` como `Blob(..., { type: 'application/json' })` dentro de `FormData`, **sin** fijar manualmente la cabecera `Content-Type`.
   - `POST /api/email/verify-email` y `/resend-code` usan query params (`params`), no JSON body.
   - `PUT /api/cinema-rooms/{id}` solo acepta `{ name }`.
   - `GET /api/formats` exige Bearer token (no usar en vistas publicas; leer desde `CinemaResponseDto.formats`).

---

## 6. Siguiente paso exacto

1. Asegurar que Docker (`postgres`, `redis`, `mailpit`) y `api-cinema` corran en `http://localhost:8080`, y el frontend corra con `npm.cmd run dev` en `http://localhost:3000`.
2. Iniciar sesion en `http://localhost:3000/auth/login` como `admin@example.test` y crear 2 o 3 funciones con fecha futura en `/admin/showtimes` (entre `10:00` y `22:59`) para que aparezcan horarios en `/movies/:id`.
3. Ejecutar prueba E2E manual en tema claro, tema oscuro, teclado (`Tab`/`Enter`/`Escape`) y movil (`375px`): registro + OTP (Mailpit `http://localhost:18025`), seleccion de butacas, creacion de reserva, intento de checkout Stripe (o pago sandbox con Stripe CLI) y cancelacion.
4. (Opcional tras validar E2E) Agregar code-splitting con `React.lazy` en rutas `/admin/*`, reemplazar nombre/logo si el usuario entrega branding final.
5. Al concluir ese bloque, sobrescribir este `HANDOFF.md` y ejecutar `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test` y `npm.cmd run build`.
