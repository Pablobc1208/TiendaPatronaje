# Revisiones de EPIC2

## US1 - Revisión 1 (2026-11-21)

**Veredicto:** APPROVED

### Tests
- `npm test`: 7 suites pasadas, 31 tests pasados (100%).
  - `app/lib/catalogo.servidor.test.ts`: 12 tests unitarios cubriendo exclusión de inactivos, filtrado por categoría y talla, ordenación por novedad y precio, búsqueda unaccent y cálculo de precio «desde».
  - Resto de suites (`configuracion`, `estado`, `precios`, `inicio`, `guia-visual`, `root`): todas pasando.
- `npm run typecheck`: PASS (código 0). Tipos estrictos sin advertencias.
- `npm run lint`: PASS (código 0). Sin incidencias de ESLint.
- `npm run format:check`: PASS (código 0). Formato Prettier verificado en todo el proyecto.

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC1.1** | `supabase/migrations/20261119000001_catalogo.sql` (tablas `categorias`, `productos`, `variantes_producto`, `archivos_variante`, FKs, índices y políticas RLS públicas de solo lectura) | Aplicada con éxito en Supabase Studio por el PM; RLS y restricciones comprobadas | PASS |
| **AC1.2** | `supabase/migrations/20261119000001_catalogo.sql` (extensión `unaccent` y función `buscar_patrones` con `SECURITY INVOKER`) y `app/lib/catalogo.servidor.ts:obtenerPatrones` | `app/lib/catalogo.servidor.test.ts` › "utiliza la RPC buscar_patrones cuando se indica un término de búsqueda" | PASS |
| **AC1.3** | `supabase/seed.sql` (5 categorías oficiales, 8 patrones reales agrupados y 26 variantes de talla con precios en céntimos y `ON CONFLICT DO NOTHING`) | Ejecutado con éxito en Supabase Studio por el PM (5 categorías, 8 patrones y 26 tallas insertadas) | PASS |
| **AC1.4** | `supabase/migrations/...` (RLS con `activo = true`) y `app/lib/catalogo.servidor.ts` (`obtenerNovedades`, `obtenerPatrones`, `obtenerPatronPorSlug`, `obtenerPatronesRelacionados`, `obtenerTallasDisponibles`) | `app/lib/catalogo.servidor.test.ts` (5 tests específicos comprobando la exclusión estricta de productos inactivos) | PASS |

### Hallazgos (código nuevo o modificado)
- Ninguno bloqueante ni menor.
- Tipos de dominio e identificadores 100% en español (`Categoria`, `VarianteProducto`, `Producto`, `PatronConRelaciones`, `FiltrosCatalogo`, `NivelDificultad`).
- Defensa en profundidad: la exclusión de patrones inactivos está garantizada tanto a nivel de motor de base de datos (política RLS en Postgres) como en las consultas de la capa de acceso a datos del servidor (`catalogo.servidor.ts`).
- Modularidad adecuada: funciones con responsabilidades únicas y tipado desacoplado compatible con `crearClienteSupabaseServidor`.

---

## US2 - Revisión 1 (2026-11-25)

**Veredicto:** NOT_VERIFIED

### Tests
- Ejecución independiente de `npm test`: `N/A` (el subagente no dispone de terminal para ejecutar comandos).
- Comprobaciones ejecutadas en sesión principal:
  - `npm test`: 7 suites pasadas, 36 tests pasados (100%).
  - `npm run typecheck`: PASS (código 0).
  - `npm run lint`: PASS (código 0).
  - `npm run format:check`: PASS (código 0).

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC2.1** | `app/routes/inicio.tsx:HeroBiografico` (texto biográfico real de Clemen, diseño tipográfico sin `<img>`) | `app/routes/inicio.test.tsx` › `"muestra el hero con el texto biográfico real de Clemen y sin imágenes de stock (AC 2.1)"` | PASS |
| **AC2.2** | `app/routes/inicio.tsx:SeccionCategorias` (enlaces `/patrones?categoria=${categoria.slug}` para las categorías cargadas en `loader`) | `app/routes/inicio.test.tsx` › `"muestra accesos directos a las 5 categorías que enlazan a /patrones?categoria=<slug> (AC 2.2)"` | PASS |
| **AC2.3** | `app/routes/inicio.tsx:loader` y `SeccionNovedades` usando `TarjetaProducto` ("desde X €", foto o "Foto pendiente") | `app/routes/inicio.test.tsx` › `"muestra la sección de Novedades con los últimos 4 patrones usando TarjetaProducto (AC 2.3)"` y `"el loader consulta las categorías y los 4 patrones de novedades usando catalogo.servidor"` | PASS |
| **AC2.4** | `app/routes/inicio.tsx` (layout responsive móvil primero a 360 px sin scroll horizontal) | Comprobación manual en navegador a 360 px registrada por el PM en `specs/EPIC2/TASKS.md` (2026-11-21) | PASS |

### Hallazgos (código nuevo o modificado)
1. [MAJOR] `app/routes/inicio.tsx:79-109` - `SeccionCategorias` tiene 31 líneas, superando el límite de 20 líneas por función de `skills/review/SKILL.md` - Extraer la tarjeta/enlace de categoría a un subcomponente (`EnlaceCategoria`).
2. [MAJOR] `app/routes/inicio.tsx:114-150` - `SeccionNovedades` tiene 37 líneas, superando el límite de 20 líneas por función de `skills/review/SKILL.md` - Extraer la cabecera de la sección a un subcomponente (`CabeceraNovedades`).
3. [MINOR] `app/routes/inicio.tsx:25` - `loader` es una función pública sin tipo de retorno explícito - Declarar el tipo de retorno explícito en `loader`.
4. [MINOR] `app/routes/inicio.test.tsx:228-233` - Uso de `vi.spyOn` sin limpieza con `vi.restoreAllMocks()` en `afterEach` - Restaurar los mocks tras cada test para evitar fugas de estado.
5. [MINOR] `app/routes/inicio.test.tsx:197-225` - El test de novedades no comprueba explícitamente el prefijo `"desde"` junto al precio - Añadir comprobación de texto `"desde"`.

