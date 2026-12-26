# EPIC3 – Plan

Estado: `closed`

---

## Orden de las historias de usuario

| Orden | US | Justificación |
| --- | --- | --- |
| 1 | **US1** – Esquema de pedidos, eventos y configuración de Edge Functions | Fundamento de datos y de entorno (`pedidos`, `lineas_pedido`, `eventos_stripe`, `supabase/config.toml`, `supabase/.env.example`, PDF de prueba local en `archivos_variante` y guía de Stripe CLI). No tiene dependencias de interfaz y desbloquea todo el backend. |
| 2 | **US2** – Carrito en `localStorage`, cabecera global y `/carrito` | Primera parte visible y de valor inmediato para la clienta: habilita el botón *"Añadir al carrito"* de la ficha (`EPIC2`), añade la cabecera global móvil primero y permite gestionar y revalidar el carrito antes de integrar Stripe. |
| 3 | **US3** – Checkout de invitado y `crear-sesion-checkout` | Depende de `US1` y `US2`. Conecta el formulario de email de `/carrito` con la Edge Function de checkout, crea el pedido en `pendiente` y redirige a Stripe Checkout en modo test. |
| 4 | **US4** – Webhook de Stripe (`webhook-stripe`) | Depende de `US1` y `US3`. Recibe y verifica los eventos firmados de Stripe para confirmar de forma idempotente el estado final de cada pedido (`pagado`, `caducado`, `fallido`). |
| 5 | **US5** – Vuelta de Stripe (`/carrito?cancelado=1` y `/pedido/exito`) | Depende de `US2`, `US3` y `US4`. Cierra el recorrido de compra mostrando el estado real vía `consultar-pedido`, gestionando los 5 reintentos de `pendiente` y vaciando el carrito únicamente cuando el pedido está `pagado`. |

---

## Dependencias

```
US1 ──► US3 ──► US4 ──► US5
US2 ──► US3              ▲
US2 ─────────────────────┘
```

No hay dependencias circulares. `US1` y `US2` son independientes entre sí, pero se ejecutan en ese orden para dejar listas la BD y la configuración de Supabase antes de conectar la UI al checkout.

---

## Decisiones técnicas y de entrega

### 1. PDF de prueba para el checkout en desarrollo (sin PDFs reales en el repo)

`AC3.3` exige que `crear-sesion-checkout` rechace cualquier variante que no tenga fila en `archivos_variante`, y el `seed.sql` de `EPIC2` no inserta filas en esa tabla. No usamos Supabase local: todo se prueba contra el proyecto de Supabase en la nube (de desarrollo hasta `EPIC8`).

- **Decisión propuesta:** mantener `supabase/seed.sql` limpio (sin PDFs) y crear un script aparte **`supabase/seed_pruebas_pago.sql`** exclusivamente para pruebas en el proyecto de desarrollo en la nube.
  - Se ejecuta **a mano en el Editor SQL de Supabase Studio** (sin `[db.seed]` en `supabase/config.toml`).
  - Incluye al final, **comentado**, el `DELETE` necesario para eliminar esas filas de prueba antes de `EPIC8`.
  - Inserta de forma idempotente (`ON CONFLICT (variante_id) DO NOTHING`) filas en `archivos_variante` para las variantes de prueba apuntando a rutas ficticias (ej. `pruebas/patron-ejemplo.pdf`) en el bucket privado `patrones`.
  - Nunca se sube ningún PDF real de Clemen al repositorio (si en `EPIC4` hace falta descargar un fichero real en desarrollo, se usará un PDF ficticio mínimo de 1 página).
  - En producción / `EPIC7`, las filas reales de `archivos_variante` se cargarán al subir los PDF desde `/admin`.

### 2. Cabecera global con icono de carrito (`app/root.tsx`)

Actualmente `app/root.tsx` no renderiza ninguna cabecera global (solo `<Outlet />`).

- **Decisión propuesta:**
  - Crear `app/lib/carrito.tsx` con un `ProveedorCarrito` (React Context) que gestiona el estado del carrito en `localStorage`, guarda únicamente `{ variante_id, producto_id, nombre, slug, talla, precio_centimos }` (datos mínimos de pintado), impide duplicados por `variante_id`, escucha el evento `storage` para sincronizar varias pestañas y expone `hidratado` para no generar desajustes SSR/cliente.
  - En el render de servidor y en el primer render del cliente, el carrito se inicializa vacío (`[]`); `localStorage` se lee solo en `useEffect`. El contador de la cabecera se pinta vacío (oculto) en SSR y aparece tras hidratar en cliente.
  - Crear `app/componentes/CabeceraTienda.tsx` y montarla junto a `<Outlet />` dentro de `Aplicacion` en `app/root.tsx` (envueltos por `ProveedorCarrito`):
    - Diseño móvil primero (360 px): enlace de marca a `/` a la izquierda, enlace `"Catálogo"` (`/patrones`) e icono de carrito (`/carrito`) con contador a la derecha, todos con área táctil mínima de 44×44 px (`min-h-11`).
    - Sin enlaces a `/admin`.
  - En `app/routes/patrones.$slug.tsx`, sustituir `AccionCompraInformativa` para activar *"Añadir al carrito"* usando `useCarrito()` (sin talla seleccionada permanece deshabilitado; si la variante ya existe muestra *"Ya está en el carrito"* y enlace a `/carrito`; al añadir muestra confirmación con enlace a `/carrito`).

