# Registro de cambios

Una entrada con fecha por épica cerrada, la más reciente primero. Se escribe durante `Close`.

## [Sin publicar]

- (nada todavía)

## EPIC2 - Catálogo (2026-12-26)

- Esquema de catálogo en Supabase (`categorias`, `productos`, `variantes_producto`, `archivos_variante`), búsqueda insensible a mayúsculas y acentos con `unaccent` (`buscar_patrones` con `SECURITY INVOKER`), RLS de solo lectura solo para productos activos, `archivos_variante` sin acceso público y seed idempotente con 5 categorías oficiales y 8 patrones reales.
- Portada en `/` con hero biográfico tipográfico de Clemen, accesos directos a las 5 categorías y sección de Novedades con los últimos 4 patrones activos (`TarjetaProducto`).
- Catálogo en `/patrones` con pestañas de categorías, chips dinámicos de tallas reales, ordenación por novedad o precio, buscador `?q=` con `noindex, follow` (en meta y `X-Robots-Tag`) y estados vacíos con enlaces de restablecimiento.
- Ficha detallada en `/patrones/<slug>` con migas de pan, metadatos SEO/Open Graph (sin `og:url` absoluta hasta EPIC8), marcador `"Foto pendiente"` (galería aplazada a EPIC7), selector de tallas accesible con radios nativos y navegación por teclado, precio con `"IVA incluido"`, botón `"Añadir al carrito"` deshabilitado hasta EPIC3, datos técnicos y tabla de medidas responsive opcionales, hasta 4 patrones relacionados y página 404 en español para patrones inexistentes o inactivos.
- Comprobación responsive en móvil a 360 px en portada, catálogo y ficha (incluida navegación con teclado).

## EPIC1 - Base técnica (2026-11-19)

- Proyecto base con React Router v8 y renderizado en servidor (SSR) sobre Node y Cloudflare Workers.
- Conexión e integración con Supabase mediante cookies de sesión y endpoint público de salud `GET /api/estado`.
- Pipeline de integración continua en GitHub Actions con verificación de tipos TypeScript, ESLint, Prettier, Vitest y compilación.
- Sistema de diseño y tokens de Tailwind CSS v4 implementados con la paleta cálida aprobada (crema, lino, tinta y terracota) y tipografías Fraunces y DM Sans.
- Página de inicio provisional adaptada para pantallas móviles (360 px), componente `ErrorBoundary` con 404 en español y configuración de `robots.txt` para excluir `/admin` y `/api/`.

## EPIC0 - Fundación (2026-11-19)

- Specs del proyecto (`specs/SPECS.md`) definidas con las respuestas del PM.
- Arquitectura documentada (`docs/ARCHITECTURE.md`): stack, estructura, tests y prácticas de desarrollo.
- Roadmap inicial (`docs/ROADMAP.md`) con 8 épicas y backlog.
- Constitución de los agentes (`AGENTS.md`) con idioma, reglas del proyecto y flujo de trabajo.