### Observaciones (código no tocado, no bloqueantes)
- `app/routes/inicio.tsx`: `SeccionCategorias` puede reutilizar `Categoria[]` directamente en lugar del tipo en línea.
- Slugs en categorías ya validados y controlados.

### N/A
- Ejecución de `npm test` por el revisor independiente: `N/A` (entorno sin acceso a terminal).

---

## US2 - Revisión 2 (2026-11-25)

**Veredicto:** APPROVED

### Tests
- `npm test`: 7 suites pasadas, 36 tests pasados (100%).
- `npm run typecheck`: PASS (código 0).
- `npm run lint`: PASS (código 0).
- `npm run format:check`: PASS (código 0).

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC2.1** | `app/routes/inicio.tsx:HeroBiografico` (texto biográfico real de Clemen, diseño tipográfico sin `<img>`) | `app/routes/inicio.test.tsx` › `"muestra el hero con el texto biográfico real de Clemen y sin imágenes de stock (AC 2.1)"` | PASS |
| **AC2.2** | `app/routes/inicio.tsx:SeccionCategorias` y `EnlaceCategoria` (enlaces `/patrones?categoria=${categoria.slug}` para las categorías cargadas en `loader`) | `app/routes/inicio.test.tsx` › `"muestra accesos directos a las 5 categorías que enlazan a /patrones?categoria=<slug> (AC 2.2)"` | PASS |
| **AC2.3** | `app/routes/inicio.tsx:loader`, `CabeceraNovedades` y `SeccionNovedades` usando `TarjetaProducto` ("desde X €", foto o "Foto pendiente") | `app/routes/inicio.test.tsx` › `"muestra la sección de Novedades con los últimos 4 patrones usando TarjetaProducto (AC 2.3)"` y `"el loader consulta las categorías y los 4 patrones de novedades usando catalogo.servidor"` | PASS |
| **AC2.4** | `app/routes/inicio.tsx` (layout responsive móvil primero a 360 px sin scroll horizontal) | Comprobación manual en navegador a 360 px registrada por el PM en `specs/EPIC2/TASKS.md` (2026-11-21) | PASS |

### Hallazgos (código nuevo o modificado)
- Todos los hallazgos de la Ronda 1 han sido subsanados satisfactoriamente:
  1. `SeccionCategorias` reducida a 17 líneas tras extraer `EnlaceCategoria` (11 líneas).
  2. `SeccionNovedades` reducida a 19 líneas tras extraer `CabeceraNovedades` (16 líneas).
  3. `loader` con firma tipada explícita `Promise<ReturnType<typeof data<DatosInicio>>>`.
  4. `app/routes/inicio.test.tsx` incluye `afterEach(() => { vi.restoreAllMocks(); })`.
  5. `app/routes/inicio.test.tsx` verifica explícitamente el texto `"desde"` en las tarjetas de novedades.
- Ningún hallazgo crítico, mayor ni menor pendiente.

---

## US3 - Revisión 1 (2026-11-25)

**Veredicto:** NOT_VERIFIED

### Tests
- Ejecución independiente de `npm test`, `npm run typecheck`, `npm run lint` y `npm run format:check`: `N/A` (el subagente no dispone de terminal para ejecutar comandos).
- Comprobaciones comunicadas por la sesión principal:
  - `npm test`: 14 suites pasadas, 66 tests pasados (100%).
  - `npm run typecheck`: PASS (código 0).
  - `npm run lint`: PASS (código 0).
  - `npm run format:check`: PASS (código 0).

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC3.1** | `app/routes.ts`, `app/routes/patrones._index.tsx:loader`, `app/componentes/PestaniasCategorias.tsx`, `app/lib/filtros.ts:construirUrlFiltros`, `app/lib/catalogo.servidor.ts:obtenerPatrones` | `app/routes/patrones._index.test.tsx`, `app/componentes/PestaniasCategorias.test.tsx` (3 tests), `app/lib/catalogo.servidor.test.ts` | PASS |
| **AC3.2** | `app/lib/catalogo.servidor.ts:obtenerTallasDisponibles`, `app/lib/formato.ts:ordenarTallas`, `app/componentes/ChipsFiltro.tsx`, `app/routes/patrones._index.tsx:loader` | `app/lib/catalogo.servidor.test.ts`, `app/componentes/ChipsFiltro.test.tsx` (3 tests), `app/routes/patrones._index.test.tsx` | PASS |
| **AC3.3** | `app/componentes/OrdenSelector.tsx`, `app/routes/patrones._index.tsx:parsearFiltrosUrl`, `app/lib/catalogo.servidor.ts:obtenerPatrones` | `app/componentes/OrdenSelector.test.tsx`, `app/routes/patrones._index.test.tsx`, `app/lib/catalogo.servidor.test.ts` | PARCIAL (añadir test de interacción en `OrdenSelector`) |
| **AC3.4** | `app/componentes/EstadoSinResultados.tsx`, `app/componentes/Boton.tsx:EnlaceBoton`, `app/routes/patrones._index.tsx` | `app/componentes/EstadoSinResultados.test.tsx`, `app/routes/patrones._index.test.tsx` | PASS |
| **AC3.5** | `app/routes/patrones._index.tsx` (`grid-cols-2`, `px-4`), `app/componentes/PestaniasCategorias.tsx` (`overflow-x-auto`), `app/componentes/ChipsFiltro.tsx` | Comprobación manual en navegador a 360 px / 375 px registrada por el PM en `specs/EPIC2/TASKS.md` | PASS |

