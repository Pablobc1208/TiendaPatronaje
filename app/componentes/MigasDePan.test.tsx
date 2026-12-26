import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MigasDePan } from "./MigasDePan";

describe("MigasDePan (AC 5.1)", () => {
  it("renderiza el nav con aria-label, enlaces a Inicio y Categoría y página actual", () => {
    render(
      <MigasDePan
        categoria={{ nombre: "Flamenca", slug: "flamenca" }}
        nombrePatron="Vestido flamenca de nejas"
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Migas de pan" });
    expect(nav).toBeInTheDocument();

    const lista = nav.querySelector("ol");
    expect(lista).not.toBeNull();

    const enlaceInicio = screen.getByRole("link", { name: "Inicio" });
    expect(enlaceInicio).toHaveAttribute("href", "/");

    const enlaceCategoria = screen.getByRole("link", { name: "Flamenca" });
    expect(enlaceCategoria).toHaveAttribute("href", "/patrones?categoria=flamenca");

    const paginaActual = screen.getByText("Vestido flamenca de nejas");
    expect(paginaActual.tagName).toBe("LI");
    expect(paginaActual).toHaveAttribute("aria-current", "page");
  });

  it("marca los separadores como decorativos con aria-hidden", () => {
    const { container } = render(
      <MigasDePan categoria={{ nombre: "Señora", slug: "senora" }} nombrePatron="Falda evasé" />,
    );

    const separadores = container.querySelectorAll('li[aria-hidden="true"]');
    expect(separadores).toHaveLength(2);
  });
});
