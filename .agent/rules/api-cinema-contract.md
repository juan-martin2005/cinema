# Regla: Contrato Estricto con api-cinema

1. **Serializacion estricta (`fail-on-unknown-properties: true`)**:
   - No enviar propiedades extra en cuerpos JSON. Construir payloads exactos desde los mappers.

2. **Particularidades verificadas del backend**:
   - `BookingResponseDto` usa `creatAt`; mapear a `createdAt`.
   - `ShowTimeResponseDto` usa `rooms` (objeto unico); mapear a `room`.
   - `SeatRequestDto` espera `rowLetter`; `SeatResponseDto` devuelve `row`.
   - `OccupiedSeatsResponseDto.occupiedSeatLabels` usa `${row}${number}` (ej. `A1`).
   - `GET /api/formats` requiere autenticacion Bearer; en vistas publicas leer formatos desde `CinemaResponseDto.formats`.
- `GET /api/cinemas/filtered` requiere enviar `city` y `name` como cadena vacia (`""`) cuando no hay filtro, evitando `NULL` en el query JPQL de PostgreSQL.
- `GET /api/movies` compara `genre` por igualdad exacta sin distincion de mayusculas.
   - `POST /api/movies/create` y `PUT /api/movies/update/{id}` usan `multipart/form-data` con parte `file` (<= 5 MB) y parte `movieRequest` como `Blob` (`application/json`), sin fijar manualmente la cabecera `Content-Type`.
   - `POST /api/email/verify-email` y `POST /api/email/resend-code` reciben query params (`email`, `code`).
   - `PUT /api/cinema-rooms/{id}` acepta unicamente `{ name }`.
   - `PATCH /api/user/change-password` revoca sesiones activas; limpiar sesion local tras exito.
   - Los endpoints protegidos de pagos (`/checkout`) pueden devolver `503` si Stripe no esta configurado; nunca simular un pago exitoso.
   - `/payment/success` debe consultar `GET /api/bookings/{id}` para confirmar el estado real procesado por el webhook.
