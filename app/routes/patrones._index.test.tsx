import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Categoria, PatronConRelaciones } from "~/lib/catalogo.servidor";
import * as catalogoServidor from "~/lib/catalogo.servidor";
import * as supabaseServidor from "~/lib/supabase.servidor";

import CatalogoPatrones, { type DatosCatalogo, headers, loader, meta } from "./patrones._index";

const categoriasMock: Categoria[] = [
  { id: "1", nombre: "Flamenca", slug: "flamenca", creada_en: "2026-11-20" },
  { id: "2", nombre: "Señora", slug: "senora", creada_en: "2026-11-20" },
];

const patronesMock: PatronConRelaciones[] = [
  {
    id: "p-1",
    categoria_id: "1",
    nombre: "Vestido flamenca de nejas",
    slug: "vestido-flamenca-nejas",
    descripcion: "Descripción",
    tela_recomendada: null,
    metraje: null,
    nivel: "Intermedio",
    margen_costura: true,
    activo: true,
    creado_en: "2026-11-20T12:00:00Z",
    categoria: categoriasMock[0]!,
    variantes: [
      {
        id: "v-1",
        producto_id: "p-1",
        talla: "42",
        precio_centimos: 1250,
        hojas_a4: 38,
        medidas: null,
        creada_en: "2026-11-20",
      },
    ],
    precio_desde_centimos: 1250,
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

function renderizarCatalogo(loaderData: DatosCatalogo) {
  const Stub = createRoutesStub([
    {
      path: "/patrones",
      Component: () => <CatalogoPatrones loaderData={loaderData} />,
    },
  ]);

  return render(<Stub initialEntries={["/patrones"]} />);
}

describe("Catálogo (T8 - AC 3.1: Configuración de ruta y loader básico)", () => {
  it("exporta metadatos con el título del catálogo", () => {
    const descriptores = meta({} as Parameters<typeof meta>[0]);
    expect(descriptores).toEqual([
      { title: "Catálogo de patrones | Clemen Corbacho Patronaje" },
      {
        name: "description",
        content: "Explora la colección completa de patrones de costura en PDF de Clemen Corbacho.",
      },
    ]);
  });

  it("el loader obtiene patrones, categorías y tallas disponibles aplicando filtros de URL", async () => {
    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["38", "42"]);

    const contextoFalso = {
      get: vi.fn().mockReturnValue({ env: {} }),
    };

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?categoria=flamenca"),
      context: contextoFalso,
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatrones).toHaveBeenCalledWith(expect.anything(), {
      categoriaSlug: "flamenca",
      talla: undefined,
      orden: undefined,
      busqueda: undefined,
    });
    expect(catalogoServidor.obtenerCategorias).toHaveBeenCalled();
    expect(catalogoServidor.obtenerTallasDisponibles).toHaveBeenCalled();

    expect(respuesta.data.patrones).toEqual(patronesMock);
    expect(respuesta.data.filtros.categoria).toBe("flamenca");
  });

  it("el loader propaga los parámetros de talla y ordenación (AC 3.2, AC 3.3)", async () => {
    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["38", "42"]);

    const contextoFalso = {
      get: vi.fn().mockReturnValue({ env: {} }),
    };

    const respuesta = await loader({
      request: new Request(
        "https://tiendapatronaje.es/patrones?categoria=flamenca&talla=42&orden=precio-asc",
      ),
      context: contextoFalso,
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatrones).toHaveBeenCalledWith(expect.anything(), {
      categoriaSlug: "flamenca",
      talla: "42",
      orden: "precio-asc",
      busqueda: undefined,
    });

    expect(respuesta.data.filtros.talla).toBe("42");
    expect(respuesta.data.filtros.orden).toBe("precio-asc");
  });

  it("renderiza el encabezado del catálogo, buscador, pestañas, chips, ordenación y tarjetas de patrones", () => {
    renderizarCatalogo({
      patrones: patronesMock,
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: {},
    });

    expect(screen.getByRole("heading", { level: 1, name: /catálogo de patrones/i })).toBeInTheDocument();
    expect(
      screen.getByText("Patrones de costura en PDF, claros, bien explicados y fáciles de usar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: /buscar patrones/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buscar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Todas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Flamenca" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "42" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /ordenar por/i })).toBeInTheDocument();
    expect(screen.getByText("Vestido flamenca de nejas")).toBeInTheDocument();
    expect(screen.getByText("12,50 €")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /vestido flamenca de nejas/i })).toHaveAttribute(
      "href",
      "/patrones/vestido-flamenca-nejas",
    );
  });

  it("muestra el mensaje de estado sin resultados y botón 'Quitar filtros' cuando la lista está vacía (AC 3.4)", () => {
    renderizarCatalogo({
      patrones: [],
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: { categoria: "flamenca", talla: "36" },
    });

    expect(
      screen.getByText("No encontramos ningún patrón con los filtros seleccionados."),
    ).toBeInTheDocument();
    const enlaceQuitarFiltros = screen.getByRole("link", { name: /quitar filtros/i });
    expect(enlaceQuitarFiltros).toBeInTheDocument();
    expect(enlaceQuitarFiltros).toHaveAttribute("href", "/patrones");
  });
});

