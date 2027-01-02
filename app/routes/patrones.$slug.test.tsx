import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLAVE_CARRITO_LOCALSTORAGE } from "~/lib/carrito";
import { ProveedorCarrito } from "~/lib/carrito-contexto";
import type { PatronConRelaciones } from "~/lib/catalogo.servidor";
import * as catalogoServidor from "~/lib/catalogo.servidor";
import * as supabaseServidor from "~/lib/supabase.servidor";

import FichaPatron, { ErrorBoundary, headers, loader, meta } from "./patrones.$slug";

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

function renderizarFicha(loaderData: { patron: PatronConRelaciones; relacionados?: PatronConRelaciones[] }) {
  return render(
    <MemoryRouter>
      <ProveedorCarrito>
        <FichaPatron loaderData={loaderData} />
      </ProveedorCarrito>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ficha de patrón (AC 5.1-5.6)", () => {
  it("el loader devuelve el patrón y las cabeceras de Supabase cuando el slug existe y está activo", async () => {
    const cabecerasSupabase = new Headers();
    cabecerasSupabase.append("Set-Cookie", "sb-sesion=ok; Path=/");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: cabecerasSupabase,
    });
    vi.spyOn(catalogoServidor, "obtenerPatronPorSlug").mockResolvedValue(patronMock);
    vi.spyOn(catalogoServidor, "obtenerPatronesRelacionados").mockResolvedValue([]);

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

  it("el componente pinta migas de pan, nombre (h1), categoría, descripción y el marcador 'Foto pendiente'", () => {
    renderizarFicha({ patron: patronMock });

    expect(screen.getByRole("navigation", { name: "Migas de pan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Flamenca" })).toHaveAttribute(
      "href",
      "/patrones?categoria=flamenca",
    );
    expect(screen.getByRole("heading", { level: 1, name: "Vestido flamenca de nejas" })).toBeInTheDocument();
    expect(screen.getAllByText("Flamenca").length).toBeGreaterThanOrEqual(2);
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

describe("Ficha de patrón (T16 - AC 5.1: meta y Open Graph)", () => {
  it("genera title, description recortada sin partir palabras y etiquetas Open Graph", () => {
    const descripcionLarga =
      "Vestido de flamenca con nejas ideal para confección a medida. Incluye costadillos delante y detrás, escote en pico, costura central y manga transformada lista para añadir volantes.";

    const descriptores = meta({
      loaderData: { patron: { ...patronMock, descripcion: descripcionLarga } },
    } as unknown as Parameters<typeof meta>[0]);

    const tituloEsperado = "Vestido flamenca de nejas | Clemen Corbacho Patronaje";
    const metaDesc = descriptores.find((d) => "name" in d && d.name === "description") as
      { name: string; content: string } | undefined;

    expect(descriptores).toContainEqual({ title: tituloEsperado });
    expect(metaDesc).toBeDefined();
    expect(metaDesc!.content.endsWith("…")).toBe(true);
    expect(metaDesc!.content.length).toBeLessThanOrEqual(155);
    expect(metaDesc!.content).not.toContain("añadir");
    expect(descriptores).toContainEqual({ property: "og:title", content: tituloEsperado });
    expect(descriptores).toContainEqual({ property: "og:description", content: metaDesc!.content });
    expect(descriptores).toContainEqual({ property: "og:type", content: "product" });
    expect(descriptores.some((d) => "property" in d && d.property === "og:url")).toBe(false);
  });

  it("usa una descripción genérica con nombre y categoría si el patrón no tiene descripción", () => {
    const descriptores = meta({
      loaderData: { patron: { ...patronMock, descripcion: null } },
    } as unknown as Parameters<typeof meta>[0]);

    const descEsperada =
      "Patrón de costura en PDF «Vestido flamenca de nejas» de la categoría Flamenca por Clemen Corbacho.";

    expect(descriptores).toContainEqual({ name: "description", content: descEsperada });
    expect(descriptores).toContainEqual({ property: "og:description", content: descEsperada });
  });

  it("devuelve título 404 y robots noindex cuando no hay datos del patrón", () => {
    const descriptores = meta({
      loaderData: undefined,
    } as unknown as Parameters<typeof meta>[0]);

    expect(descriptores).toEqual([
      { title: "Patrón no encontrado | Clemen Corbacho Patronaje" },
      { name: "robots", content: "noindex" },
    ]);
  });
});

describe("Ficha de patrón (T17 - AC 5.3 y AC 5.4: Selector de tallas y bloque de compra)", () => {
  const patronVariasTallas: PatronConRelaciones = {
    ...patronMock,
    variantes: [
      {
        id: "v-42",
        producto_id: "p-1",
        talla: "42",
        precio_centimos: 1250,
        hojas_a4: null,
        medidas: null,
        creada_en: "2026-11-20T10:00:00Z",
      },
      {
        id: "v-38",
        producto_id: "p-1",
        talla: "38",
        precio_centimos: 1050,
        hojas_a4: null,
        medidas: null,
        creada_en: "2026-11-20T10:00:00Z",
      },
    ],
    precio_desde_centimos: 1050,
  };

  it("con varias tallas muestra 'Desde <precio mínimo>' sin preseleccionar y actualiza el precio al elegir talla", () => {
    renderizarFicha({ patron: patronVariasTallas });

    expect(screen.getByText("Desde 10,50 €")).toBeInTheDocument();
    expect(screen.getByText("IVA incluido")).toBeInTheDocument();

    const radio38 = screen.getByRole("radio", { name: "38" });
    const radio42 = screen.getByRole("radio", { name: "42" });
    expect(radio38).not.toBeChecked();
    expect(radio42).not.toBeChecked();
    expect(radio38.getAttribute("name")).toBeTruthy();
    expect(radio38.getAttribute("name")).toBe(radio42.getAttribute("name"));

    fireEvent.click(radio42);

    expect(radio42).toBeChecked();
    expect(radio38).not.toBeChecked();
    expect(screen.getByText("12,50 €")).toBeInTheDocument();
    expect(screen.queryByText(/Desde/i)).toBeNull();
  });

  it("con una sola talla no muestra selector y muestra directamente su precio", () => {
    renderizarFicha({ patron: patronMock });

    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText(/Talla:/i)).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("12,50 €")).toBeInTheDocument();
    expect(screen.queryByText(/Desde/i)).toBeNull();
    expect(screen.getByRole("button", { name: "Añadir al carrito" })).toBeEnabled();
  });

  it("activa 'Añadir al carrito' al elegir talla, guarda en localStorage y mantiene el aviso de PDF y factura (AC 2.1, AC 5.4)", () => {
    renderizarFicha({ patron: patronVariasTallas });

    const botonInicial = screen.getByRole("button", { name: "Añadir al carrito" });
    expect(botonInicial).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Elige una talla para añadirlo al carrito");
    expect(screen.queryByText("Muy pronto podrás comprar aquí")).toBeNull();
    expect(
      screen.getByText("Recibirás el patrón en PDF en tu correo nada más pagar, junto con la factura"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "42" }));
    const botonActivo = screen.getByRole("button", { name: "Añadir al carrito" });
    expect(botonActivo).toBeEnabled();

    fireEvent.click(botonActivo);
    expect(screen.getByRole("status")).toHaveTextContent("Añadido al carrito");
    expect(screen.getByRole("link", { name: "Ver carrito" })).toHaveAttribute("href", "/carrito");
    expect(JSON.parse(window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE) ?? "[]")).toHaveLength(1);
  });
});

