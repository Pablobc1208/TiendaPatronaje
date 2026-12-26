import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ImagenPatron } from "./ImagenPatron";

describe("ImagenPatron", () => {
  it("muestra la imagen con su src, alt y carga diferida cuando recibe una URL", () => {
    render(<ImagenPatron imagen="https://ejemplo.es/camisa.webp" alt="Camisa de caballero" />);

    const imagen = screen.getByRole("img", { name: "Camisa de caballero" });
    expect(imagen).toHaveAttribute("src", "https://ejemplo.es/camisa.webp");
    expect(imagen).toHaveAttribute("loading", "lazy");
    expect(screen.queryByText("Foto pendiente")).toBeNull();
  });

  it("muestra el marcador 'Foto pendiente' cuando no recibe URL", () => {
    render(<ImagenPatron alt="Camisa de caballero" />);

    expect(screen.getByText("Foto pendiente")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
