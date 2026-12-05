import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import type { ParametrosFiltros } from "~/lib/filtros";

import { Buscador } from "./Buscador";

function renderizarBuscador(filtros: ParametrosFiltros) {
  const Stub = createRoutesStub([
    {
      path: "/patrones",
      Component: () => <Buscador filtros={filtros} />,
    },
  ]);

  return render(<Stub initialEntries={["/patrones"]} />);
}

describe("Buscador (AC 4.1)", () => {
  it("renderiza el campo de búsqueda con su label accesible, placeholder y botón Buscar", () => {
    renderizarBuscador({});

    const campo = screen.getByRole("searchbox", { name: /buscar patrones/i });
    expect(campo).toBeInTheDocument();
    expect(campo).toHaveAttribute("name", "q");
    expect(campo).toHaveAttribute("placeholder", "Busca por nombre, tela o categoría");

    const boton = screen.getByRole("button", { name: "Buscar" });
    expect(boton).toBeInTheDocument();
    expect(boton).toHaveAttribute("type", "submit");
  });

  it("muestra el término actual de búsqueda al cargar", () => {
    renderizarBuscador({ busqueda: "pantalón" });

    const campo = screen.getByRole("searchbox", { name: /buscar patrones/i });
    expect(campo).toHaveValue("pantalón");
  });

  it("trata una búsqueda con solo espacios como campo vacío", () => {
    renderizarBuscador({ busqueda: "   " });

    const campo = screen.getByRole("searchbox", { name: /buscar patrones/i });
    expect(campo).toHaveValue("");
  });

  it("conserva los filtros activos de categoría, talla y orden en campos ocultos", () => {
    const { container } = renderizarBuscador({
      categoria: "senora",
      talla: "40",
      orden: "precio-asc",
      busqueda: "falda",
    });

    const inputCategoria = container.querySelector<HTMLInputElement>(
      'input[type="hidden"][name="categoria"]',
    );
    const inputTalla = container.querySelector<HTMLInputElement>('input[type="hidden"][name="talla"]');
    const inputOrden = container.querySelector<HTMLInputElement>('input[type="hidden"][name="orden"]');

    expect(inputCategoria?.value).toBe("senora");
    expect(inputTalla?.value).toBe("40");
    expect(inputOrden?.value).toBe("precio-asc");
  });

  it("no añade campos ocultos cuando no hay filtros activos", () => {
    const { container } = renderizarBuscador({});

    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });
});