describe("Ficha de patrón (T18 - AC 5.5: Datos técnicos por patrón y talla)", () => {
  it("actualiza hojas A4 y la fila de medidas al elegir una talla en la ficha", () => {
    const patronCompleto: PatronConRelaciones = {
      ...patronMock,
      nivel: "Fácil",
      margen_costura: false,
      tela_recomendada: "Popelín de algodón",
      metraje: "2,2 m",
      variantes: [
        {
          id: "v-38",
          producto_id: "p-1",
          talla: "38",
          precio_centimos: 1200,
          hojas_a4: 24,
          medidas: { cintura: 72, largo_desde_cintura: 102 },
          creada_en: "2026-11-20T10:00:00Z",
        },
        {
          id: "v-42",
          producto_id: "p-1",
          talla: "42",
          precio_centimos: 1200,
          hojas_a4: 28,
          medidas: { cintura: 80, largo_desde_cintura: 105 },
          creada_en: "2026-11-20T10:00:00Z",
        },
      ],
      precio_desde_centimos: 1200,
    };

    renderizarFicha({ patron: patronCompleto });

    // Sin talla elegida: ambas filas en tabla
    expect(screen.getByRole("heading", { level: 2, name: "Detalles del patrón" })).toBeInTheDocument();
    expect(screen.getByText("No incluye margen de costura")).toBeInTheDocument();
    expect(screen.getByText("72 cm")).toBeInTheDocument();
    expect(screen.getByText("80 cm")).toBeInTheDocument();

    // Al pulsar talla 42: muestra 28 hojas y solo las medidas de la 42
    fireEvent.click(screen.getByRole("radio", { name: "42" }));
    expect(screen.getByText("28 hojas")).toBeInTheDocument();
    expect(screen.getByText("105 cm")).toBeInTheDocument();
    expect(screen.queryByText("72 cm")).toBeNull();
  });
});

