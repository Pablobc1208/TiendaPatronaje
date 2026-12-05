import type { JSX } from "react";
import { data, isRouteErrorResponse } from "react-router";

import { EnlaceBoton } from "~/componentes/Boton";
import { Etiqueta } from "~/componentes/Etiqueta";
import { ImagenPatron } from "~/componentes/ImagenPatron";
import type { PatronConRelaciones } from "~/lib/catalogo.servidor";
import { obtenerPatronPorSlug } from "~/lib/catalogo.servidor";
import { contextoCloudflare } from "~/lib/contexto";
import { crearClienteSupabaseServidor } from "~/lib/supabase.servidor";

import type { Route } from "./+types/patrones.$slug";

export interface DatosFichaPatron {
  patron: PatronConRelaciones;
}

export function headers({ loaderHeaders, errorHeaders }: Route.HeadersArgs): Headers {
  return errorHeaders ?? loaderHeaders;
}

/**
 * Carga la ficha de un patrón activo a partir de su slug. Responde 404 si no existe o está inactivo.
 */
export async function loader({
  request,
  params,
  context,
}: Route.LoaderArgs): Promise<ReturnType<typeof data<DatosFichaPatron>>> {
  const { env } = context.get(contextoCloudflare);
  const { supabase, cabeceras } = crearClienteSupabaseServidor(request, env);

  const slug = params.slug?.trim();
  const patron = slug ? await obtenerPatronPorSlug(supabase, slug) : null;

  if (!patron) {
    throw data(null, { status: 404, headers: cabeceras });
  }

  return data({ patron }, { headers: cabeceras });
}

function DetalleBasicoPatron({ patron }: { patron: PatronConRelaciones }): JSX.Element {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-start">
      <ImagenPatron alt={patron.nombre} className="rounded-tarjeta border border-hilo" />
      <div className="space-y-4">
        <Etiqueta>{patron.categoria.nombre}</Etiqueta>
        <h1 className="text-3xl font-bold tracking-tight text-tinta sm:text-4xl">{patron.nombre}</h1>
        {patron.descripcion && (
          <p className="text-base leading-relaxed text-tinta-suave">{patron.descripcion}</p>
        )}
      </div>
    </div>
  );
}

export interface PropsFichaPatron {
  loaderData?: DatosFichaPatron;
}

/**
 * Ficha básica de producto (T15). Migas de pan, selector de tallas, datos técnicos y relacionados en T16-T19.
 */
export default function FichaPatron({ loaderData }: PropsFichaPatron): JSX.Element {
  if (!loaderData?.patron) {
    return <></>;
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DetalleBasicoPatron patron={loaderData.patron} />
    </main>
  );
}

/** Respuesta 404 específica en español para patrones inexistentes o inactivos; otros errores suben a root. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps): JSX.Element {
  if (!isRouteErrorResponse(error) || error.status !== 404) {
    throw error;
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full max-w-lg rounded-tarjeta border border-hilo bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-tinta sm:text-3xl">No encontramos este patrón</h1>
        <p className="mt-3 text-base text-tinta-suave">
          Puede que el patrón ya no esté disponible o que el enlace no sea correcto.
        </p>
        <div className="mt-6">
          <EnlaceBoton href="/patrones" variante="principal">
            Volver al catálogo
          </EnlaceBoton>
        </div>
      </div>
    </main>
  );
}
