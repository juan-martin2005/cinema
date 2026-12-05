---
name: frontend-verification
description: Protocolo de verificacion tecnica, accesibilidad y calidad antes de concluir cambios en Cinema.
---

# Skill: Verificacion Integral del Frontend

## Pasos de verificacion en Windows PowerShell

1. Ejecutar verificacion de tipos:
   `npm.cmd run typecheck`
2. Ejecutar linting y reglas `jsx-a11y`:
   `npm.cmd run lint`
3. Ejecutar pruebas unitarias, de mappers, de componentes y de accesibilidad:
   `npm.cmd run test`
4. Ejecutar compilacion de produccion:
   `npm.cmd run build`
5. Comprobar que no existan guiones largos (`\u2014` o `\u2013`) en archivos de codigo o textos de usuario.
6. Comprobar que ningun archivo en `src/**/domain/**` importe librerias de infraestructura o UI (`react`, `axios`, `zustand`, `@tanstack/react-query`).
7. En pruebas visuales o manuales, verificar ambos temas (claro y oscuro), navegacion por teclado (`Tab`, `Enter`, `Space`, `Escape`) y resolucion movil (`375px`) sin desbordamiento horizontal.
