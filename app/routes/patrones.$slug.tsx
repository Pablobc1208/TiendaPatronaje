import { useState, type JSX } from "react";
import { data, isRouteErrorResponse } from "react-router";

import { Boton, EnlaceBoton } from "~/componentes/Boton";
import { DatosTecnicos } from "~/componentes/DatosTecnicos";
import { Etiqueta } from "~/componentes/Etiqueta";
import { ImagenPatron } from "~/componentes/ImagenPatron";
import { MigasDePan } from "~/componentes/MigasDePan";
import { SelectorTalla } from "~/componentes/SelectorTalla";
import { TarjetaProducto } from "~/componentes/TarjetaProducto";
import type { PatronConRelaciones } from "~/lib/catalogo.servidor";
import { obtenerPatronPorSlug, obtenerPatronesRelacionados } from "~/lib/catalogo.servidor";
import { contextoCloudflare } from "~/lib/contexto";
import { formatearResumenTallas, resumirDescripcion } from "~/lib/formato";
import { formatearPrecio } from "~/lib/precios";
import { crearClienteSupabaseServidor } from "~/lib/supabase.servidor";

import type { Route } from "./+types/patrones.$slug";

export interface DatosFichaPatron {
  patron: PatronConRelaciones;
  relacionados: PatronConRelaciones[];
}

function obtenerDescripcionMeta(patron: PatronConRelaciones): string {
  const resumida = patron.descripcion ? resumirDescripcion(patron.descripcion, 155) : "";
  if (resumida !== "") {
    return resumida;
  }
  return `Patrón de costura en PDF «${patron.nombre}» de la categoría ${patron.categoria.nombre} por Clemen Corbacho.`;
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData?.patron) {
    return [
      { title: "Patrón no encontrado | Clemen Corbacho Patronaje" },
      { name: "robots", content: "noindex" },
    ];
  }

  const { patron } = loaderData;
  const titulo = `${patron.nombre} | Clemen Corbacho Patronaje`;
  const descripcion = obtenerDescripcionMeta(patron);

  return [
    { title: titulo },
    { name: "description", content: descripcion },
    { property: "og:title", content: titulo },
    { property: "og:description", content: descripcion },
    { property: "og:type", content: "product" },
    { property: "og:url", content: `/patrones/${patron.slug}` },
  ];
}

export function headers({ loaderHeaders, errorHeaders }: Route.HeadersArgs): Headers {
  return errorHeaders ?? loaderHeaders;
}

async function cargarRelacionadosSeguro(
  supabase: ReturnType<typeof crearClienteSupabaseServidor>["supabase"],
  patron: PatronConRelaciones,
): Promise<PatronConRelaciones[]> {
  try {
    return await obtenerPatronesRelacionados(supabase, patron.categoria_id, patron.id, 4);
  } catch (error) {
    console.error("No se pudieron cargar los patrones relacionados:", error);
    return [];
  }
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

  const relacionados = await cargarRelacionadosSeguro(supabase, patron);

  return data({ patron, relacionados }, { headers: cabeceras });
}

function PrecioPatron({
  precioCentimos,
  esDesde,
}: {
  precioCentimos: number;
  esDesde: boolean;
}): JSX.Element {
  return (
    <p className="flex flex-wrap items-baseline gap-2">
      <span className="text-2xl font-bold text-terracota">
        {esDesde ? `Desde ${formatearPrecio(precioCentimos)}` : formatearPrecio(precioCentimos)}
      </span>
      <span className="text-sm text-tinta-suave">IVA incluido</span>
    </p>
  );
}

function AccionCompraInformativa(): JSX.Element {
  return (
    <div className="space-y-3 pt-1">
      <Boton type="button" variante="principal" anchoCompleto disabled aria-disabled="true">
        Añadir al carrito
      </Boton>
      <p className="text-center text-sm font-medium text-tinta-suave">Muy pronto podrás comprar aquí</p>
      <p className="rounded-tarjeta bg-salvia-claro px-4 py-3 text-sm text-tinta">
        Recibirás el patrón en PDF en tu correo nada más pagar, junto con la factura
      </p>
    </div>
  );
}

