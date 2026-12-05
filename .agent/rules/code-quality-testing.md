# Regla: Calidad de Codigo y Pruebas

1. **Codigo limpio**:
   - Funciones pequenas y de responsabilidad unica; retornos tempranos en lugar de anidamiento profundo.
   - Evitar duplicacion extrayendo helpers o componentes reutilizables dentro del mismo contexto o `shared/`.
   - No usar `any` ni supresiones injustificadas de ESLint/TypeScript.
   - No introducir dependencias deprecadas.

2. **Pruebas y verificacion**:
   - Cada regla de dominio, mapper anti-corrupcion y caso de uso critico debe contar con pruebas unitarias en Vitest.
   - Los componentes interactivos complejos (mapa de butacas, selector de tema, formularios) deben verificarse con Testing Library y `axe-core`.
   - En PowerShell de Windows ejecutar siempre `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test` y `npm.cmd run build` antes de dar una tarea por terminada.
