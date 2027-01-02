import type { EntradaClienteSupabase } from "./catalogo.servidor";

const MAX_IDS_VALIDACION = 50;
const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resultado público de revalidar una variante del carrito contra Supabase. */
export type VarianteValidada =
  | {
      variante_id: string;
      disponible: true;
      nombre: string;
      slug: string;
      talla: string;
      precio_centimos: number;
    }
  | {
      variante_id: string;
      disponible: false;
    };

interface FilaProductoJoin {
  nombre: string;
  slug: string;
  activo: boolean;
}

interface FilaVarianteJoin {
  id: string;
  talla: string;
  precio_centimos: number;
  producto: FilaProductoJoin | FilaProductoJoin[] | null;
}

function extraerProductoActivo(producto: FilaVarianteJoin["producto"]): FilaProductoJoin | null {
  const fila = Array.isArray(producto) ? producto[0] : producto;
  if (!fila || fila.activo !== true) return null;
  return fila;
}

/**
 * Lee `?ids=uuid1,uuid2` de la URL: recorta espacios, descarta no-UUID, deduplica y limita a 50.
 */
export function leerIdsCarrito(url: URL): string[] {
  const crudo = url.searchParams.get("ids");
  if (!crudo) return [];
  const unicos = new Set<string>();
  for (const parte of crudo.split(",")) {
    const id = parte.trim().toLowerCase();
    if (PATRON_UUID.test(id)) unicos.add(id);
    if (unicos.size >= MAX_IDS_VALIDACION) break;
  }
  return Array.from(unicos);
}

function construirMapaValidadas(filas: FilaVarianteJoin[]): Map<string, VarianteValidada> {
  const mapa = new Map<string, VarianteValidada>();
  for (const fila of filas) {
    const producto = extraerProductoActivo(fila.producto);
    if (!producto) continue;
    mapa.set(fila.id.toLowerCase(), {
      variante_id: fila.id,
      disponible: true,
      nombre: producto.nombre,
      slug: producto.slug,
      talla: fila.talla,
      precio_centimos: fila.precio_centimos,
    });
  }
  return mapa;
}

/**
 * Revalida variantes del carrito usando solo la clave pública y productos activos (sin archivos_variante).
 * Conserva el orden solicitado; ante error de Supabase lanza excepción para distinguirlo de `disponible: false`.
 */
export async function validarVariantes(
  cliente: EntradaClienteSupabase,
  ids: string[],
): Promise<VarianteValidada[]> {
  if (ids.length === 0) return [];
  const supabase = "supabase" in cliente ? cliente.supabase : cliente;
  const { data, error } = await supabase
    .from("variantes_producto")
    .select("id, talla, precio_centimos, producto:productos!inner(nombre, slug, activo)")
    .in("id", ids)
    .eq("producto.activo", true);

  if (error) {
    throw new Error(`Error al validar variantes del carrito: ${error.message}`);
  }

  const mapa = construirMapaValidadas((data ?? []) as FilaVarianteJoin[]);
  return ids.map((id) => mapa.get(id.toLowerCase()) ?? { variante_id: id, disponible: false });
}
