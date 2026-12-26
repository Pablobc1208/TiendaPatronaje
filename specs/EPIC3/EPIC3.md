# EPIC3 - Carrito y pago

## Problema

Con el catálogo terminado en `EPIC2`, la tienda todavía no permite comprar: el botón *"Añadir al carrito"* de la ficha está deshabilitado y no existe carrito, checkout, pasarela de pago ni registro de pedidos. Para empezar a vender patrones digitales en PDF de forma segura, hace falta permitir la compra como invitado con Stripe Checkout, calcular precios e IVA siempre en el servidor y confirmar los pedidos únicamente a través del webhook firmado de Stripe.

## Objetivo

Implementar el flujo completo de carrito y pago en modo test de Stripe: persistencia del carrito en `localStorage` con página `/carrito` e icono con contador en la cabecera, checkout de invitado con doble validación de email, creación de sesión en Stripe Checkout y confirmación idempotente de pedidos mediante Supabase Edge Functions (`crear-sesion-checkout`, `webhook-stripe`, `consultar-pedido`), tablas `pedidos`, `lineas_pedido` y `eventos_stripe` protegidas sin acceso público, y páginas de vuelta de Stripe (`/carrito?cancelado=1` y `/pedido/exito?session_id=...`).

## No-objetivos

- Entrega del PDF por correo electrónico, generación de factura y enlaces firmados de descarga (corresponde a `EPIC4`).
- Cuentas de cliente, login o historial de pedidos y re-descarga desde perfil (corresponde a `EPIC5`).
- Recoger datos fiscales completos del cliente (NIF/CIF, dirección postal) — se aplaza a `EPIC4` tras validar con la gestoría.
- Activar *Stripe Tax* o gestionar tipos de IVA distintos del 21 % general español en `EPIC3`.
- Reembolsos y gestión de pedidos desde `/admin` (corresponde a `EPIC7`).
- Claves de producción (*live*) de Stripe y dominio definitivo (corresponde a `EPIC8`).
- Transferencia bancaria, varios idiomas, cupones de descuento o compra de varias unidades de la misma talla.
- Mover checkout o webhook al Worker de Cloudflare: se mantiene `docs/ARCHITECTURE.md` (Supabase Edge Functions en Deno).

## Historias de usuario

### US1: Esquema de pedidos, líneas, eventos de Stripe y configuración de Edge Functions

Como desarrollador, quiero el esquema de `pedidos`, `lineas_pedido` y `eventos_stripe` protegido sin acceso público y la configuración local/remota de las Edge Functions (`config.toml` y variables de entorno de ejemplo), para registrar compras y procesar webhooks de forma segura e idempotente.

*Dependencias:* `EPIC2/US1` (tablas `productos` y `variantes_producto`).

Criterios de aceptación:

- **AC1.1** Dado el proyecto de Supabase, cuando se aplica la migración de pedidos, entonces existen las tablas:
  - `pedidos` (`id`, `usuario_id` uuid NULL para `EPIC5`, `email_entrega` NOT NULL, `nombre_cliente` NULL, `pais_cliente` NULL, `estado` con `CHECK` en `'pendiente' | 'pagado' | 'caducado' | 'fallido'`, `moneda` `'EUR'`, `total_centimos`, `base_imponible_centimos`, `iva_centimos`, `tipo_iva_porcentaje` = `21`, `stripe_session_id` UNIQUE NULL, `stripe_payment_intent_id` NULL, `creado_en`, `pagado_en` NULL),
  - `lineas_pedido` (`id`, `pedido_id` FK a `pedidos`, `variante_id` uuid NULL FK a `variantes_producto` con `ON DELETE SET NULL`, instantánea `nombre_patron`, `talla`, `precio_centimos` y restricción `UNIQUE (pedido_id, variante_id)`),
  - `eventos_stripe` (`evento_id` PK, `tipo`, `procesado_en`).