### Hallazgos (código nuevo o modificado)
1. [MAJOR] `app/routes/patrones._index.tsx` - La función `loader` superaba las 20 líneas - Extraer helper `construirFiltrosConsulta`.
2. [MAJOR] `app/componentes/OrdenSelector.tsx` - `OrdenSelector` superaba las 20 líneas - Extraer subcomponente `DesplegableOrden`.
3. [MAJOR] `app/lib/filtros.ts` - `construirUrlFiltros` superaba las 20 líneas y repetía código - Extraer función auxiliar `asignarSiPresente`.
4. [MAJOR] `app/lib/formato.ts` - `clasificarTalla` superaba las 20 líneas - Extraer helper `obtenerNumeroCurvy`.
5. [MAJOR] `app/componentes/Boton.tsx` - `Boton` y `EnlaceBoton` duplicaban estilos Tailwind - Extraer función compartida `obtenerClasesBoton`.
6. [MAJOR] `app/componentes/OrdenSelector.test.tsx` - Falta test de evento para `alCambiarOrden` llamando a `requestSubmit()` - Añadir test interactivo con `fireEvent.change`.
7. [MINOR] `app/lib/filtros.ts` - Identificador `query` en inglés - Renombrar a `cadenaConsulta`.
8. [MINOR] `app/lib/formato.ts` - Identificadores `matchNum` e `indexLetra` - Renombrar a `coincidenciaNumero` e `indiceLetra`.
9. [MINOR] `app/componentes/OrdenSelector.tsx` - Nombre `manejarCambio` y uso de `defaultValue` - Renombrar a `alCambiarOrden` y usar `value={filtros.orden ?? "novedad"}`.
10. [MINOR] `app/routes/patrones._index.tsx` y `app/componentes/PestaniasCategorias.tsx` - Quitar `font-serif` redundante en `<h1>` y retirar clase `scrollbar-none` inoperante; renombrar `cat` a `categoria`.
11. [MINOR] `specs/EPIC2/TASKS.md` - Reflejar la resolución a 360 px en la anotación de `T11`.

### Observaciones (código no tocado, no bloqueantes)
- `app/lib/catalogo.servidor.ts`: funciones base creadas en US1.
- `app/lib/formato.ts`: exclusión deliberada de "Medida única" y "Talla única" para optimizar el filtrado de catálogo.

### N/A
- Ejecución de `npm test` por el revisor independiente: `N/A` (entorno sin acceso a terminal).

---

## US3 - Revisión 2 (2026-11-25)

**Veredicto:** APPROVED

### Tests
- `npm test`: 14 suites pasadas, 67 tests pasados (100%).
- `npm run typecheck`: PASS (código 0).
- `npm run lint`: PASS (código 0).
- `npm run format:check`: PASS (código 0).

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC3.1** | `app/routes.ts`, `app/routes/patrones._index.tsx:loader`, `app/componentes/PestaniasCategorias.tsx`, `app/lib/filtros.ts:construirUrlFiltros`, `app/lib/catalogo.servidor.ts:obtenerPatrones` | `app/routes/patrones._index.test.tsx`, `app/componentes/PestaniasCategorias.test.tsx` (3 tests), `app/lib/catalogo.servidor.test.ts` | PASS |
| **AC3.2** | `app/lib/catalogo.servidor.ts:obtenerTallasDisponibles`, `app/lib/formato.ts:ordenarTallas`, `app/componentes/ChipsFiltro.tsx`, `app/routes/patrones._index.tsx:loader` | `app/lib/catalogo.servidor.test.ts`, `app/componentes/ChipsFiltro.test.tsx` (3 tests), `app/routes/patrones._index.test.tsx` | PASS |
| **AC3.3** | `app/componentes/OrdenSelector.tsx` (`DesplegableOrden`, `alCambiarOrden`), `app/routes/patrones._index.tsx:parsearFiltrosUrl`, `app/lib/catalogo.servidor.ts:obtenerPatrones` | `app/componentes/OrdenSelector.test.tsx` (4 tests incluyendo verificación de `requestSubmit()` con `fireEvent.change`), `app/routes/patrones._index.test.tsx`, `app/lib/catalogo.servidor.test.ts` | PASS |
| **AC3.4** | `app/componentes/EstadoSinResultados.tsx`, `app/componentes/Boton.tsx:EnlaceBoton`, `app/routes/patrones._index.tsx` | `app/componentes/EstadoSinResultados.test.tsx`, `app/routes/patrones._index.test.tsx` | PASS |
| **AC3.5** | `app/routes/patrones._index.tsx` (`grid-cols-2`, `px-4`), `app/componentes/PestaniasCategorias.tsx` (`overflow-x-auto`), `app/componentes/ChipsFiltro.tsx` | Comprobación manual en navegador a 360 px / 375 px confirmada y registrada en `specs/EPIC2/TASKS.md` | PASS |

