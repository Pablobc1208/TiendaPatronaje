import { afterEach, describe, expect, it, vi } from "vitest";

import * as supabaseServidor from "~/lib/supabase.servidor";
import * as validacion from "~/lib/validacion-carrito.servidor";

import { loader } from "./api.carrito.validar";

afterEach(() => {
  vi.restoreAllMocks();
});

function crearArgs(url: string) {
  return {
    request: new Request(url),
    params: {},
    context: { get: vi.fn().mockReturnValue({ env: {} }) },
  } as unknown as Parameters<typeof loader>[0];
}

describe("GET /api/carrito/validar (T9, AC 2.4)", () => {
  it("devuelve las variantes validadas con Cache-Control: no-store y las cabeceras de Supabase", async () => {
    const id = "00000000-0000-4000-8000-000000000001";
    const cabeceras = new Headers();
    cabeceras.append("Set-Cookie", "sb-test=ok; Path=/");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras,
    });
    vi.spyOn(validacion, "validarVariantes").mockResolvedValue([
      {
        variante_id: id,
        disponible: true,
        nombre: "Falda evasé",
        slug: "falda-evase",
        talla: "38",
        precio_centimos: 1100,
      },
    ]);

    const respuesta = await loader(crearArgs(`https://tiendapatronaje.es/api/carrito/validar?ids=${id}`));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    expect(respuesta.headers.get("Set-Cookie")).toBe("sb-test=ok; Path=/");
    await expect(respuesta.json()).resolves.toEqual({
      variantes: [
        {
          variante_id: id,
          disponible: true,
          nombre: "Falda evasé",
          slug: "falda-evase",
          talla: "38",
          precio_centimos: 1100,
        },
      ],
    });
  });

  it("si Supabase falla devuelve 503 con el mensaje en español, no-store y sin filtrar el detalle", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = "00000000-0000-4000-8000-000000000001";

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(validacion, "validarVariantes").mockRejectedValue(new Error("timeout interno DB"));

    const respuesta = await loader(crearArgs(`https://tiendapatronaje.es/api/carrito/validar?ids=${id}`));

    expect(respuesta.status).toBe(503);
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    const cuerpo = await respuesta.json();
    expect(cuerpo).toEqual({
      variantes: null,
      error: "No hemos podido comprobar tu carrito. Inténtalo de nuevo en unos minutos.",
    });
    expect(JSON.stringify(cuerpo)).not.toContain("timeout interno DB");
    expect(consola).toHaveBeenCalled();
  });
});
