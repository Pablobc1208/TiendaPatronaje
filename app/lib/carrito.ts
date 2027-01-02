/** Clave de persistencia del carrito en localStorage. */
export const CLAVE_CARRITO_LOCALSTORAGE = "tienda-patronaje:carrito";

/** Línea mínima guardada en el navegador; los precios reales los recalcula el servidor. */
export interface LineaCarrito {
  variante_id: string;
  producto_id: string;
  nombre: string;
  slug: string;
  talla: string;
  precio_centimos: number;
}

/** Resultado al intentar añadir una línea al carrito. */
export interface ResultadoAniadir {
  lineas: LineaCarrito[];
  yaEstaba: boolean;
}

function esTextoNoVacio(valor: unknown): valor is string {
  return typeof valor === "string" && valor.trim() !== "";
}

function esLineaValida(valor: unknown): valor is LineaCarrito {
  if (typeof valor !== "object" || valor === null) return false;
  const registro = valor as Record<string, unknown>;
  return (
    esTextoNoVacio(registro.variante_id) &&
    esTextoNoVacio(registro.producto_id) &&
    esTextoNoVacio(registro.nombre) &&
    esTextoNoVacio(registro.slug) &&
    esTextoNoVacio(registro.talla) &&
    typeof registro.precio_centimos === "number" &&
    Number.isInteger(registro.precio_centimos) &&
    registro.precio_centimos >= 0
  );
}

/** Comprueba si una variante ya existe en el carrito. */
export function estaEnCarrito(lineas: LineaCarrito[], varianteId: string): boolean {
  return lineas.some((linea) => linea.variante_id === varianteId);
}

/**
 * Añade una variante si aún no está en el carrito (máximo 1 unidad por variante).
 * Devuelve el nuevo array (sin mutar el original) e indica si ya estaba añadida.
 */
export function añadirLinea(lineas: LineaCarrito[], nueva: LineaCarrito): ResultadoAniadir {
  if (estaEnCarrito(lineas, nueva.variante_id)) {
    return { lineas, yaEstaba: true };
  }
  return { lineas: [...lineas, nueva], yaEstaba: false };
}

/** Elimina la línea correspondiente a `varianteId` sin mutar el array original. */
export function quitarLinea(lineas: LineaCarrito[], varianteId: string): LineaCarrito[] {
  return lineas.filter((linea) => linea.variante_id !== varianteId);
}

/** Suma los precios en céntimos de todas las líneas del carrito. */
export function totalCentimos(lineas: LineaCarrito[]): number {
  return lineas.reduce((suma, linea) => suma + linea.precio_centimos, 0);
}

/** Serializa las líneas del carrito a texto JSON. */
export function serializar(lineas: LineaCarrito[]): string {
  return JSON.stringify(lineas);
}

function deduplicarLineas(lineas: LineaCarrito[]): LineaCarrito[] {
  const vistas = new Set<string>();
  return lineas.filter((linea) => {
    if (vistas.has(linea.variante_id)) return false;
    vistas.add(linea.variante_id);
    return true;
  });
}

/**
 * Parsea el contenido JSON de localStorage devolviendo solo líneas válidas y sin duplicados.
 * Ante JSON corrupto o con forma inesperada devuelve un array vacío.
 */
export function leerCarrito(texto: string | null): LineaCarrito[] {
  if (!texto) return [];
  try {
    const parsed: unknown = JSON.parse(texto);
    if (!Array.isArray(parsed)) return [];
    return deduplicarLineas(parsed.filter(esLineaValida));
  } catch {
    return [];
  }
}
