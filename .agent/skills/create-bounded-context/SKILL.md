---
name: create-bounded-context
description: Guia para crear o ampliar un contexto acotado siguiendo Clean Architecture, Hexagonal y DDD en Cinema.
---

# Skill: Crear Contexto Acotado (DDD + Hexagonal)

## Pasos obligatorios

1. **Definir el dominio (`src/modules/<contexto>/domain/`)**:
   - Crear entidades y tipos de dominio puros en `entities/`.
   - Definir Value Objects o reglas puras en `rules/` si hay invariantes de negocio.
   - Declarar interfaces de repositorio o pasarela en `ports/<Nombre>Port.ts`.
   - Verificar cero imports de librerias externas (React, Axios, Zustand, React Query).

2. **Implementar casos de uso (`src/modules/<contexto>/application/`)**:
   - Un archivo por caso de uso (`<Accion><Entidad>UseCase.ts`).
   - Recibir puertos por constructor y validar precondiciones de negocio.

3. **Implementar adaptadores y ACL (`src/modules/<contexto>/infrastructure/`)**:
   - Definir DTOs exactos del backend en `dto/`.
   - Crear mappers anti-corrupcion en `mappers/` para traducir entre DTO y modelo de dominio.
   - Implementar los puertos usando `HttpClientPort` en `Http<Nombre>Repository.ts`.

4. **Registrar en Composition Root (`src/app/di/container.ts`)**:
   - Instanciar repositorio y casos de uso y exportarlos en el contenedor.

5. **Construir capa de presentacion (`src/modules/<contexto>/presentation/`)**:
   - Hooks de React Query / formularios Zod en `hooks/`.
   - Componentes y paginas accesibles en `components/` y `pages/`.

6. **Pruebas**:
   - Agregar pruebas unitarias para reglas, mappers y casos de uso.
