# Regla: Arquitectura Limpia, Hexagonal y DDD

1. **Separacion estricta de capas por contexto acotado** (`auth`, `movies`, `cinemas`, `rooms`, `showtimes`, `bookings`, `payments`, `users`):
   - `domain/`: Cero dependencias de React, navegador (`window`, `localStorage`), Axios, TanStack Query o Zustand. Contiene entidades inmutables, Value Objects, errores de dominio, reglas puras y puertos (`interface`).
   - `application/`: Casos de uso puros con un metodo principal `execute(...)`. Solo importan de `domain/` y `shared/domain/`.
   - `infrastructure/`: Adaptadores que implementan los puertos de `domain/`, DTOs estrictos del backend y mappers anti-corrupcion (`*Mapper.ts`).
   - `presentation/`: Componentes React, paginas, hooks de React Query/formularios y stores de estado UI. Nunca llaman directamente a `axios` ni `fetch`.

2. **Capa Anti-Corrupcion (ACL)**:
   - Toda asimetria o errata de nombres en DTOs del backend (`creatAt` -> `createdAt`, `rooms` -> `room`, `rowLetter` -> `row`) se resuelve exclusivamente en los mappers de `infrastructure/`.

3. **Composition Root**:
   - Todas las dependencias entre casos de uso y adaptadores se instancian en `src/app/di/container.ts`.