### 3. Revalidación del carrito en `/carrito`

El loader SSR de `/carrito` no puede leer `localStorage` en el servidor.

- **Decisión propuesta:** crear un **loader de API en React Router** (`GET /api/carrito/validar?ids=uuid1,uuid2`) y llamarlo desde `/carrito` con **`useFetcher`** una vez hidratado el carrito.
  - **Motivo:** reutiliza `crearClienteSupabaseServidor(request, env)` y las variables de entorno privadas del Worker sin necesidad de exponer `SUPABASE_URL` ni `SUPABASE_CLAVE_PUBLICA` en el bundle del navegador, siguiendo exactamente el patrón de `app/routes/api.estado.ts`.
  - Devuelve únicamente datos públicos del catálogo (`variante_id`, `nombre`, `slug`, `talla`, `precio_centimos`, `disponible`) filtrando `activo = true` y enviando `Cache-Control: no-store`.
  - **Seguridad:** este endpoint usa la clave pública (`anon`), por lo que **no** consulta `archivos_variante`. La comprobación estricta de existencia del PDF en `archivos_variante` ocurre únicamente en la Edge Function `crear-sesion-checkout` con *service role*.
  - En `/carrito`, si una variante ha pasado a inactiva o ya no existe, se marca como no disponible con aviso claro y se impide iniciar el checkout hasta quitarla; si su precio cambió, se actualiza al precio real de la BD y se informa a la clienta.

### 4. Pruebas de las Edge Functions (Deno) y encaje con npm/CI

Actualmente `.github/workflows/comprobaciones.yml` ejecuta solo Node 22 LTS (`typecheck`, `lint`, `format:check`, `test`, `build`). No incluye Deno.

- **Decisión propuesta:**
  - **Lógica pura compartida y testeada en Vitest:** extraer las reglas puras (validación y normalización de email, deduplicación de `variante_id`, cálculo exacto de IVA `base = Math.round(total / 1.21)` e `iva = total - base`, construcción de `line_items` con `price_data`, máquina de estados con transiciones solo desde `pendiente`, validación de formato de `session_id` y validación exacta de CORS con `ORIGENES_CHECKOUT`) a módulos TypeScript puros en `supabase/functions/_shared/` sin imports `npm:` ni `Deno.*`.
  - Añadir tests unitarios `*.test.ts` en Vitest para esos módulos puros (incorporando la ruta a `vitest.config.ts` si hiciera falta), de modo que `npm test`, `eslint` y `prettier` los verifiquen automáticamente en cada PR sin añadir dependencias ni tiempos de instalación de Deno en CI.
  - **Imports `.ts` y exclusiones de CI:** Deno exige la extensión `.ts` en los imports internos de `_shared/`. Hay que asegurarse de que `tsconfig` y Vitest acepten esas importaciones (`allowImportingTsExtensions` o equivalente) y de que tanto `typecheck` (`tsc -b`) como **ESLint** excluyan los entrypoints `supabase/functions/*/index.ts` que usan `npm:` y `Deno.*`, para no romper la CI.
  - **Tamaño de funciones:** todas las funciones nuevas o modificadas se escribirán con un máximo de **20 líneas** (criterio de `skills/review/SKILL.md`, ya que en `EPIC2` se marcaron como `MAJOR` las más largas).
  - **Verificación de integración en el proyecto de desarrollo en la nube:** los entrypoints `index.ts` se despliegan con `supabase functions deploy`, los secretos se suben con `supabase secrets set --env-file supabase/.env` y se prueban con `stripe listen --forward-to https://<ref>.supabase.co/functions/v1/webhook-stripe` (con `ORIGENES_CHECKOUT` y `URL_TIENDA` = `http://localhost:5173` durante el desarrollo; documentado en `README.md`) y tarjetas de prueba de Stripe (`4242...`) antes de aprobar `US3`–`US5`.
  - Dejar `denoland/setup-deno` (`deno check` / `deno test`) como mejora opcional si en `EPIC4` crece el número de Edge Functions.

### 5. Versión de la librería de Stripe para Deno y `apiVersion` fija

- **Decisión propuesta:**
  - Importar versión exacta fijada desde npm en Deno (comprobada con `npm view stripe version` el 2026-12-26):
    ```ts
    import Stripe from "npm:stripe@23.4.0";
    ```
  - Fijar explícitamente `apiVersion` `"2026-12-16.endive"` (comprobada por el PM en el paquete `stripe@23.4.0`).
  - Usar siempre `await stripe.webhooks.constructEventAsync(cuerpoCrudo, firma, secretoWebhook, undefined, Stripe.createSubtleCryptoProvider())` sobre `await request.text()`.

### 6. Modelo de datos y RLS (resumen de `EPIC3.md`)