### Hallazgos (código nuevo o modificado)
- Todos los hallazgos de la Ronda 1 han sido subsanados satisfactoriamente:
  1. `loader` de `patrones._index.tsx` reducido a 15 líneas tras extraer `construirFiltrosConsulta`.
  2. `OrdenSelector` reducido tras extraer `DesplegableOrden` (14 líneas).
  3. `construirUrlFiltros` en `app/lib/filtros.ts` simplificado con `asignarSiPresente` (ambas funciones ≤ 15 líneas).
  4. `clasificarTalla` en `app/lib/formato.ts` simplificado extrayendo `obtenerNumeroCurvy` (14 líneas).
  5. `Boton.tsx` unificado con la función auxiliar compartida `obtenerClasesBoton`.
  6. Añadido test interactivo para `alCambiarOrden` con `fireEvent.change` en `OrdenSelector.test.tsx`.
  7. Variable `query` renombrada a `cadenaConsulta` en `app/lib/filtros.ts`.
  8. Identificadores en inglés renombrados a `coincidenciaNumero` e `indiceLetra` en `app/lib/formato.ts`.
  9. Manejador renombrado a `alCambiarOrden` y selector controlado con `value={orden ?? "novedad"}`.
  10. Retirado `font-serif` redundante en el `<h1>` del catálogo y eliminada la clase `scrollbar-none` en `PestaniasCategorias`.
  11. Nota de `T11` en `specs/EPIC2/TASKS.md` actualizada con la referencia a 360 px.
- Ningún hallazgo crítico, mayor ni menor pendiente.

---

## US4 - Revisión 1 (2026-12-05)

**Veredicto:** APPROVED

### Tests
- `npm test`: 15 suites pasadas, 86 tests pasados (100%).
  - `app/componentes/Buscador.test.tsx`: 5 tests unitarios (label accesible, placeholder, valor inicial de `?q=`, recorte de espacios, campos ocultos y ausencia de ocultos sin filtros).
  - `app/routes/patrones._index.test.tsx`: 19 tests (incluyendo 4 tests de `T12`, 7 tests de `T13` y 3 tests de `T14`).
  - `app/lib/catalogo.servidor.test.ts`: 12 tests (incluyendo llamada a RPC `buscar_patrones`).
- `npm run typecheck`: PASS (código 0).
- `npm run lint`: PASS (código 0).
- `npm run format:check`: PASS (código 0).

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC4.1** | `app/componentes/Buscador.tsx` (`Form` GET, `input[type="search"][name="q"]`, `<label className="sr-only">`, campos ocultos), `app/routes/patrones._index.tsx:parsearFiltrosUrl` y `loader`, `app/lib/catalogo.servidor.ts:obtenerPatrones`, `supabase/migrations/20261119000001_catalogo.sql:buscar_patrones` | `app/componentes/Buscador.test.tsx` (5 tests), `app/routes/patrones._index.test.tsx` (4 tests de `T12` incluyendo RPC simulada) y `app/lib/catalogo.servidor.test.ts` | PASS |
| **AC4.2** | `app/routes/patrones._index.tsx:meta` (`noindex, follow` solo con búsqueda), `loader` (`X-Robots-Tag: noindex, follow` conservando cabeceras de Supabase), `headers` (`loaderHeaders`) y combinación con `PestaniasCategorias`, `ChipsFiltro` y `OrdenSelector` | `app/routes/patrones._index.test.tsx` (7 tests de `T13`: `meta`, `X-Robots-Tag`, preservación de `Set-Cookie`, `headers()` y combinación `?q=&categoria=&talla=`) | PASS |
| **AC4.3** | `app/routes/patrones._index.tsx:EstadoVacioCatalogo` y `app/componentes/EstadoSinResultados.tsx` (texto `"No encontramos patrones para «término»"` escapado por React y enlace `"Ver todo el catálogo"` a `/patrones`; sin búsqueda mantiene AC 3.4) | `app/routes/patrones._index.test.tsx` (3 tests de `T14`, incluyendo verificación literal con `<script>` y `<b>`) | PASS |