- **AC1.2** Dadas las tablas `pedidos`, `lineas_pedido` y `eventos_stripe`, cuando un usuario `anon` o `authenticated` intenta consultarlas o modificarlas, entonces la operación queda denegada porque las tres tienen RLS activada, sin políticas públicas y `REVOKE ALL FROM anon, authenticated`.
- **AC1.3** Dado el repositorio, cuando se revisa `supabase/config.toml`, entonces declara `verify_jwt = false` para `crear-sesion-checkout`, `webhook-stripe` y `consultar-pedido`, sin depender de flags manuales al desplegar.
- **AC1.4** Dado el repositorio, cuando se revisan los ficheros de configuración de secretos, entonces existe `supabase/.env.example` sin valores reales (`STRIPE_CLAVE_SECRETA`, `STRIPE_SECRETO_WEBHOOK`, `ORIGENES_CHECKOUT`, `URL_TIENDA`), `supabase/.env` está ignorado por Git y `README.md` documenta el despliegue de funciones (`supabase functions deploy`), la carga de secretos (`supabase secrets set --env-file supabase/.env`) y la prueba del webhook con `stripe listen --forward-to https://<ref>.supabase.co/functions/v1/webhook-stripe` (indicando que su `whsec_` difiere del del panel de Stripe).

### US2: Carrito en cliente con `localStorage`, icono en cabecera y página `/carrito`

Como cliente invitado, quiero añadir patrones por talla a mi carrito, ver cuántos llevo desde cualquier página y gestionarlos en `/carrito`, para preparar mi compra antes de pagar.

*Dependencias:* `EPIC2/US5` (ficha `/patrones/<slug>` y `SelectorTalla`).

Criterios de aceptación:

- **AC2.1** Dada la ficha `/patrones/<slug>` (donde el botón *"Añadir al carrito"* queda activado en sustitución del estado deshabilitado y del aviso *"Muy pronto podrás comprar aquí"* de `EPIC2`), cuando hay una talla seleccionada (o el patrón tiene talla única) y el usuario pulsa *"Añadir al carrito"*, entonces la variante se guarda en `localStorage` solo con `variante_id` y los datos mínimos de pintado, el contador de la cabecera sube en 1 y aparece un aviso con enlace a `/carrito`, permitiendo añadir varias tallas distintas del mismo patrón. Sin talla seleccionada en un patrón con varias tallas, el botón permanece deshabilitado.
- **AC2.2** Dada una variante que ya está en el carrito, cuando se consulta su talla en la ficha o el usuario intenta añadirla de nuevo, entonces no se duplica (cantidad máxima = 1 por `variante_id`, sin selector `+/-`), se muestra el aviso *"Ya está en el carrito"* y un enlace a `/carrito`.
- **AC2.3** Dadas las páginas públicas de la tienda, cuando se renderizan en SSR y se hidratan en el navegador, entonces la cabecera muestra un icono de carrito con contador que se pinta vacío en servidor y se rellena en cliente tras hidratar, sin errores de hidratación en consola.
- **AC2.4** Dada la ruta `/carrito` (con `noindex`), cuando hay variantes guardadas, entonces se listan los patrones y tallas con opción de eliminar cada línea, el total en euros con *"IVA incluido"* y la revalidación contra Supabase de si siguen activos y cuál es su precio actual (mostrando aviso claro si alguno pasó a inactivo o dejó de existir). Si el carrito está vacío, muestra un mensaje claro con enlace a `/patrones`.
- **AC2.5** Dadas las páginas `/patrones/<slug>` y `/carrito`, cuando se visualizan en una pantalla móvil de 360 px de ancho, entonces los botones, el icono de cabecera, las líneas del carrito y el resumen se leen bien sin scroll horizontal.

### US3: Checkout de invitado y creación de sesión en Stripe Checkout

