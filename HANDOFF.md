# HANDOFF - Cinema Frontend

## Estado actual (verificado)

- Contexto: `E:\universidad\APP_WEB\cinema` (React 19 + TypeScript + Vite + Tailwind CSS v4) conectado a `api-cinema` (`http://localhost:8080`, Vite en `http://localhost:3000`).
- Cambios recientes en creacion y visualizacion de salas y butacas (`src/modules/rooms/`):
  1. `AdminRoomsPage.tsx` (`src/modules/rooms/presentation/pages/admin/AdminRoomsPage.tsx`):
     - Dimensiones iniciales y minimas actualizadas a `MIN_ROWS = 9` filas y `MIN_COLS = 11` columnas (rango `9 a 20` filas y `11 a 20` columnas), validadas con Zod en `createRoomSchema` y aplicadas en `buildGridSeats`, `defaultValues` y `openCreate()`.
     - Modales de creacion (`Nueva sala`) y visualizacion (`Ver mapa`) ampliados a `max-w-4xl`.
  2. `RoomSeatLayoutEditor.tsx` (`src/modules/rooms/presentation/components/RoomSeatLayoutEditor.tsx`):
     - Editor interactivo con soporte de clic sostenido y arrastre (`onPointerDown` + `onPointerEnter` + `onPointerMove` tactil y cierre seguro en `window` `pointerup`/`pointercancel`/`blur`): arrastrar desde butaca activa quita asientos y arrastrar desde espacio vacio los restaura; clic simple y teclado (`Enter`/`Space`) mantienen alternancia individual sin doble disparo.
     - Incluye barra `Pantalla` (`data-testid="editor-screen-bar"`) dentro del bloque de columnas para autoajustar su ancho al numero de columnas (`11` a `20`).
  3. `SeatMapGrid.tsx` (`src/modules/rooms/presentation/components/SeatMapGrid.tsx`):
     - Barra `Pantalla` (`data-testid="room-screen-bar"`) movida dentro del contenedor `m-auto inline-flex flex-col` de `overflow-x-auto` con `px-8`, por lo que su ancho se autoajusta al ancho real de las columnas de cualquier sala creada (tanto en `Ver mapa` como en reserva de asientos) y hace scroll conjunto sin recortarse.

## Verificacion ejecutada

- Busqueda de guiones largos/medianos en `src` y `public`: 0 coincidencias.
- `npm.cmd run typecheck`: OK.
- `npm.cmd run lint`: OK.
- `npm.cmd run test`: 16 archivos, 24 pruebas aprobadas (incluidas `RoomSeatLayoutEditor.test.tsx` y `SeatMapGrid.test.tsx`).
- `npm.cmd run build`: OK.
- Prueba en navegador headless sobre `http://localhost:3000/admin/rooms`:
  - `Nueva sala` inicia en `9` filas x `11` columnas (`Total butacas: 99`); `8` filas y `10` columnas disparan errores de minimo.
  - Arrastre quita `A1`..`A4` (`95`) y restaura `A1`..`A2` (`97`).
  - Barra `Pantalla` en creacion: `412px == 412px` para `11` columnas y `602px == 602px` para `16` columnas.
  - Barra `Pantalla` en `Ver mapa` (`Sala Ejemplo`): `712px == 712px` coincidiendo con las columnas reales.

## Decisiones y restricciones vigentes

- Todos los cambios actuales permanecen locales sin `git commit` ni `git push`.
- No modificar el backend (`E:\universidad\APP_SPRING_BOOT\sistema`).
- Prohibido usar guiones largos o medianos en UI, codigo o documentacion.

## Siguiente paso exacto

- Revisar el editor de salas y `Ver mapa` en `/admin/rooms` y confirmar cuando realizar `git commit` y `git push`.