### Hallazgos (código nuevo o modificado)
- Ningún hallazgo crítico, mayor ni menor.
- Seguridad SQL y visibilidad (`supabase/migrations/20261119000001_catalogo.sql:93-110`): `buscar_patrones` usa `unaccent(...) ILIKE` (insensible a mayúsculas y acentos) sobre `nombre`, `descripcion`, `tela_recomendada` y `c.nombre`, escapa `\`, `%` y `_`, fija `SET search_path = public, extensions` y declara `SECURITY INVOKER` evaluando la RLS `activo = true` (reforzada en `obtenerPatrones`).
- Cabeceras HTTP (`app/routes/patrones._index.tsx:34-36, 88-90`): `loader` añade `X-Robots-Tag: noindex, follow` únicamente con `?q=` sin sobrescribir `Set-Cookie` de Supabase, y `headers({ loaderHeaders })` reenvía ambas en la respuesta SSR completa.
- Accesibilidad y móvil (`app/componentes/Buscador.tsx:21-60`): `<Form role="search">`, `<label htmlFor="buscador-patrones" className="sr-only">`, foco visible (`focus-visible:outline-2 ... outline-terracota`), altura mínima de 44 px (`min-h-11` en input y `Boton`), `text-base` y contenedor flexible (`min-w-0 flex-1` + `shrink-0`) con tokens de la guía visual compatible con 360 px.
- Seguridad XSS (`app/routes/patrones._index.tsx:143-156`, `app/componentes/EstadoSinResultados.tsx:23`): el término buscado se interpola como texto plano de JSX (`{mensaje}`), sin `dangerouslySetInnerHTML`.

### Observaciones (código no tocado, no bloqueantes)
- `app/routes/patrones._index.tsx:78-99`: el cuerpo de `loader` tiene 17 líneas (≤ 20), aunque la declaración completa ocupa 22 líneas por la firma multilínea formateada por Prettier.
- `app/componentes/Buscador.tsx:11-19` y `app/componentes/OrdenSelector.tsx:9-17`: ambos definen un componente interno de campos ocultos con subconjuntos complementarios de filtros (`categoria/talla/orden` frente a `categoria/talla/q`).

### N/A
- Inspección visual interactiva en navegador a 360 px — no ejecutada en esta revisión de solo lectura; adaptabilidad comprobada estáticamente en las clases Tailwind (`min-w-0 flex-1`, `shrink-0`, `max-w-xl`).
- Ejecución directa de `buscar_patrones` contra la instancia remota de Supabase — verificada en el SQL de la migración y mediante cliente Supabase simulado en Vitest.

---

## US5 - Revisión 1 (2026-12-26)

**Veredicto:** NOT_VERIFIED

### Tests
- `npm test`: **no ejecutado (`N/A`)** — `"vitest" no se reconoce como un comando interno o externo` (`node_modules` no está instalado en este workspace; no se ejecutó `npm install` por la regla de solo lectura).
- `npm run typecheck`: **no ejecutado (`N/A`)** — `"wrangler" no se reconoce como un comando interno o externo` (`node_modules` ausente).
- `npm run lint`: **no ejecutado (`N/A`)** — `"eslint" no se reconoce como un comando interno o externo` (`node_modules` ausente).
- `npm run format:check`: **no ejecutado (`N/A`)** — `"prettier" no se reconoce como un comando interno o externo` (`node_modules` ausente).
- Nota: aunque no se pudieron ejecutar los comandos, la revisión estática detecta hallazgos `MAJOR` (listados abajo) que conviene resolver o decidir antes de aprobar la US5.

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC5.1** | `app/routes.ts:7`, `app/routes/patrones.$slug.tsx:loader`, `meta` (`title`, `description`, `og:*`), `app/componentes/MigasDePan.tsx`, `app/componentes/ImagenPatron.tsx` | `app/componentes/MigasDePan.test.tsx` (2 tests), `app/routes/patrones.$slug.test.tsx` (T15: renderizado de migas, `h1`, categoría, descripción y `"Foto pendiente"`; T16: 3 tests de `meta`/`og:*`) | PARCIAL (sin galería ni columna/tabla de imágenes en BD: siempre muestra `"Foto pendiente"`; `og:url` relativa) |
| **AC5.2** | `app/routes/patrones.$slug.tsx:loader` (`throw data(null, { status: 404, headers: cabeceras })`), `headers` (`errorHeaders ?? loaderHeaders`), `ErrorBoundary` en español con enlace a `/patrones`, `app/lib/catalogo.servidor.ts:obtenerPatronPorSlug` (`.eq("activo", true)` + comprobación defensiva) | `app/routes/patrones.$slug.test.tsx` (T15: 404 por inexistente conservando `Set-Cookie`, 404 por `activo = false`, `headers()`, `ErrorBoundary` 404 y relanzado de otros errores) | PASS (comprobado en código; ejecución de tests `N/A`) |
| **AC5.3** | `app/componentes/SelectorTalla.tsx`, `app/routes/patrones.$slug.tsx:ContenidoFichaPatron` y `BloqueCompraPatron` (preselección automática si solo hay una variante; precio `"Desde X €"` sin selección con varias tallas) | `app/componentes/SelectorTalla.test.tsx` (3 tests), `app/routes/patrones.$slug.test.tsx` (T17: 2 tests de varias tallas y talla única) | PARCIAL (falta navegación con flechas y `tabIndex` itinerante en `role="radiogroup"`/`role="radio"`, y doble anuncio de etiqueta) |
| **AC5.4** | `app/routes/patrones.$slug.tsx:PrecioPatron` (`"IVA incluido"`) y `AccionCompraInformativa` (`Boton` `disabled` + `aria-disabled="true"`, `"Muy pronto podrás comprar aquí"` y aviso de entrega en PDF y factura) | `app/routes/patrones.$slug.test.tsx` (T17: test del botón deshabilitado y ambos avisos; `"IVA incluido"` comprobado en test de varias tallas) | PASS (comprobado en código; ejecución de tests `N/A`) |
| **AC5.5** | `app/componentes/DatosTecnicos.tsx` (nivel, `margen_costura` destacado Sí/No, `tela_recomendada`, `metraje`, `hojas_a4` por variante y tabla JSONB de medidas con `overflow-x-auto`; oculta campos vacíos y la sección entera si no hay datos) | `app/componentes/DatosTecnicos.test.tsx` (5 tests), `app/routes/patrones.$slug.test.tsx` (T18: 1 test de actualización al elegir talla) | PASS (sin enlace a la tabla general de medidas, previsto para EPIC6) |
| **AC5.6** | `app/routes/patrones.$slug.tsx:cargarRelacionadosSeguro`, `SeccionRelacionados`, `CuadriculaRelacionados` usando `TarjetaProducto` (máximo 4, misma categoría, excluyendo el actual, oculta si está vacía) | `app/routes/patrones.$slug.test.tsx` (T19: 4 tests — llamada con límite 4 y exclusión, tolerancia a fallo, tope de 4 con 5 recibidos y ocultación con lista vacía) | PASS (comprobado en código; ejecución de tests `N/A`) |
| **AC5.7** | `app/routes/patrones.$slug.tsx`, `app/componentes/DatosTecnicos.tsx` (`overflow-x-auto`), `app/componentes/SelectorTalla.tsx` (`flex-wrap`, `min-h-11`), `app/componentes/MigasDePan.tsx` (`flex-wrap`, `min-h-11`, `break-words`) | Comprobación manual en navegador a 360 px registrada por el PM en `specs/EPIC2/TASKS.md` (T20, 2026-12-26) | PASS |

### Hallazgos (código nuevo o modificado)
1. [MAJOR] `app/routes/patrones.$slug.tsx:162` y `app/componentes/ImagenPatron.tsx:15-25` - **Galería de imágenes no implementada (AC 5.1 literal):** la base de datos no tiene columna ni tabla para imágenes (`productos` solo guarda metadatos de texto), `FichaPatron` no pasa la prop `imagen` y `ImagenPatron` solo admite una única imagen, por lo que la ficha muestra siempre `"Foto pendiente"`. Es coherente con el `Acuerdo` de EPIC2 (*"Sin fotos ni PDFs en el seed"*) y la regla de no inventar fotos de Clemen, pero conviene decidir explícitamente si se aplaza la galería del bucket `imagenes-productos` al backlog / EPIC7–EPIC8 y se ajusta el texto de AC 5.1 o se implementa soporte de lectura. - Documentar el aplazamiento de la galería en el backlog/spec o añadir soporte de imágenes desde BD + galería cuando existan fotos.
2. [MAJOR] `app/componentes/SelectorTalla.tsx:22-25, 64` - **Accesibilidad de teclado incompleta en `role="radiogroup"` / `role="radio"`:** los botones usan `role="radio"` sin gestión de flechas del teclado (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`) ni `tabIndex` itinerante (*roving tabindex*), exigidos por el patrón WAI-ARIA Radio Group. Tampoco hay test de interacción por teclado. - Implementar navegación con flechas y `tabIndex` itinerante (o usar `<input type="radio" className="sr-only">` nativos asociados a `<label>` estilizados, que resuelven teclado y accesibilidad de forma nativa) y añadir tests de teclado.
3. [MAJOR] `app/componentes/SelectorTalla.tsx:42-76` - `SelectorTalla` ocupa 35 líneas (cuerpo: 29 líneas), superando el límite de 20 líneas por función de `skills/review/SKILL.md`. - Extraer la lista del grupo de tallas a un subcomponente (por ejemplo, `GrupoBotonesTalla`).
4. [MAJOR] `app/componentes/DatosTecnicos.tsx:59-92` - `ListaEspecificaciones` ocupa 34 líneas (cuerpo: 25 líneas), superando el límite de 20 líneas por función. - Simplificar usando un array declarativo de entradas presentes o extrayendo subcomponentes.
5. [MAJOR] `app/componentes/DatosTecnicos.tsx:124-171` - `TablaDetallesPorTalla` ocupa 48 líneas (cuerpo: 37 líneas), superando el límite de 20 líneas por función. - Extraer `CabeceraTablaTalla` para reducir su tamaño.
6. [MAJOR] `app/componentes/DatosTecnicos.tsx:183-225` - `DatosTecnicos` ocupa 43 líneas (cuerpo: 41 líneas), superando el límite de 20 líneas por función. - Extraer el cálculo de datos visibles a un helper `prepararDatosTecnicos` (que además elimine la duplicación del hallazgo 7).
7. [MAJOR] `app/componentes/DatosTecnicos.tsx:69-71, 197-203` - Lógica duplicada al comprobar si existen especificaciones técnicas (`hayCampos` en `ListaEspecificaciones` y `hayEspecificaciones` en `DatosTecnicos`). - Extraer una función compartida `tieneEspecificacionesVisibles(patron, hojasA4Seleccionadas)`.
8. [MINOR] `app/componentes/SelectorTalla.tsx:62-64` - **Doble anuncio accesible del grupo:** `<fieldset>` declara `<legend>Elige tu talla</legend>` y el `<div role="radiogroup">` interior repite `aria-label="Elige tu talla"`, provocando que los lectores de pantalla anuncien la etiqueta dos veces. - Usar un `id` en `<legend>` referenciado con `aria-labelledby` en el `radiogroup` (o eliminar `aria-label` redundante si se migra a radios nativos dentro de `<fieldset>`).
9. [MINOR] `app/routes/patrones.$slug.tsx:51` - **`og:url` relativa (`/patrones/${patron.slug}`):** el protocolo Open Graph exige URLs absolutas canónicas (`https://dominio/patrones/<slug>`). Dado que el dominio definitivo se decide en EPIC8 (`docs/ARCHITECTURE.md`), debe quedar pendiente de EPIC8 (y mientras tanto conviene omitir `og:url` relativa o generarla con el origen de `request.url` si se necesita en pruebas). - Aplazar `og:url` absoluta a EPIC8 o calcularla con un origen explícito; actualizar el test en consecuencia.
10. [MINOR] `app/routes/patrones.$slug.tsx:151` y `app/routes/patrones.$slug.test.tsx:46` - **Comentarios/nombres residuales de T15:** el comentario JSDoc `"Ficha básica de producto (T15)..."` del commit `e4e660e` ya está actualizado en `HEAD` a `"Ficha completa de producto (AC 5.1-5.7)."` (`app/routes/patrones.$slug.tsx:240`), pero permanecen `DetalleBasicoPatron` (que ahora incluye `BloqueCompraPatron`) y `describe("Ficha de patrón (T15 - AC 5.1 básico, AC 5.2)", ...)`. - Opcionalmente renombrar `DetalleBasicoPatron` a `DetallePrincipalPatron` y ajustar el texto del `describe`.
11. [MINOR] `app/lib/formato.test.ts` - La nueva función pública `ordenarPorTalla` (`app/lib/formato.ts:109-116`) no tiene test unitario propio (solo se cubre indirectamente desde `SelectorTalla.test.tsx`). - Añadir un test unitario específico para `ordenarPorTalla`.
12. [MINOR] `app/componentes/ImagenPatron.tsx` - No existe test unitario para la rama en la que sí se recibe una URL `imagen` (`<img src=... alt=... loading="lazy">`). - Añadir `ImagenPatron.test.tsx` cubriendo ambos estados (con URL y `"Foto pendiente"`).
13. [MINOR] `app/routes/patrones.$slug.tsx:55-57` - `headers()` devuelve `errorHeaders ?? loaderHeaders`. En el caso 404 funciona correctamente porque `throw data(null, { status: 404, headers: cabeceras })` propaga las cookies de Supabase en `errorHeaders` (comprobado en los tests de T15). Como caso límite menor, si un error inesperado produjera un `errorHeaders` vacío mientras `loaderHeaders` tuviera cabeceras, `??` no haría *fallback*. - No requiere cambio urgente; tenerlo en cuenta si se añaden más rutas con `headers`.

