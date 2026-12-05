---
name: api-contract-sync
description: Procedimiento para verificar o actualizar contratos HTTP frente al backend Spring Boot api-cinema.
---

# Skill: Sincronizacion de Contrato con api-cinema

## Procedimiento

1. Revisar el controlador y DTO correspondiente en `E:\universidad\APP_SPRING_BOOT\sistema` (`*Controller.java`, `dto/*.java`, `SecurityConfig.java`).
2. Comprobar que el metodo HTTP, ruta, query params, permisos (`permitAll`, `isAuthenticated`, `ADMIN`) y nombres de campos coincidan exactamente.
3. Recordar que `fail-on-unknown-properties` esta habilitado: no enviar campos extra en los JSON.
4. Si el backend tiene nombres asimetricos (`creatAt`, `rooms`, `rowLetter`), actualizar el DTO y el mapper anti-corrupcion en `infrastructure/`, manteniendo limpio el modelo en `domain/`.
5. Actualizar o anadir pruebas unitarias del mapper para evitar regresiones.
