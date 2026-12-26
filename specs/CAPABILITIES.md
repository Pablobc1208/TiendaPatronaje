# Capacidades

La spec viva: lo que el sistema hace **hoy**, una sección por capacidad. Los ficheros de las épicas son la historia de cómo llegamos aquí; este fichero es la foto actual, para que nadie tenga que repasar todas las épicas para saber cómo funciona algo.

Reglas:

- Solo se actualiza al cerrar una épica (ver `Close` en `docs/METHODOLOGY.md`).
- Describe el comportamiento observable, no la implementación. Enlaza a las US y AC que lo definen en vez de copiarlas.
- Cuando una épica cambia una capacidad existente, reescribe su sección y añade la nueva fuente; no añadas contradicciones al final.

## Capacidades actuales

### Servidor SSR y base de la tienda

- Qué hace: La tienda sirve páginas renderizadas en servidor con HTML en español (`lang="es"`), control de robots para proteger rutas privadas (`/admin`, `/api/`) y una página de error 404 personalizada en español para enlaces inexistentes.
- Definida por: `EPIC1/US1` (AC 1.1, AC 1.4, AC 1.5)
- Último cambio: `EPIC1` (2026-11-19)

### Comprobación de salud y conexión con Supabase

- Qué hace: Expone un endpoint `GET /api/estado` que verifica en tiempo real la conectividad con Supabase devolviendo estado 200 y `supabase.estado = "ok"`, o 503 con el motivo del fallo, gestionando credenciales de forma segura sin exponer claves privadas.
- Definida por: `EPIC1/US2` (AC 2.1, AC 2.2, AC 2.3, AC 2.4, AC 2.5)
- Último cambio: `EPIC1` (2026-11-19)

### Verificación continua de calidad

- Qué hace: El repositorio ejecuta automáticamente en cada PR y push a ramas de integración comprobaciones de tipos TypeScript, linter ESLint, formato Prettier, tests automatizados y compilación de producción.
- Definida por: `EPIC1/US3` (AC 3.1)
- Último cambio: `EPIC1` (2026-11-19)

### Sistema de diseño y guía visual

- Qué hace: Interfaz visual con tokens de diseño unificados (paleta terracota, lino y crema; tipografías Fraunces y DM Sans), componentes base accesibles con áreas táctiles mínimas y diseño responsivo adaptado a dispositivos móviles desde 360 px sin desbordamiento horizontal.
- Definida por: `EPIC1/US4` (AC 4.1, AC 4.2, AC 4.3)
- Último cambio: `EPIC1` (2026-11-19)

### Portada de la tienda

- Qué hace: La ruta `/` muestra un hero tipográfico con la presentación biográfica real de Clemen (sin imágenes de stock), accesos directos a las 5 categorías oficiales (`Flamenca`, `Señora`, `Caballero`, `Complementos`, `Patrones base`) enlazados a `/patrones?categoria=<slug>` y una sección de Novedades con los últimos 4 patrones activos («desde X €», con marcador `"Foto pendiente"` mientras no haya fotos). Se adapta a pantallas móviles de 360 px sin scroll horizontal.
- Definida por: `EPIC2/US2` (AC 2.1, AC 2.2, AC 2.3, AC 2.4)
- Último cambio: `EPIC2` (2026-12-26)

### Catálogo con filtros y ordenación

- Qué hace: La ruta `/patrones` muestra únicamente patrones activos (`activo = true`; los inactivos y los archivos PDF nunca son públicos) con pestañas por categoría (`?categoria=<slug>`), chips de tallas dinámicas obtenidas de los patrones activos (`?talla=<talla>`), ordenación por novedades o precio (`?orden=novedad|precio-asc|precio-desc`) y estado sin resultados con botón `"Quitar filtros"`. Adaptada a pantallas móviles de 360 px sin scroll horizontal.
- Definida por: `EPIC2/US1` (AC 1.1, AC 1.3, AC 1.4), `EPIC2/US3` (AC 3.1, AC 3.2, AC 3.3, AC 3.4, AC 3.5)
- Último cambio: `EPIC2` (2026-12-26)

### Búsqueda de patrones

- Qué hace: El buscador de `/patrones?q=<termino>` consulta en servidor de forma insensible a mayúsculas y acentos en nombre, descripción, tela recomendada y categoría, respetando que solo se devuelvan patrones activos. Permite combinar la búsqueda con categoría, talla y ordenación, aplica `noindex, follow` (en meta y cabecera `X-Robots-Tag`) cuando hay término de búsqueda, y muestra `"No encontramos patrones para «término»"` con enlace a todo el catálogo cuando no hay coincidencias.
- Definida por: `EPIC2/US1` (AC 1.2, AC 1.4), `EPIC2/US4` (AC 4.1, AC 4.2, AC 4.3)
- Último cambio: `EPIC2` (2026-12-26)

### Ficha de producto

- Qué hace: La ruta `/patrones/<slug>` muestra migas de pan (`Inicio > Categoría > Patrón`), `title`/`description`/Open Graph propios del patrón (sin `og:url` absoluta hasta `EPIC8`), marcador `"Foto pendiente"` (la galería con fotos se incorpora en `EPIC7`), selector de talla accesible con radios nativos (o talla única en texto sin selector) que actualiza el precio con `"IVA incluido"`, bloque de compra informativo con el botón `"Añadir al carrito"` deshabilitado (*"Muy pronto podrás comprar aquí"*) hasta `EPIC3`, aviso de entrega en PDF y factura, datos técnicos opcionales (nivel, margen de costura destacado Sí/No, tela recomendada, metraje, hojas A4 y tabla de medidas por talla con desplazamiento horizontal propio; sin enlace a tabla general hasta `EPIC6`) y hasta 4 patrones relacionados activos de la misma categoría. Si el patrón no existe o está inactivo, devuelve código 404 en español con enlace de vuelta al catálogo. Adaptada a 360 px sin scroll horizontal y verificada con teclado.
- Definida por: `EPIC2/US1` (AC 1.4), `EPIC2/US5` (AC 5.1, AC 5.2, AC 5.3, AC 5.4, AC 5.5, AC 5.6, AC 5.7)
- Último cambio: `EPIC2` (2026-12-26)