### Seguridad de PDFs (`archivos_variante`) y reglas del proyecto
- **PASS:** ninguna consulta en `app/lib/catalogo.servidor.ts` (`obtenerNovedades`, `obtenerPatrones`, `obtenerPatronPorSlug`, `obtenerPatronesRelacionados`, `obtenerTallasDisponibles`) ni ningún fichero bajo `app/` referencia `archivos_variante` ni `ruta_pdf` (`git grep` devuelve 0 coincidencias en `app/`).
- **PASS:** en `supabase/migrations/20261119000001_catalogo.sql:63,114`, `archivos_variante` tiene RLS activada sin políticas públicas y `REVOKE ALL ON archivos_variante FROM anon, authenticated`.
- **PASS:** idioma en español en identificadores, comentarios, textos de la interfaz y tests (respetando excepciones de framework). Sin interpolación SQL ni secretos ni `dangerouslySetInnerHTML`.
- **PASS:** reutilización correcta de `ImagenPatron` desde `TarjetaProducto` y `FichaPatron`, y de `ordenarTallas` / `ordenarPorTalla` en `SelectorTalla` y `DatosTecnicos`.

### Observaciones (código no tocado, no bloqueantes)
- `app/routes/patrones._index.test.tsx:60`: conserva también la etiqueta `"loader básico"` de T8 (fuera del alcance de US5).
- `app/componentes/DatosTecnicos.tsx`: AC 5.5 menciona *"o enlace a la tabla general de la tienda"*; el enlace se omite intencionadamente porque la página de tabla general de medidas pertenece a EPIC6 (`docs/ROADMAP.md`).
- `app/routes/patrones.$slug.tsx:230-235`: `PropsFichaPatron` redefine una forma casi idéntica a `DatosFichaPatron` (haciendo `relacionados` opcional).

