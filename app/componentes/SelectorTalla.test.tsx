import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { VarianteProducto } from "~/lib/catalogo.servidor";

import { SelectorTalla } from "./SelectorTalla";

function crearVariante(talla: string, precioCentimos: number = 1200): VarianteProducto {
  return {
    id: `var-${talla}`,
    producto_id: "prod-1",
    talla,
    precio_centimos: precioCentimos,
    hojas_a4: null,
    medidas: null,
    creada_en: "2026-11-20T10:00:00Z",
  };
}

describe("SelectorTalla (AC 5.3)", () => {
  it("ordena las tallas con ordenarTallas y las muestra en un radiogroup accesible", () => {
    const variantes = [crearVariante("48 curvy"), crearVariante("42"), crearVariante("38")];
    render(<SelectorTalla variantes={variantes} tallaSeleccionada={null} alSeleccionarTalla={vi.fn()} />);

    expect(screen.getByText("Elige tu talla")).toBeInTheDocument();
    const grupo = screen.getByRole("radiogroup", { name: "Elige tu talla" });
    const botones = grupo.querySelectorAll('button[role="radio"]');

    expect(Array.from(botones).map((b) => b.textContent)).toEqual(["38", "42", "48 curvy"]);
    for (const boton of botones) {
      expect(boton).toHaveAttribute("aria-checked", "false");
    }
  });

  it("marca la talla seleccionada con aria-checked='true' y llama a alSeleccionarTalla al pulsar", () => {
    const alSeleccionar = vi.fn();
    const variantes = [crearVariante("38"), crearVariante("40")];

    render(<SelectorTalla variantes={variantes} tallaSeleccionada="38" alSeleccionarTalla={alSeleccionar} />);

    const boton38 = screen.getByRole("radio", { name: "38" });
    const boton40 = screen.getByRole("radio", { name: "40" });

    expect(boton38).toHaveAttribute("aria-checked", "true");
    expect(boton40).toHaveAttribute("aria-checked", "false");

    fireEvent.click(boton40);
    expect(alSeleccionar).toHaveBeenCalledWith("40");
  });

  it("no muestra selector cuando solo hay una variante e indica la talla como texto", () => {
    render(
      <SelectorTalla
        variantes={[crearVariante("Medida única")]}
        tallaSeleccionada="Medida única"
        alSeleccionarTalla={vi.fn()}
      />,
    );

    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Medida única")).toBeInTheDocument();
    expect(screen.getByText(/Talla:/i)).toBeInTheDocument();
  });
});
