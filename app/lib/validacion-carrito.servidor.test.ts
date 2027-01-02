import { describe, expect, it, vi } from "vitest";

import type { ClienteSupabase } from "./catalogo.servidor";
import { leerIdsCarrito, validarVariantes } from "./validacion-carrito.servidor";

function uuidPrueba(numero: number): string {
  return `00000000-0000-4000-8000-${String(numero).padStart(12, "0")}`;
}

function crearClienteSimulado(respuesta: { data: unknown; error: { message: string } | null }) {
  const llamadas = { tablas: [] as string[], selects: [] as string[], eqs: [] as [string, unknown][] };
  const consulta = {
    select: vi.fn((campos: string) => {
      llamadas.selects.push(campos);
      return consulta;
    }),
    in: vi.fn(() => consulta),
    eq: vi.fn((campo: string, valor: unknown) => {
      llamadas.eqs.push([campo, valor]);
      return Promise.resolve(respuesta);
    }),
  };
  const from = vi.fn((tabla: string) => {
    llamadas.tablas.push(tabla);
    return consulta;
  });
  return { supabase: { from } as unknown as ClienteSupabase, from, llamadas };
}

describe("leerIdsCarrito", () => {
  it("recorta espacios, descarta no-UUID y deduplica sin distinguir mayúsculas", () => {
    const id1 = uuidPrueba(1);
    const id2 = uuidPrueba(2);
    const url = new URL(
      `https://tiendapatronaje.es/api/carrito/validar?ids= ${id1.toUpperCase()} , no-es-uuid, , ${id1}, ${id2}, 123 `,
    );

    expect(leerIdsCarrito(url)).toEqual([id1, id2]);
  });

  it("limita la lista a 50 UUIDs como máximo", () => {
    const sesenta = Array.from({ length: 60 }, (_, i) => uuidPrueba(i + 1));
    const url = new URL(`https://tiendapatronaje.es/api/carrito/validar?ids=${sesenta.join(",")}`);

    const resultado = leerIdsCarrito(url);
    expect(resultado).toHaveLength(50);
    expect(resultado[0]).toBe(uuidPrueba(1));
    expect(resultado[49]).toBe(uuidPrueba(50));
  });

  it("devuelve [] cuando falta el parámetro ids o está vacío", () => {
    expect(leerIdsCarrito(new URL("https://tiendapatronaje.es/api/carrito/validar"))).toEqual([]);
    expect(leerIdsCarrito(new URL("https://tiendapatronaje.es/api/carrito/validar?ids=,,,"))).toEqual([]);
  });
});

describe("validarVariantes", () => {
  it("no consulta Supabase cuando la lista de ids está vacía", async () => {
    const cliente = crearClienteSimulado({ data: [], error: null });
    const resultado = await validarVariantes(cliente.supabase, []);

    expect(resultado).toEqual([]);
    expect(cliente.from).not.toHaveBeenCalled();
  });

  it("conserva el orden pedido, marca inexistentes/inactivos como disponible: false y no toca archivos_variante", async () => {
    const idActiva = uuidPrueba(1);
    const idInactiva = uuidPrueba(2);
    const idInexistente = uuidPrueba(3);
    const cliente = crearClienteSimulado({
      data: [
        {
          id: idInactiva,
          talla: "40",
          precio_centimos: 1200,
          producto: { nombre: "Inactivo", slug: "inactivo", activo: false },
        },
        {
          id: idActiva,
          talla: "38",
          precio_centimos: 1250,
          producto: { nombre: "Vestido nejas", slug: "vestido-nejas", activo: true },
        },
      ],
      error: null,
    });

    const resultado = await validarVariantes(cliente.supabase, [idInexistente, idActiva, idInactiva]);

    expect(resultado).toEqual([
      { variante_id: idInexistente, disponible: false },
      {
        variante_id: idActiva,
        disponible: true,
        nombre: "Vestido nejas",
        slug: "vestido-nejas",
        talla: "38",
        precio_centimos: 1250,
      },
      { variante_id: idInactiva, disponible: false },
    ]);
    expect(cliente.llamadas.tablas).toEqual(["variantes_producto"]);
    expect(cliente.llamadas.selects[0]).not.toContain("archivos_variante");
    expect(cliente.llamadas.selects[0]).not.toContain("ruta_pdf");
    expect(cliente.llamadas.eqs).toContainEqual(["producto.activo", true]);
  });

  it("lanza un error si Supabase falla en vez de devolver disponible: false", async () => {
    const cliente = crearClienteSimulado({ data: null, error: { message: "fallo de conexión" } });

    await expect(validarVariantes(cliente.supabase, [uuidPrueba(1)])).rejects.toThrow("fallo de conexión");
  });
});