Como cliente invitado, quiero introducir y confirmar mi correo electrónico en `/carrito` y pasar a pagar en Stripe Checkout, para completar el pago de forma segura sabiendo el importe exacto con IVA incluido.

*Dependencias:* `US1` y `US2`.

Criterios de aceptación:

- **AC3.1** Dada la página `/carrito` con al menos un patrón activo, cuando el usuario introduce el email de entrega en dos campos (*"Correo electrónico"* y *"Confirmar correo electrónico"*), entonces el formulario valida formato y coincidencia exacta; si faltan, no tienen formato válido o no coinciden, muestra error claro en español y no llama a la Edge Function.
- **AC3.2** Dada una petición a la Edge Function `crear-sesion-checkout`, cuando el carrito llega vacío, o contiene `variante_id` duplicados o manipulación de precios en el cliente, entonces la función rechaza con error claro en español el carrito vacío, deduplica los `variante_id`, valida `email_entrega` y consulta los precios reales en Supabase (`service role`); nunca confía en importes enviados desde el navegador.
- **AC3.3** Dada una variante del checkout cuyo producto está inactivo (`activo = false`), no existe o **no tiene PDF registrado en `archivos_variante`** (no se podría entregar en `EPIC4`), cuando se llama a `crear-sesion-checkout`, entonces devuelve un error claro en español sin crear sesión de Stripe ni pedido pagable.
- **AC3.4** Dado un conjunto válido de variantes activas con PDF, cuando `crear-sesion-checkout` prepara el pedido, entonces calcula en servidor el IVA general español del 21 % incluido sin *Stripe Tax* (`total_centimos = suma de precios`, `base_imponible_centimos = Math.round(total_centimos / 1.21)`, `iva_centimos = total_centimos - base_imponible_centimos`, `tipo_iva_porcentaje = 21`), inserta primero el pedido en estado `pendiente` y sus `lineas_pedido`, crea la sesión en Stripe Checkout en modo test enviando cada línea con `price_data` (`currency: 'eur'`, `unit_amount` = precio en céntimos de Supabase, `product_data.name` = `"<nombre del patrón> - Talla <talla>"`, `quantity: 1`), `client_reference_id = pedido.id`, `metadata.pedido_id = pedido.id`, `customer_email = email_entrega` no editable en Stripe, `success_url` y `cancel_url` basadas en `URL_TIENDA` y nunca en la cabecera `Origin`, guarda `stripe_session_id` en el pedido y devuelve `{ url }`.
- **AC3.5** Dada la creación del pedido en `pendiente`, cuando la llamada a Stripe falla al crear la sesión, entonces la Edge Function actualiza el pedido a estado `fallido` y devuelve un error claro en español sin ninguna `url`.
- **AC3.6** Dada una petición a `crear-sesion-checkout`, cuando incluye cabecera `Origin`, entonces CORS permite únicamente los orígenes exactos configurados en `ORIGENES_CHECKOUT` (sin comodines); al recibir `{ url }`, `/carrito` redirige al navegador a Stripe Checkout.

### US4: Webhook de Stripe y confirmación idempotente del pedido

Como sistema de pagos, quiero recibir y verificar los eventos firmados de Stripe en `webhook-stripe`, para actualizar de forma fiable e idempotente el estado de cada pedido y registrar los datos básicos del cliente.

*Dependencias:* `US1` y `US3`.

Criterios de aceptación:

