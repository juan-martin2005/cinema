# Regla: Diseno Visual, Tema Claro/Oscuro y Accesibilidad

1. **Estetica y color**:
   - Identidad editorial cinematografica sobria con paleta calida y acento carmesi sala.
   - Prohibido usar colores neones, efectos `glow`, gradientes arcoiris o azul/morado genericos.
   - Todo cambio debe funcionar de forma integra en tema claro y tema oscuro sin romper contraste ni legibilidad.
   - Contraste minimo WCAG AA: 4.5:1 para texto normal, 3:1 para texto grande (>= 18px) y elementos de interfaz/bordes interactivos.

2. **Redaccion y textos**:
   - Prohibido usar guiones largos (`\u2014` o `\u2013`) en cualquier texto, titulo, boton, placeholder o mensaje de error.
   - Textos claros, directos y en espanol natural. Sin cifras inventadas ni testimonios ficticios.

3. **Accesibilidad obligatoria (WCAG 2.2 AA)**:
   - Landmarks semanticos (`header`, `nav`, `main`, `footer`), skip link y un unico `<h1>` por pagina sin saltar niveles.
   - Toda accion usa `<button type="button|submit">`; toda navegacion usa `<a href>` o `<Link to>`. Prohibido usar `div` o `span` clicables.
   - Botones de solo icono requieren `aria-label` y el icono interno `aria-hidden="true"`.
   - Enfoque visible (`:focus-visible`) con contraste >= 3:1 en ambos temas; nunca eliminar `outline` sin reemplazo visible.
   - Cursor `pointer` en todo control interactivo habilitado y `not-allowed` en deshabilitados.
   - Modales sobre Radix Dialog con cierre mediante `Escape` y retorno de foco.
   - Toda vista de datos implementa estados explicitos de carga, vacio y error con opcion de reintento.
   - Diferenciar estados (asientos, pagos, alertas) con forma, borde, icono y texto, nunca solo con color.
   - Respetar `prefers-reduced-motion: reduce` y mantener objetivos tactiles minimos de 44px en movil sin desbordamiento horizontal.