### N/A
- `npm test` — no ejecutable (`node_modules` no instalado en el workspace; `vitest` no disponible).
- `npm run typecheck` — no ejecutable (`node_modules` no instalado; `wrangler` no disponible).
- `npm run lint` — no ejecutable (`node_modules` no instalado; `eslint` no disponible).
- `npm run format:check` — no ejecutable (`node_modules` no instalado; `prettier` no disponible).
- Catálogo de framework: no aplica (según `skills/review/catalogs/README.md`, solo están instalados `javascript`, `typescript` y `css`).
- Verificación de `node_modules` en la sesión de revisión: no se instalaron dependencias para respetar la regla de solo lectura.

---

## US5 - Revisión 2 (2026-12-26)

**Veredicto:** APPROVED

### Tests
- `npm test`: 20 suites pasadas (20), 120 tests pasados (120) (código 0).
  - `app/componentes/SelectorTalla.test.tsx`: 3 tests (radios nativos, `name` compartido con `useId`, `fieldset`/`legend` sin `radiogroup`, `toBeChecked`/`not.toBeChecked`, clase `sr-only`, talla única).
  - `app/componentes/ImagenPatron.test.tsx`: 2 tests (con URL `<img>`/`src`/`alt`/`loading="lazy"` y sin URL `"Foto pendiente"`).
  - `app/componentes/DatosTecnicos.test.tsx`: 5 tests.
  - `app/componentes/MigasDePan.test.tsx`: 2 tests.
  - `app/routes/patrones.$slug.test.tsx`: 18 tests (incluye ausencia de `og:url`, selección de talla con radios nativos y cambio de precio, 404 con `Set-Cookie`, `DatosTecnicos` y relacionados).
  - `app/lib/formato.test.ts`: 12 tests (incluye `ordenarPorTalla` con `"Talla única"`).
- `npm run typecheck`: PASS (código 0). `worker-configuration.d.ts` no quedó modificado (`git status --short` vacío).
- `npm run lint`: PASS (código 0).
- `npm run format:check`: PASS (código 0) — `All matched files use Prettier code style!`.

### Criterios de aceptación