- **AC4.1** Dada una petición a `webhook-stripe`, cuando falta la cabecera `Stripe-Signature` o la firma no valida mediante `stripe.webhooks.constructEventAsync` con `Stripe.createSubtleCryptoProvider()` sobre el cuerpo crudo (`request.text()`), entonces devuelve HTTP `400` sin modificar la base de datos.
- **AC4.2** Dado un evento válido, cuando su tipo no está contemplado o la sesión recibida no existe en `pedidos`, entonces la función responde HTTP `200` sin cambios y lo registra en el log (para que Stripe no lo reintente durante días). Si el pedido sí existe, localiza la fila por `stripe_session_id` y verifica que coincide con `client_reference_id` (y `metadata.pedido_id`); solo si no cuadra devuelve un error sin actualizar el estado.
- **AC4.3** Dado un evento con `evento_id` nuevo sobre un pedido en estado `pendiente` (las transiciones **solo salen de `pendiente`**; `pagado`, `caducado` y `fallido` son estados finales en `EPIC3`, de modo que un evento tardío o desordenado no cambia un pedido que ya salió de `pendiente` ni sobrescribe `pagado_en`), cuando se trata de:
  - `checkout.session.completed` con `payment_status = 'paid'`, o `checkout.session.async_payment_succeeded` → el pedido pasa a `pagado` guardando `pagado_en`, `stripe_payment_intent_id`, `nombre_cliente` y `pais_cliente` desde `customer_details`;
  - `checkout.session.completed` con `payment_status = 'unpaid'` → el pedido permanece en `pendiente`;
  - `checkout.session.async_payment_failed` → el pedido pasa a `fallido`;
  - `checkout.session.expired` → el pedido pasa a `caducado`.
- **AC4.4** Dado un evento ya registrado en `eventos_stripe`, cuando Stripe lo reintenta, entonces la función responde HTTP `200` sin repetir cambios. El `evento_id` se inserta en `eventos_stripe` **después** de aplicar la transición en `pedidos`, para que Stripe reintente si falla la base de datos.
- **AC4.5** Dada la aplicación completa, cuando un usuario visita la página de vuelta de Stripe sin que haya llegado el webhook, entonces el estado en `pedidos` nunca cambia a `pagado` desde el cliente ni desde la página de retorno.

### US5: Páginas de vuelta de Stripe (éxito, pendiente y cancelación)

Como cliente invitado, quiero ver un resultado claro y veraz al volver de Stripe tanto si he pagado como si el pago sigue confirmándose o lo he cancelado, para saber en qué estado está mi pedido sin perder mi carrito por error.

*Dependencias:* `US2`, `US3` y `US4`.

Criterios de aceptación:

- **AC5.1** Dada la Edge Function `consultar-pedido` (`verify_jwt = false`, CORS exacto por `ORIGENES_CHECKOUT`), cuando recibe un `session_id`, entonces valida su formato y devuelve **únicamente** `estado`, `total_centimos` y los títulos y tallas de `lineas_pedido`, sin exponer `email_entrega`, `nombre_cliente`, `pais_cliente` ni rutas de PDF.
- **AC5.2** Dada la vuelta por cancelación a `/carrito?cancelado=1` (`noindex`), cuando carga la página, entonces conserva el carrito intacto en `localStorage` y muestra el aviso *"Has cancelado el pago. Tu carrito sigue guardado por si quieres intentarlo de nuevo."*
- **AC5.3** Dada la vuelta por éxito a `/pedido/exito?session_id={CHECKOUT_SESSION_ID}` (`noindex`), cuando `consultar-pedido` responde `estado = 'pagado'`, entonces muestra el resumen del pedido confirmado (líneas, tallas y total con IVA incluido) con el mensaje *"¡Gracias! Tu pedido está confirmado. Te enviaremos los patrones y la factura a tu correo."* (texto provisional hasta `EPIC4`, sin mencionar épicas internas) y vacía el carrito en `localStorage`.
- **AC5.4** Dada la página `/pedido/exito?session_id=...`, cuando `consultar-pedido` responde `estado = 'pendiente'`, entonces muestra *"Confirmando tu pago…"*, realiza como máximo **5 reintentos en ~15 segundos** y, si sigue pendiente, muestra *"Tu pago se está confirmando. Puede tardar unos minutos; recarga esta página más tarde."* con un botón para recargar, sin vaciar el carrito.
- **AC5.5** Dada la página `/pedido/exito?session_id=...`, cuando `consultar-pedido` responde `estado = 'fallido'`, `caducado` o el `session_id` es inválido/desconocido, entonces muestra un mensaje claro en español con enlaces a `/carrito` y `/patrones`, sin vaciar el carrito.
- **AC5.6** Dada la página `/pedido/exito`, cuando se visualiza en una pantalla móvil de 360 px de ancho, entonces el estado, el resumen y los enlaces se leen bien sin scroll horizontal.

