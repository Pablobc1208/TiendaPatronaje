import { contextoCloudflare } from "~/lib/contexto";
import { crearClienteSupabaseServidor } from "~/lib/supabase.servidor";
import { leerIdsCarrito, validarVariantes } from "~/lib/validacion-carrito.servidor";

import type { Route } from "./+types/api.carrito.validar";

const MENSAJE_ERROR_VALIDACION = "No hemos podido comprobar tu carrito. Inténtalo de nuevo en unos minutos.";

/**
 * GET /api/carrito/validar?ids=uuid1,uuid2: revalida disponibilidad y precios actuales con la clave pública.
 * No consulta archivos_variante ni devuelve rutas de PDF. Devuelve 503 si Supabase falla.
 */
export async function loader({ request, context }: Route.LoaderArgs): Promise<Response> {
  const { env } = context.get(contextoCloudflare);
  const { supabase, cabeceras } = crearClienteSupabaseServidor(request, env);
  cabeceras.set("Cache-Control", "no-store");

  try {
    const ids = leerIdsCarrito(new URL(request.url));
    const variantes = await validarVariantes(supabase, ids);
    return Response.json({ variantes }, { status: 200, headers: cabeceras });
  } catch (error) {
    console.error("Error al validar el carrito:", error);
    return Response.json(
      { variantes: null, error: MENSAJE_ERROR_VALIDACION },
      { status: 503, headers: cabeceras },
    );
  }
}