function BloqueCompraPatron({
  patron,
  tallaSeleccionada,
  alSeleccionarTalla,
}: {
  patron: PatronConRelaciones;
  tallaSeleccionada: string | null;
  alSeleccionarTalla: (talla: string) => void;
}): JSX.Element {
  const { variantes } = patron;
  const varianteActual = variantes.find((v) => v.talla === tallaSeleccionada);
  const precioMostrado = varianteActual ? varianteActual.precio_centimos : patron.precio_desde_centimos;

  return (
    <div className="space-y-5 border-t border-hilo pt-5">
      <PrecioPatron precioCentimos={precioMostrado} esDesde={!varianteActual} />
      <SelectorTalla
        variantes={variantes}
        tallaSeleccionada={tallaSeleccionada}
        alSeleccionarTalla={alSeleccionarTalla}
      />
      <AccionCompraInformativa />
    </div>
  );
}

function DetalleBasicoPatron({
  patron,
  tallaSeleccionada,
  alSeleccionarTalla,
}: {
  patron: PatronConRelaciones;
  tallaSeleccionada: string | null;
  alSeleccionarTalla: (talla: string) => void;
}): JSX.Element {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-start">
      <ImagenPatron alt={patron.nombre} className="rounded-tarjeta border border-hilo" />
      <div className="space-y-4">
        <Etiqueta>{patron.categoria.nombre}</Etiqueta>
        <h1 className="text-3xl font-bold tracking-tight text-tinta sm:text-4xl">{patron.nombre}</h1>
        {patron.descripcion && (
          <p className="text-base leading-relaxed text-tinta-suave">{patron.descripcion}</p>
        )}
        <BloqueCompraPatron
          patron={patron}
          tallaSeleccionada={tallaSeleccionada}
          alSeleccionarTalla={alSeleccionarTalla}
        />
      </div>
    </div>
  );
}

function ContenidoFichaPatron({ patron }: { patron: PatronConRelaciones }): JSX.Element {
  const [tallaSeleccionada, setTallaSeleccionada] = useState<string | null>(() =>
    patron.variantes.length === 1 ? patron.variantes[0]!.talla : null,
  );

  return (
    <>
      <DetalleBasicoPatron
        patron={patron}
        tallaSeleccionada={tallaSeleccionada}
        alSeleccionarTalla={setTallaSeleccionada}
      />
      <DatosTecnicos patron={patron} tallaSeleccionada={tallaSeleccionada} />
    </>
  );
}

function CuadriculaRelacionados({ relacionados }: { relacionados: PatronConRelaciones[] }): JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
      {relacionados.slice(0, 4).map((patron) => (
        <TarjetaProducto
          key={patron.id}
          nombre={patron.nombre}
          precioDesdeCentimos={patron.precio_desde_centimos}
          tallas={formatearResumenTallas(patron.variantes)}
          nivel={patron.nivel ?? undefined}
          enlace={`/patrones/${patron.slug}`}
        />
      ))}
    </div>
  );
}

function SeccionRelacionados({ relacionados }: { relacionados: PatronConRelaciones[] }): JSX.Element | null {
  if (relacionados.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="titulo-relacionados" className="space-y-6 border-t border-hilo pt-8">
      <h2 id="titulo-relacionados" className="text-2xl font-bold text-tinta">
        También te puede gustar
      </h2>
      <CuadriculaRelacionados relacionados={relacionados} />
    </section>
  );
}

export interface PropsFichaPatron {
  loaderData?: {
    patron: PatronConRelaciones;
    relacionados?: PatronConRelaciones[];
  };
}

/**
 * Ficha completa de producto (AC 5.1-5.7).
 */
export default function FichaPatron({ loaderData }: PropsFichaPatron): JSX.Element {
  if (!loaderData?.patron) {
    return <></>;
  }

  const relacionados = loaderData.relacionados ?? [];

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <MigasDePan categoria={loaderData.patron.categoria} nombrePatron={loaderData.patron.nombre} />
      <ContenidoFichaPatron key={loaderData.patron.id} patron={loaderData.patron} />
      <SeccionRelacionados relacionados={relacionados} />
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