describe("Catálogo (T12 - AC 4.1: Búsqueda en /patrones)", () => {
  it("el loader pasa el término ?q= limpio a obtenerPatrones y lo conserva en filtros.busqueda", async () => {
    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["42"]);

    const contextoFalso = {
      get: vi.fn().mockReturnValue({ env: {} }),
    };

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?q=%20flamenca%20"),
      context: contextoFalso,
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatrones).toHaveBeenCalledWith(expect.anything(), {
      categoriaSlug: undefined,
      talla: undefined,
      orden: undefined,
      busqueda: "flamenca",
    });
    expect(respuesta.data.filtros.busqueda).toBe("flamenca");
  });

  it("el loader trata ?q= vacío o con solo espacios como sin búsqueda", async () => {
    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["42"]);

    const contextoFalso = {
      get: vi.fn().mockReturnValue({ env: {} }),
    };

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?q=%20%20%20"),
      context: contextoFalso,
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatrones).toHaveBeenCalledWith(expect.anything(), {
      categoriaSlug: undefined,
      talla: undefined,
      orden: undefined,
      busqueda: undefined,
    });
    expect(respuesta.data.filtros.busqueda).toBeUndefined();
  });

  it("el loader ejecuta la RPC buscar_patrones en Supabase cuando hay término de búsqueda", async () => {
    const rpcLlamadas: Array<{ nombre: string; args: unknown }> = [];

    const crearConstructor = (datos: unknown) => {
      const promesa = Promise.resolve({ data: datos, error: null });
      const metodos = {
        select: vi.fn().mockImplementation(() => metodos),
        eq: vi.fn().mockImplementation(() => metodos),
        order: vi.fn().mockImplementation(() => metodos),
        then: promesa.then.bind(promesa),
      };
      return metodos;
    };

    const supabaseSimulado = {
      from: vi.fn().mockImplementation((tabla: string) => {
        if (tabla === "categorias") return crearConstructor(categoriasMock);
        if (tabla === "variantes_producto") return crearConstructor([{ talla: "42" }]);
        return crearConstructor(patronesMock);
      }),
      rpc: vi.fn().mockImplementation((nombre: string, args: unknown) => {
        rpcLlamadas.push({ nombre, args });
        return crearConstructor(patronesMock);
      }),
    };

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: supabaseSimulado as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });

    const contextoFalso = {
      get: vi.fn().mockReturnValue({ env: {} }),
    };

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?q=algodon"),
      context: contextoFalso,
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(rpcLlamadas).toEqual([{ nombre: "buscar_patrones", args: { termino: "algodon" } }]);
    expect(respuesta.data.patrones).toEqual(patronesMock);
  });

  it("muestra el buscador con el valor actual de ?q= y los filtros activos ocultos", () => {
    renderizarCatalogo({
      patrones: patronesMock,
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: { categoria: "flamenca", talla: "42", orden: "precio-asc", busqueda: "algodon" },
    });

    const campo = screen.getByRole("searchbox", { name: /buscar patrones/i });
    expect(campo).toHaveValue("algodon");

    const formulario = campo.closest("form");
    expect(formulario?.querySelector<HTMLInputElement>('input[name="categoria"]')?.value).toBe("flamenca");
    expect(formulario?.querySelector<HTMLInputElement>('input[name="talla"]')?.value).toBe("42");
    expect(formulario?.querySelector<HTMLInputElement>('input[name="orden"]')?.value).toBe("precio-asc");
  });
});

