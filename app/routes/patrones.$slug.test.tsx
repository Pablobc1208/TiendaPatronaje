import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PatronConRelaciones } from "~/lib/catalogo.servidor";
import * as catalogoServidor from "~/lib/catalogo.servidor";
import * as supabaseServidor from "~/lib/supabase.servidor";

import FichaPatron, { ErrorBoundary, headers, loader } from "./patrones.$slug";

const patronMock: PatronConRelaciones = {
  id: "p-1",
  categoria_id: "cat-1",
  nombre: "Vestido flamenca de nejas",
  slug: "vestido-flamenca-nejas",
  descripcion: "Vestido de nejas ideal para flamenca o vestido de vuelo.",
  tela_recomendada: null,
  metraje: null,
  nivel: null,
  margen_costura: false,
  activo: true,
  creado_en: "2026-11-20T12:00:00Z",
  categoria: {
    id: "cat-1",
    nombre: "Flamenca",
    slug: "flamenca",
    creada_en: "2026-11-20T10:00:00Z",
  },
  variantes: [
    {
      id: "v-1",
      producto_id: "p-1",
      talla: "42",
      precio_centimos: 1250,
      hojas_a4: null,
      medidas: null,
      creada_en: "2026-11-20T10:00:00Z",
    },
  ],
  precio_desde_centimos: 1250,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ficha de patrón (T15 - AC 5.1 básico, AC 5.2)", () => {
  it("el loader devuelve el patrón y las cabeceras de Supabase cuando el slug existe y está activo", async () => {
    const cabecerasSupabase = new Headers();
    cabecerasSupabase.append("Set-Cookie", "sb-sesion=ok; Path=/");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: cabecerasSupabase,
    });
    vi.spyOn(catalogoServidor, "obtenerPatronPorSlug").mockResolvedValue(patronMock);

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones/vestido-flamenca-nejas"),
      params: { slug: "vestido-flamenca-nejas" },
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatronPorSlug).toHaveBeenCalledWith(
      expect.anything(),
      "vestido-flamenca-nejas",
    );
    expect(respuesta.data.patron).toEqual(patronMock);
    expect(new Headers(respuesta.init?.headers).get("Set-Cookie")).toBe("sb-sesion=ok; Path=/");
  });

  it("el loader responde con 404 cuando el slug no existe", async () => {
    const cabecerasSupabase = new Headers();
    cabecerasSupabase.append("Set-Cookie", "sb-sesion=ok; Path=/");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: cabecerasSupabase,
    });
    vi.spyOn(catalogoServidor, "obtenerPatronPorSlug").mockResolvedValue(null);

    let errorCapturado: unknown;
    try {
      await loader({
        request: new Request("https://tiendapatronaje.es/patrones/no-existe"),
        params: { slug: "no-existe" },
        context: { get: vi.fn().mockReturnValue({ env: {} }) },
      } as unknown as Parameters<typeof loader>[0]);
    } catch (error) {
      errorCapturado = error;
    }

    expect(errorCapturado).toMatchObject({
      type: "DataWithResponseInit",
      data: null,
      init: { status: 404 },
    });
    const cabecerasError = new Headers(
      (errorCapturado as { init?: { headers?: HeadersInit } }).init?.headers,
    );
    expect(cabecerasError.get("Set-Cookie")).toBe("sb-sesion=ok; Path=/");
  });

  it("el loader responde con 404 cuando el patrón está inactivo (activo = false)", async () => {
    const filtrosAplicados: Record<string, unknown> = {};
    const patronInactivo = { ...patronMock, activo: false };

    const metodosConsulta = {
      select: vi.fn().mockImplementation(() => metodosConsulta),
      eq: vi.fn().mockImplementation((campo: string, valor: unknown) => {
        filtrosAplicados[campo] = valor;
        return metodosConsulta;
      }),
      maybeSingle: vi.fn().mockResolvedValue({ data: patronInactivo, error: null }),
    };

    const supabaseSimulado = {
      from: vi.fn().mockReturnValue(metodosConsulta),
    };

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: supabaseSimulado as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });

    let errorCapturado: unknown;
    try {
      await loader({
        request: new Request("https://tiendapatronaje.es/patrones/vestido-flamenca-nejas"),
        params: { slug: "vestido-flamenca-nejas" },
        context: { get: vi.fn().mockReturnValue({ env: {} }) },
      } as unknown as Parameters<typeof loader>[0]);
    } catch (error) {
      errorCapturado = error;
    }

    expect(filtrosAplicados["activo"]).toBe(true);
    expect(errorCapturado).toMatchObject({
      type: "DataWithResponseInit",
      data: null,
      init: { status: 404 },
    });
  });

  it("headers reenvía errorHeaders si existe y si no loaderHeaders", () => {
    const loaderHeaders = new Headers({ "Set-Cookie": "a=1" });
    const errorHeaders = new Headers({ "Set-Cookie": "b=2" });

    expect(
      headers({ loaderHeaders, errorHeaders: undefined } as unknown as Parameters<typeof headers>[0]),
    ).toBe(loaderHeaders);
    expect(headers({ loaderHeaders, errorHeaders } as unknown as Parameters<typeof headers>[0])).toBe(
      errorHeaders,
    );
  });

  it("el componente pinta nombre (h1), categoría, descripción y el marcador 'Foto pendiente'", () => {
    render(<FichaPatron loaderData={{ patron: patronMock }} />);

    expect(screen.getByRole("heading", { level: 1, name: "Vestido flamenca de nejas" })).toBeInTheDocument();
    expect(screen.getByText("Flamenca")).toBeInTheDocument();
    expect(screen.getByText("Vestido de nejas ideal para flamenca o vestido de vuelo.")).toBeInTheDocument();
    expect(screen.getByText("Foto pendiente")).toBeInTheDocument();
  });

  it("el ErrorBoundary muestra el mensaje 404 en español y el enlace 'Volver al catálogo' a /patrones", () => {
    const error404 = {
      status: 404,
      statusText: "Not Found",
      data: null,
      internal: false,
    };

    render(<ErrorBoundary error={error404} params={{ slug: "inexistente" }} />);

    expect(screen.getByRole("heading", { level: 1, name: "No encontramos este patrón" })).toBeInTheDocument();
    expect(
      screen.getByText("Puede que el patrón ya no esté disponible o que el enlace no sea correcto."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al catálogo" })).toHaveAttribute("href", "/patrones");
  });

  it("el ErrorBoundary relanza otros errores para que lleguen al ErrorBoundary de root", () => {
    const error500 = {
      status: 500,
      statusText: "Internal Server Error",
      data: null,
      internal: false,
    };

    expect(() => ErrorBoundary({ error: error500, params: { slug: "test" } })).toThrow();
    expect(() => ErrorBoundary({ error: new Error("Fallo inesperado"), params: { slug: "test" } })).toThrow(
      "Fallo inesperado",
    );
  });
});