Tres tablas nuevas en `supabase/migrations/<timestamp>_pedidos.sql`:

- `pedidos`: `id`, `usuario_id` (uuid NULL), `email_entrega` (NOT NULL), `nombre_cliente` (NULL), `pais_cliente` (NULL), `estado` (`CHECK` en `'pendiente' | 'pagado' | 'caducado' | 'fallido'`), `moneda` (`'EUR'`), `total_centimos`, `base_imponible_centimos`, `iva_centimos`, `tipo_iva_porcentaje` (`21`), `stripe_session_id` (UNIQUE NULL), `stripe_payment_intent_id` (NULL), `creado_en`, `pagado_en` (NULL).
- `lineas_pedido`: `id`, `pedido_id` (FK a `pedidos`), `variante_id` (uuid NULL FK a `variantes_producto` `ON DELETE SET NULL`), `nombre_patron`, `talla`, `precio_centimos`, `UNIQUE (pedido_id, variante_id)`.
- `eventos_stripe`: `evento_id` (PK), `tipo`, `procesado_en`.

Las tres con `ENABLE ROW LEVEL SECURITY`, sin políticas públicas y `REVOKE ALL FROM anon, authenticated`. Índices sobre `pedidos (stripe_session_id)` (implícito por `UNIQUE`), `pedidos (usuario_id)` y `lineas_pedido (pedido_id)`.

### 7. Rutas, Edge Functions y configuración

| Pieza | Ubicación | Notas |
| --- | --- | --- |
| Validación de carrito | `app/routes/api.carrito.validar.ts` | `GET /api/carrito/validar?ids=...`, `Cache-Control: no-store`, clave pública |
| Carrito | `app/routes/carrito.tsx` | `/carrito` (y `?cancelado=1`), `noindex`, email doble campo y botón de pago |
| Éxito / confirmación | `app/routes/pedido.exito.tsx` | `/pedido/exito?session_id=...`, `noindex`, hasta 5 reintentos (~15 s) para `pendiente` |
| Edge Function checkout | `supabase/functions/crear-sesion-checkout/index.ts` | `verify_jwt = false`, CORS exacto (`ORIGENES_CHECKOUT`), `URL_TIENDA`, `price_data` |
| Edge Function webhook | `supabase/functions/webhook-stripe/index.ts` | `verify_jwt = false`, firma HMAC async sobre cuerpo crudo, idempotencia |
| Edge Function consulta | `supabase/functions/consultar-pedido/index.ts` | `verify_jwt = false`, CORS exacto (`ORIGENES_CHECKOUT`), sin datos personales |
| Configuración Supabase | `supabase/config.toml` | Declara `verify_jwt = false` para las 3 funciones (sin `[db.seed]`) |
| Plantilla de secretos | `supabase/.env.example` | `STRIPE_CLAVE_SECRETA`, `STRIPE_SECRETO_WEBHOOK`, `ORIGENES_CHECKOUT`, `URL_TIENDA` |

---

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
| --- | --- | --- | --- |
| Desajuste de hidratación SSR por el contador de carrito en cabecera | Media | Medio | Inicializar siempre en `[]` en servidor y primer render del cliente; leer `localStorage` solo en `useEffect` y cubrir con test |
| Posible incompatibilidad menor de `npm:stripe@23.4.0` en el runtime Edge de Supabase | Baja | Alto | Fijar versión exacta (`23.4.0`) y `apiVersion: "2026-12-16.endive"`, y probar extremo a extremo en `US3`/`US4` con Stripe CLI antes de aprobar |
| Ausencia de `archivos_variante` impide probar checkout | Alta (sin seed) | Medio | Ejecutar a mano `supabase/seed_pruebas_pago.sql` en el proyecto de desarrollo en la nube (rutas ficticias, sin PDFs reales en el repo) y limpiarlo con su `DELETE` comentado antes de `EPIC8` |
| `crear-sesion-checkout` es pública y permite crear pedidos `pendiente` | Media | Bajo (en test) | Aceptado en modo test (`EPIC3`); revisar limitación de peticiones en `EPIC8` |
| Fallo transitorio entre actualizar `pedidos` e insertar en `eventos_stripe` | Baja | Medio | Transiciones idempotentes restringidas a `WHERE estado = 'pendiente'`, sin sobrescribir `pagado_en` |
| Cabecera global alterando el diseño móvil a 360 px de portada, catálogo o ficha | Media | Medio | Área táctil 44 px, diseño compacto de una fila y comprobación manual a 360 px en `US2` y `US5` |

---

## Preguntas abiertas

No hay preguntas abiertas bloqueantes para `EPIC3`. Quedan pendientes de confirmación con la gestoría antes de `EPIC4` las ya anotadas en `EPIC3.md`:
- Factura simplificada o completa (y datos fiscales del cliente).
- Tratamiento fiscal para Canarias, Ceuta, Melilla, fuera de la UE y umbral OSS de 10.000 € anuales.

---

## Aprobación

| | |
| --- | --- |
| **Propuesto por** | Agente (2026-12-26) |
| **Aprobado por** | Pablo (PM) (2026-12-26) |
| **Estado** | `closed` |