## Acuerdo

Resultado de la aclaración (`grill-me`) con el PM (Pablo), 2026-12-26:

- **Decisiones:**
  - **Arquitectura:** se mantiene `docs/ARCHITECTURE.md` sin cambios — checkout (`crear-sesion-checkout`), webhook (`webhook-stripe`) y consulta mínima (`consultar-pedido`) viven en **Supabase Edge Functions (Deno)**, no en el Worker de Cloudflare.
  - **Compra como invitado:** sin login ni registro en `EPIC3`; `usuario_id uuid NULL` en `pedidos` para vincularlo en `EPIC5`.
  - **Carrito:** guardado en `localStorage` solo con `variante_id` y datos mínimos de pintado. Página dedicada `/carrito` (`noindex`) e icono con contador en la cabecera (vacío en SSR, rellenado tras hidratar en cliente para evitar errores de hidratación).
  - **Cantidad máxima = 1 por `variante_id`:** sin selector `+/-`. Varias tallas distintas del mismo patrón permitidas. Si ya está en el carrito, aviso *"Ya está en el carrito"* y enlace a `/carrito`. La Edge Function deduplica `variante_id` por si `localStorage` viene manipulado.
  - **Email de entrega:** doble campo con confirmación en `/carrito`, guardado como `email_entrega` del pedido y pasado a Stripe Checkout como `customer_email` (no editable allí). Datos fiscales completos aplazados a `EPIC4`; en `EPIC3` solo se guardan `nombre_cliente` y `pais_cliente` desde `customer_details` de Stripe.
  - **Precios e IVA:** calculados siempre en servidor desde Supabase, en euros (`EUR`) con IVA general español del 21 % incluido y sin *Stripe Tax*. Fórmula exacta sobre el total del pedido: `base = Math.round(total / 1.21)` e `iva = total - base` para que siempre cuadre al céntimo. Se rechaza el checkout si alguna variante no existe o está inactiva.
  - **Tablas y seguridad:** `pedidos`, `lineas_pedido` (`UNIQUE (pedido_id, variante_id)` y *snapshot* de nombre/talla/precio, `variante_id` nullable con `ON DELETE SET NULL`) y `eventos_stripe` (`evento_id` PK). Las tres con RLS activada, sin políticas públicas y `REVOKE ALL FROM anon, authenticated`.
  - **Estados y orden de creación:** `pendiente`, `pagado`, `caducado`, `fallido` (`reembolsado` se añade en `EPIC7`). Se inserta el pedido en `pendiente`, se crea la sesión de Stripe con `client_reference_id = pedido.id` y `metadata.pedido_id = pedido.id`, y luego se guarda `stripe_session_id`. Si falla la creación de la sesión en Stripe, el pedido pasa a `fallido` y se devuelve error claro sin URL.
  - **Solo el webhook confirma el pago:** en `checkout.session.completed` solo pasa a `pagado` si `payment_status = 'paid'`; si es `'unpaid'`, espera a `async_payment_succeeded` o `async_payment_failed`. La página de retorno nunca cambia el estado.
  - **Webhook en Deno:** firma verificada con `stripe.webhooks.constructEventAsync` y `Stripe.createSubtleCryptoProvider()` sobre `request.text()`. Localiza por `stripe_session_id` y verifica coincidencia con `client_reference_id`. `eventos_stripe` se inserta tras aplicar la transición para permitir reintentos ante fallos de BD.
  - **CORS y URLs de retorno:** `ORIGENES_CHECKOUT` con lista exacta de orígenes (ej. `http://localhost:5173` y la URL exacta en `*.workers.dev`), sin comodines. `URL_TIENDA` separada para construir `success_url` y `cancel_url` (nunca desde la cabecera `Origin`).
  - **Vuelta de Stripe:** ambas páginas con `noindex`. Cancelación en `/carrito?cancelado=1` conservando el carrito. Éxito en `/pedido/exito?session_id={CHECKOUT_SESSION_ID}` consultando `consultar-pedido` (sin datos personales ni rutas de PDF). Carrito vaciado únicamente con `estado = 'pagado'`. El mensaje visible al confirmar (`"¡Gracias! Tu pedido está confirmado. Te enviaremos los patrones y la factura a tu correo."`) es provisional hasta `EPIC4`. En `pendiente`: máximo 5 reintentos en ~15 s y luego mensaje de recarga sin vaciar el carrito.
  - **Modo test y secretos:** en `EPIC3` solo claves de modo test (`sk_test_...`, `whsec_...`; paso a *live* en `EPIC8`). Secretos exclusivamente en Supabase Edge Functions Secrets (remoto) y en `supabase/.env` ignorado por Git, con `supabase/.env.example` sin valores. El Worker de Cloudflare y el navegador no necesitan ninguna clave de Stripe ni la *service role*.
  - **`supabase/config.toml`:** crear el fichero declarando `verify_jwt = false` para `crear-sesion-checkout`, `webhook-stripe` y `consultar-pedido`.
  - **Pruebas del webhook (proyecto Supabase de desarrollo en la nube):** documentar `stripe listen --forward-to https://<ref>.supabase.co/functions/v1/webhook-stripe` en `README.md`, avisando de que el `whsec_` de la CLI difiere del del panel de Stripe.