describe("Catálogo (T13 - AC 4.2: noindex en búsquedas y combinación con filtros)", () => {
  it("meta añade robots noindex, follow cuando hay búsqueda activa", () => {
    const descriptores = meta({
      loaderData: {
        patrones: patronesMock,
        categorias: categoriasMock,
        tallasDisponibles: ["42"],
        filtros: { busqueda: "falda" },
      },
    } as unknown as Parameters<typeof meta>[0]);

    expect(descriptores).toContainEqual({ name: "robots", content: "noindex, follow" });
  });

  it("meta no añade robots cuando no hay búsqueda activa", () => {
    const descriptores = meta({
      loaderData: {
        patrones: patronesMock,
        categorias: categoriasMock,
        tallasDisponibles: ["42"],
        filtros: { categoria: "flamenca" },
      },
    } as unknown as Parameters<typeof meta>[0]);

    expect(descriptores.find((d) => "name" in d && d.name === "robots")).toBeUndefined();
  });

  it("loader añade cabecera X-Robots-Tag: noindex, follow cuando hay búsqueda y conserva las cabeceras de Supabase", async () => {
    const cabecerasSupabase = new Headers();
    cabecerasSupabase.append("Set-Cookie", "sb-sesion=valor123; Path=/; HttpOnly");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: cabecerasSupabase,
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["42"]);

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?q=vestido"),
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    const cabecerasRespuesta = new Headers(respuesta.init?.headers);
    expect(cabecerasRespuesta.get("X-Robots-Tag")).toBe("noindex, follow");
    expect(cabecerasRespuesta.get("Set-Cookie")).toBe("sb-sesion=valor123; Path=/; HttpOnly");
  });

  it("loader no añade X-Robots-Tag sin búsqueda y conserva las cabeceras de Supabase", async () => {
    const cabecerasSupabase = new Headers();
    cabecerasSupabase.append("Set-Cookie", "sb-sesion=valor123; Path=/; HttpOnly");

    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: cabecerasSupabase,
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["42"]);

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?categoria=flamenca&q=%20%20"),
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    const cabecerasRespuesta = new Headers(respuesta.init?.headers);
    expect(cabecerasRespuesta.get("X-Robots-Tag")).toBeNull();
    expect(cabecerasRespuesta.get("Set-Cookie")).toBe("sb-sesion=valor123; Path=/; HttpOnly");
  });

  it("headers reenvía las cabeceras del loader a la respuesta HTTP", () => {
    const loaderHeaders = new Headers({
      "X-Robots-Tag": "noindex, follow",
      "Set-Cookie": "sb-sesion=valor123; Path=/",
    });

    const resultado = headers({ loaderHeaders } as unknown as Parameters<typeof headers>[0]);
    expect(resultado).toBe(loaderHeaders);
  });

  it("loader combina ?q=, ?categoria= y ?talla= al consultar obtenerPatrones", async () => {
    vi.spyOn(supabaseServidor, "crearClienteSupabaseServidor").mockReturnValue({
      supabase: {} as unknown as supabaseServidor.ClienteSupabaseServidor["supabase"],
      cabeceras: new Headers(),
    });
    vi.spyOn(catalogoServidor, "obtenerPatrones").mockResolvedValue(patronesMock);
    vi.spyOn(catalogoServidor, "obtenerCategorias").mockResolvedValue(categoriasMock);
    vi.spyOn(catalogoServidor, "obtenerTallasDisponibles").mockResolvedValue(["38", "42"]);

    const respuesta = await loader({
      request: new Request("https://tiendapatronaje.es/patrones?q=vestido&categoria=flamenca&talla=42"),
      context: { get: vi.fn().mockReturnValue({ env: {} }) },
      params: {},
    } as unknown as Parameters<typeof loader>[0]);

    expect(catalogoServidor.obtenerPatrones).toHaveBeenCalledWith(expect.anything(), {
      categoriaSlug: "flamenca",
      talla: "42",
      orden: undefined,
      busqueda: "vestido",
    });
    expect(respuesta.data.filtros).toEqual({
      categoria: "flamenca",
      talla: "42",
      orden: undefined,
      busqueda: "vestido",
    });
  });

  it("los enlaces de PestaniasCategorias y ChipsFiltro conservan q cuando se combinan filtros", () => {
    renderizarCatalogo({
      patrones: patronesMock,
      categorias: categoriasMock,
      tallasDisponibles: ["38", "42"],
      filtros: { categoria: "flamenca", talla: "42", busqueda: "vestido" },
    });

    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute(
      "href",
      "/patrones?talla=42&q=vestido",
    );
    expect(screen.getByRole("link", { name: "Señora" })).toHaveAttribute(
      "href",
      "/patrones?categoria=senora&talla=42&q=vestido",
    );
    expect(screen.getByRole("link", { name: "38" })).toHaveAttribute(
      "href",
      "/patrones?categoria=flamenca&talla=38&q=vestido",
    );
    expect(screen.getByRole("link", { name: "42" })).toHaveAttribute(
      "href",
      "/patrones?categoria=flamenca&q=vestido",
    );
  });
});

describe("Catálogo (T14 - AC 4.3: Estado sin resultados en búsqueda)", () => {
  it("muestra 'No encontramos patrones para «término»' y enlace 'Ver todo el catálogo' a /patrones", () => {
    renderizarCatalogo({
      patrones: [],
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: { busqueda: "terciopelo" },
    });

    expect(screen.getByText("No encontramos patrones para «terciopelo»")).toBeInTheDocument();
    expect(screen.getByText("Revisa cómo lo has escrito o prueba con otra palabra.")).toBeInTheDocument();
    const enlaceVerTodo = screen.getByRole("link", { name: "Ver todo el catálogo" });
    expect(enlaceVerTodo).toHaveAttribute("href", "/patrones");
  });

  it("mantiene el mensaje por filtros (AC 3.4) cuando no hay búsqueda activa", () => {
    renderizarCatalogo({
      patrones: [],
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: { categoria: "caballero", talla: "36" },
    });

    expect(
      screen.getByText("No encontramos ningún patrón con los filtros seleccionados."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /quitar filtros/i })).toHaveAttribute("href", "/patrones");
  });

  it("escapa etiquetas HTML y caracteres especiales mostrándolos como texto literal", () => {
    const terminoEspecial = '<script>alert("xss")</script> & <b>"seda"</b>';
    const { container } = renderizarCatalogo({
      patrones: [],
      categorias: categoriasMock,
      tallasDisponibles: ["42"],
      filtros: { busqueda: terminoEspecial },
    });

    expect(screen.getByText(`No encontramos patrones para «${terminoEspecial}»`)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });
});
