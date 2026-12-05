---
name: accessible-ui-component
description: Guia para construir componentes React + Tailwind accesibles en tema claro y oscuro dentro de Cinema.
---

# Skill: Componente UI Accesible

## Checklist obligatorio antes de entregar un componente

1. **Tokens semanticos**:
   - Usar exclusivamente las variables y utilidades de `tokens.css` (`bg-canvas`, `bg-surface`, `text-ink`, `text-muted`, `border-strong`, `bg-accent`, etc.).
   - Verificar que el componente luce legible tanto con la clase `.dark` activa como sin ella.
   - Cero colores neones, cero brillos decorativos y cero guiones largos en el texto.

2. **Semantica y teclado**:
   - Usar `<button>` para acciones y `<Link>` / `<a href>` para navegacion.
   - Asegurar `:focus-visible` visible, `cursor: pointer` en estado habilitado y `cursor: not-allowed` en deshabilitado.
   - Si usa iconos de `@phosphor-icons/react`, marcar el icono con `aria-hidden="true"` y proveer texto visible o `aria-label`.

3. **Formularios y estados**:
   - Cada campo tiene `<label htmlFor>` asociado, `aria-invalid` si hay error y `aria-describedby` apuntando al mensaje de error.
   - Toda vista conectada a datos contempla carga, estado vacio y error recuperable.

4. **Prueba automatizada**:
   - Ejecutar validacion con `axe-core` sobre el renderizado del componente para garantizar 0 violaciones WCAG AA.
