# Tienda Clemen Corbacho Patronaje

Nueva tienda online de patrones de costura en PDF. Sustituye a https://clemencorbachopatronaje.es/.

- Qué es y por qué: [`specs/SPECS.md`](specs/SPECS.md)
- Stack y convenciones: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Épicas y estado: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- Cómo trabajamos (Agile SDD): [`AGENTS.md`](AGENTS.md) y [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md)

## Requisitos

- Node 22.22 o superior (`.nvmrc`) y npm.
- Una cuenta de Supabase y otra de Cloudflare (gratis para empezar).

## Arrancar en local

```bash
npm install
npm run dev                      # http://localhost:5173
```

La URL y la clave pública de Supabase ya están en `wrangler.jsonc`. Si quieres apuntar a otro proyecto en local, crea `.dev.vars` a partir de `.dev.vars.example`: sus valores tienen prioridad.

`npm run dev` ejecuta la tienda dentro del runtime de Cloudflare (workerd), igual que en producción. La propuesta de guía visual se ve en http://localhost:5173/guia-visual. Para comprobar que Supabase está bien conectado, abre http://localhost:5173/api/estado: debe responder `"supabase": { "estado": "ok" }`.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compila la tienda para Cloudflare Workers |
| `npm run preview` | Compila y sirve el resultado en local, como en producción |
| `npm run typecheck` | Genera los tipos (Cloudflare y rutas) y comprueba TypeScript |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier (escribe / solo comprueba) |
| `npm test` | Tests unitarios con Vitest |
| `npm run deploy` | Compila y publica en Cloudflare a mano con Wrangler |

GitHub Actions (`.github/workflows/comprobaciones.yml`) ejecuta tipos, lint, formato, tests y build en cada PR.

## Configurar Supabase (una vez)

1. Crea un proyecto en https://supabase.com/dashboard (región Europa, por ejemplo `eu-west-3` París).
2. En **Project Settings > API** copia la **Project URL** y la **Publishable key**.
3. Ponlas en `.dev.vars` para trabajar en local y en `vars` de `wrangler.jsonc` para Cloudflare. Son públicas (las ve el navegador); la seguridad la da Row Level Security.
4. Nunca subas la `secret key` / `service_role`: va solo en los secretos de Cloudflare y de las Edge Functions.

## Pagos con Stripe (modo test)

Las funciones de pago (`crear-sesion-checkout`, `webhook-stripe` y `consultar-pedido`) son Supabase Edge Functions en Deno y se prueban contra el proyecto de desarrollo en la nube (`jqasywiudiwiilognbde`) usando exclusivamente el modo test de Stripe.

1. Crea `supabase/.env` copiando `supabase/.env.example` (ya está ignorado por Git) y rellena `STRIPE_CLAVE_SECRETA` (`sk_test_...`), `ORIGENES_CHECKOUT` y `URL_TIENDA` (en desarrollo: `http://localhost:5173`).
2. Instala [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) y [Stripe CLI](https://docs.stripe.com/stripe-cli).
3. Inicia sesión y enlaza el proyecto:

```bash
supabase login
supabase link --project-ref jqasywiudiwiilognbde
```

4. Sube los secretos y despliega las tres Edge Functions (`supabase/config.toml` ya declara `verify_jwt = false`):

```bash
supabase secrets set --env-file supabase/.env
supabase functions deploy crear-sesion-checkout webhook-stripe consultar-pedido
```

5. Arranca la escucha del webhook con Stripe CLI:

```bash
stripe listen --forward-to https://jqasywiudiwiilognbde.supabase.co/functions/v1/webhook-stripe
```

> **Importante:** el secreto `whsec_...` que muestra `stripe listen` es **distinto** del del panel de Stripe. Pon ese valor en `STRIPE_SECRETO_WEBHOOK` dentro de `supabase/.env` y vuelve a ejecutar `supabase secrets set --env-file supabase/.env` antes de probar un pago.

6. Para que el checkout acepte las variantes de prueba, ejecuta a mano `supabase/seed_pruebas_pago.sql` en el Editor SQL de Supabase Studio (contiene al final, comentado, el `DELETE` para limpiarlo antes de EPIC8).
7. En Stripe Checkout (modo test), usa la tarjeta de prueba `4242 4242 4242 4242` con cualquier fecha futura y CVC.

## Desplegar en Cloudflare (una vez)

Recomendado: **Workers Builds**, que despliega solo desde GitHub.

1. En https://dash.cloudflare.com ve a **Workers & Pages > Create > Import a repository** y elige `Pablobc1208/TiendaPatronaje`.
2. Comando de build: `npm run build`. Comando de despliegue: `npx wrangler deploy`. Rama de producción: `main`.
3. Activa las builds de otras ramas para tener una URL de prueba por cada PR.

Cada push a `main` queda publicado en `https://tienda-patronaje.<tu-subdominio>.workers.dev`. El dominio propio se decide en EPIC8.

## Estructura

```
app/                  # React Router: rutas, componentes y lógica
  routes/             # páginas y endpoints (ver app/routes.ts)
  componentes/        # componentes de interfaz reutilizables
  lib/                # cliente Supabase, configuración, utilidades
  root.tsx            # documento HTML, layout y página de error
workers/app.ts        # punto de entrada del Worker de Cloudflare
supabase/             # migraciones SQL, Edge Functions y datos de prueba
tests/                # preparación de Vitest y tests e2e (Playwright, EPIC3)
public/               # ficheros estáticos (robots.txt, favicon…)
wrangler.jsonc        # configuración del Worker
```
