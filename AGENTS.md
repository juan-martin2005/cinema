# Instrucciones del Proyecto Cinema Frontend

## Descripcion general

Aplicacion web frontend en **React 19, TypeScript (modo estricto), Vite y Tailwind CSS v4** para consumir la API REST `api-cinema` (`E:\universidad\APP_SPRING_BOOT\sistema`).

## Stack tecnologico autorizado

- UI y estilos: React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `@phosphor-icons/react`, primitivas accesibles `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-dropdown-menu`.
- Enrutamiento: `react-router` (paquete unificado, no usar `react-router-dom`).
- Estado de servidor: `@tanstack/react-query` v5.
- Estado de cliente: `zustand` v5.
- Formularios y validacion: `react-hook-form`, `zod`, `@hookform/resolvers`.
- Red: `axios` encapsulado tras `HttpClientPort`.
- Pruebas y calidad: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `axe-core`, ESLint con `eslint-plugin-jsx-a11y`.

No introducir librerias deprecadas ni librerias nuevas si las instaladas cubren el requerimiento.

## Arquitectura (Clean Architecture + Hexagonal + DDD)

Organizacion por contextos acotados dentro de `src/modules/<contexto>/` y nucleo compartido en `src/shared/`:

- `domain/`: Entidades, Value Objects (`Money`, `LimaDateTime`), reglas de negocio puras, errores tipados (`AppError`) y puertos (`*Port.ts`). Prohibido importar `react`, `axios`, `zustand` o `@tanstack/react-query`.
- `application/`: Casos de uso (`*UseCase.ts`) que solo dependen de `domain/` y reciben puertos por constructor.
- `infrastructure/`: DTOs estrictos del backend, mappers anti-corrupcion y adaptadores HTTP/Storage.
- `presentation/`: Paginas, componentes, hooks y stores conectados via Composition Root (`src/app/di/container.ts`).

## Reglas de diseno, contraste y redaccion

- Tema claro y tema oscuro completos, sin parpadeo al cargar, persistidos en `localStorage` y sincronizados con `prefers-color-scheme`.
- Sin colores neones, sin brillos decorativos (`glow`), sin gradientes genericos azul/morado y sin glassmorphism excesivo.
- Contraste minimo WCAG AA en ambos temas (4.5:1 texto normal, 3:1 texto grande y bordes/controles interactivos).
- Prohibido usar guiones largos (`em dash` o `en dash`) en titulos, textos, etiquetas, mensajes o documentacion. Usar coma, punto, dos puntos o parentesis.
- Accesibilidad WCAG 2.2 AA: landmarks semanticos, skip link, un `<h1>` por vista, `:focus-visible` visible en ambos temas, `cursor: pointer` en controles habilitados, estados completos (`loading`, `empty`, `error`) y soporte para `prefers-reduced-motion: reduce`.
- No inventar estadisticas, testimonios ni contadores ficticios. Todo dato mostrado proviene de la API.

## Contrato con `api-cinema`

- Puerto local de desarrollo: `http://localhost:3000` (requerido por CORS, OAuth2 callback y Stripe return URLs).
- `fail-on-unknown-properties: true` en Jackson: enviar exactamente los campos del DTO backend.
- Zona horaria: `America/Lima`. Moneda: `PEN` (`S/`).
- Rutas obligatorias de retorno: `/auth/callback`, `/payment/success`, `/payment/cancel`.

## Comandos de verificacion (Windows PowerShell)

Usar `npm.cmd` y `npx.cmd` en Windows PowerShell:

- Desarrollo: `npm.cmd run dev`
- Verificacion de tipos: `npm.cmd run typecheck`
- Linting y accesibilidad: `npm.cmd run lint`
- Pruebas unitarias y componentes: `npm.cmd run test`
- Compilacion de produccion: `npm.cmd run build`

## Reglas y skills del repositorio

Consultar `.agent/rules/` y `.agent/skills/` antes de agregar modulos, componentes UI o cambiar contratos con la API.

## Contexto activo (HANDOFF.md)

Leer `HANDOFF.md` al iniciar cada sesion de trabajo para conocer el estado vivo, decisiones vigentes y trampas conocidas. Al terminar cada bloque de trabajo, sobrescribir `HANDOFF.md` completo (sin acumular historial) con el estado actualizado y el siguiente paso exacto.