| AC | Implementación | Test / Verificación | Estado |
| --- | --- | --- | --- |
| **AC5.1** | `app/routes.ts:7`, `app/routes/patrones.$slug.tsx` (`loader`, `meta` sin `og:url` relativa), `app/componentes/MigasDePan.tsx`, `app/componentes/ImagenPatron.tsx` | `app/componentes/MigasDePan.test.tsx` (2), `app/componentes/ImagenPatron.test.tsx` (2), `app/routes/patrones.$slug.test.tsx` (`meta` sin `og:url`, migas, `"Foto pendiente"`) | PASS (galería aplazada a EPIC7 y `og:url` absoluta a EPIC8 en `docs/ROADMAP.md`) |
| **AC5.2** | `app/routes/patrones.$slug.tsx:loader`, `headers`, `ErrorBoundary`, `app/lib/catalogo.servidor.ts:obtenerPatronPorSlug` | `app/routes/patrones.$slug.test.tsx` (404 por inexistente e inactivo conservando `Set-Cookie`, `ErrorBoundary` en español y relanzado de otros errores) | PASS |
| **AC5.3** | `app/componentes/SelectorTalla.tsx` (radios nativos `<input type="radio" className="sr-only">` con `useId` dentro de `<fieldset>`/`<legend>`, `has-focus-visible`), `app/routes/patrones.$slug.tsx:ContenidoFichaPatron` | `app/componentes/SelectorTalla.test.tsx` (3) y `app/routes/patrones.$slug.test.tsx` (varias tallas con `name` compartido y cambio de precio, talla única sin selector) | PASS |
| **AC5.4** | `app/routes/patrones.$slug.tsx:PrecioPatron` y `AccionCompraInformativa` | `app/routes/patrones.$slug.test.tsx` (`"IVA incluido"`, botón deshabilitado y avisos de PDF y factura) | PASS |
| **AC5.5** | `app/componentes/DatosTecnicos.tsx` y `app/componentes/TablaMedidas.tsx` (nivel, margen de costura Sí/No, tela, metraje, hojas A4, tabla JSONB con `overflow-x-auto`) | `app/componentes/DatosTecnicos.test.tsx` (5) y `app/routes/patrones.$slug.test.tsx` (actualización al seleccionar talla) | PASS |
| **AC5.6** | `app/routes/patrones.$slug.tsx:cargarRelacionadosSeguro`, `SeccionRelacionados`, `CuadriculaRelacionados` | `app/routes/patrones.$slug.test.tsx` (4 tests de relacionados) | PASS |
| **AC5.7** | `app/routes/patrones.$slug.tsx`, `app/componentes/SelectorTalla.tsx`, `app/componentes/TablaMedidas.tsx`, `app/componentes/MigasDePan.tsx` | Comprobación manual del PM en DevTools a 360 px (incluyendo teclado) anotada en `specs/EPIC2/TASKS.md:51` (`T20`, 2026-12-26) | PASS |

### Seguimiento de hallazgos de la Revisión 1 (1–13)
1. [MAJOR] Galería de imágenes en AC 5.1 — **APLAZADO** por el PM a EPIC7 (anotado en `docs/ROADMAP.md:23`).
2. [MAJOR] Accesibilidad de teclado en `SelectorTalla` — **RESUELTO** (radios nativos con mismo `name` vía `useId()`, `sr-only` dentro de `<label>`, foco visible con `has-focus-visible`, tests actualizados y comprobado con teclado por el PM).
3. [MAJOR] Longitud de `SelectorTalla` — **RESUELTO** (`SelectorTalla`: 18 líneas totales; extraídos `OpcionTalla`, `TallaUnica` y `GrupoOpcionesTalla`).
4. [MAJOR] Longitud de `ListaEspecificaciones` — **RESUELTO** (11 líneas totales en `DatosTecnicos.tsx:107-117`).
5. [MAJOR] Longitud de `TablaDetallesPorTalla` — **RESUELTO** (16 líneas totales en `TablaMedidas.tsx:89-104`).
6. [MAJOR] Longitud de `DatosTecnicos` — **RESUELTO** (20 líneas totales, cuerpo 18, en `DatosTecnicos.tsx:128-147`).
7. [MAJOR] Comprobación duplicada (`hayCampos` / `hayEspecificaciones`) — **RESUELTO** (cálculo único en `construirEspecificaciones` dentro de `prepararDatosTecnicos`).
8. [MINOR] Doble anuncio accesible en `SelectorTalla` — **RESUELTO** (eliminados `role="radiogroup"` y `aria-label`; queda solo `<fieldset>` + `<legend>`).
9. [MINOR] `og:url` relativa — **APLAZADO** por el PM a EPIC8 (eliminada de `meta()` en `patrones.$slug.tsx:48-51`, test actualizado y anotada en `docs/ROADMAP.md:24`).
10. [MINOR] Nombres/comentarios residuales de T15 — **RESUELTO** (`DetalleBasicoPatron` → `DetallePatron` y `describe` → `"Ficha de patrón (AC 5.1-5.6)"`).
11. [MINOR] Test unitario de `ordenarPorTalla` — **RESUELTO** (`app/lib/formato.test.ts:96-112`, incluye `"Talla única"`).
12. [MINOR] Test unitario de `ImagenPatron` — **RESUELTO** (`app/componentes/ImagenPatron.test.tsx`, ambos estados).
13. [MINOR] Caso límite teórico de `errorHeaders` vacío en `headers()` — **ACEPTADO** por el PM como caso teórico.

### Hallazgos nuevos (`SelectorTalla.tsx`, `DatosTecnicos.tsx`, `TablaMedidas.tsx`)
- Ningún hallazgo crítico, mayor ni menor bloqueante.

### Observaciones (no bloqueantes)
- `app/componentes/SelectorTalla.tsx:13-33` (`OpcionTalla`) y `app/componentes/TablaMedidas.tsx:21-41` (`CabeceraTablaTalla`): tienen 19 líneas de cuerpo (≤ 20), aunque ocupan 21 líneas si se cuentan la firma y la llave de cierre.
- `app/componentes/SelectorTalla.tsx:21-31`: `<input className="sr-only">` usa `position: absolute` dentro de un `<label>` sin `relative`; si en algún navegador se detectara desplazamiento al enfocar con teclado en pantallas largas, añadir `relative` al `<label>` lo ancla al propio botón.
- `app/componentes/DatosTecnicos.tsx`: `prepararDatosTecnicos` maneja correctamente variantes inexistentes, `medidas: {}`, textos con solo espacios, `margen_costura = false` y `hojas_a4 = 0`.
- `app/componentes/TablaMedidas.tsx`: `formatearValorMedida` maneja `0` correctamente (`!== undefined && !== null`), usa `scope="col"` / `scope="row"`, `<caption>` y `overflow-x-auto`.

### N/A
- Catálogo de framework: no aplica (solo están instalados `javascript`, `typescript` y `css`).