describe("Ficha de patrón (T19 - AC 5.6: Productos relacionados)", () => {
  const crearRelacionado = (numero: number): PatronConRelaciones => ({
    ...patronMock,
    id: `rel-${numero}`,
    nombre: `Patrón relacionado ${numero}`,
    slug: `patron-relacionado-${numero}`,
  });

  it("el loader pide hasta 4 relacionados de la misma categoría excluyendo el patrón actual", async () => {
    const relacionadosMock = [crearRelacionado(1), crearRelacionado(2)];

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatronPorSlug").mockResolvedValue(patronMock);
    vi.spyOn(catalogoServidor, "obtenerPatronesRelacionados").mockResolvedValue(relacionadosMock);

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones/vestido-flamenca-nejas"),
      params: { slug: "vestido-flamenca-nejas" },
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatronesRelacionados).toHaveBeenCalledWith(
      expect.anything(),
      "cat-1",
      "p-1",
      4,
    );
    expect(respuesta.data.relacionados).toEqual(relacionadosMock);
  });

  it("si falla la consulta de relacionados, registra el error y la ficha carga igual con lista vacía", async () => {
    const consolaError = vi.spyOn(console, "error").mockImplementation(() => {});

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatronPorSlug").mockResolvedValue(patronMock);
    vi.spyOn(catalogoServidor, "obtenerPatronesRelacionados").mockRejectedValue(
      new Error("Error de conexión"),
    );

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones/vestido-flamenca-nejas"),
      params: { slug: "vestido-flamenca-nejas" },
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
    } as unknown as Parameters<typeof loader>[0]);

    expect(respuesta.data.patron).toEqual(patronMock);
    expect(respuesta.data.relacionados).toEqual([]);
    expect(consolaError).toHaveBeenCalled();
  });

  it("pinta la sección 'También te puede gustar' con hasta 4 tarjetas enlazadas a su ficha", () => {
    const cincoRelacionados = [1, 2, 3, 4, 5].map(crearRelacionado);

    renderizarFicha({ patron: patronMock, relacionados: cincoRelacionados });

    expect(screen.getByRole("heading", { level: 2, name: "También te puede gustar" })).toBeInTheDocument();

    for (const num of [1, 2, 3, 4]) {
      expect(screen.getByText(`Patrón relacionado ${num}`)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: new RegExp(`Patrón relacionado ${num}`) })).toHaveAttribute(
        "href",
        `/patrones/patron-relacionado-${num}`,
      );
    }
    expect(screen.queryByText("Patrón relacionado 5")).toBeNull();
  });

  it("no pinta la sección de relacionados cuando la lista está vacía", () => {
    renderizarFicha({ patron: patronMock, relacionados: [] });

    expect(screen.queryByRole("heading", { level: 2, name: "También te puede gustar" })).toBeNull();
  });
});