- **Riesgos:**
  - Un fallo transitorio entre la transición en `pedidos` y la inserción en `eventos_stripe` podría provocar un reintento de Stripe: la transición debe ser idempotente (no fallar ni sobrescribir `pagado_en` si ya estaba en `pagado`).
  - La página `/pedido/exito` usa `session_id` en la URL: `consultar-pedido` solo expone información mínima no personal (`estado`, `total_centimos`, nombres y tallas).
  - La cabecera global con el icono de carrito no existe todavía en `app/root.tsx`; habrá que diseñar una cabecera ligera reutilizable y móvil primero en la fase de `plan`/`tasks`.
  - `crear-sesion-checkout` es pública y cualquiera puede crear pedidos `pendiente`; se acepta en modo test y la limitación de peticiones (*rate limiting*) se revisará en `EPIC8`.
- **Preguntas abiertas (no bloquean `EPIC3`; para resolver con la gestoría antes de `EPIC4`):**
  - Tipo de factura: simplificada o completa (y qué datos fiscales del cliente se deben recoger).
  - Tratamiento fiscal de ventas a Canarias, Ceuta, Melilla y clientes fuera de la UE.
  - Umbral OSS de 10.000 € anuales en ventas de servicios electrónicos a particulares de otros países de la UE.

Spec aprobada por el PM (Pablo) el 2026-12-26.

## Ficheros relacionados

- `docs/ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `specs/CAPABILITIES.md`
- `README.md`
- `supabase/config.toml`
- `supabase/.env.example`
- `supabase/migrations/`
- `supabase/functions/crear-sesion-checkout/`
- `supabase/functions/webhook-stripe/`
- `supabase/functions/consultar-pedido/`
- `app/root.tsx`
- `app/routes.ts`
- `app/routes/patrones.$slug.tsx`
- `app/routes/carrito.tsx`
- `app/routes/pedido.exito.tsx`

## Retro

Se rellena al cerrar la épica.

- Mantener:
- Cambiar:
- Acción:
