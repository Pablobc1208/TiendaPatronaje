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
  it("ordena las tallas con ordenarPorTalla y usa radios nativos con el mismo name dentro de fieldset/legend", () => {
    const variantes = [crearVariante("48 curvy"), crearVariante("42"), crearVariante("38")];
    render(<SelectorTalla variantes={variantes} tallaSeleccionada={null} alSeleccionarTalla={vi.fn()} />);

    const grupo = screen.getByRole("group", { name: "Elige tu talla" });
    expect(grupo.tagName).toBe("FIELDSET");
    expect(screen.queryByRole("radiogroup")).toBeNull();

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);

    const nombresAccesibles = radios.map((r) => r.getAttribute("value"));
    expect(nombresAccesibles).toEqual(["38", "42", "48 curvy"]);

    const names = new Set(radios.map((r) => r.getAttribute("name")));
    expect(names.size).toBe(1);
    const [nombreCompartido] = Array.from(names);
    expect(nombreCompartido).toBeTruthy();

    for (const radio of radios) {
      expect(radio).not.toBeChecked();
      expect(radio).toHaveAttribute("type", "radio");
      expect(radio).toHaveClass("sr-only");
      expect(radio.closest("label")).not.toBeNull();
    }

    expect(screen.getByRole("radio", { name: "38" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "42" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "48 curvy" })).toBeInTheDocument();
  });

  it("marca el radio seleccionado como checked y llama a alSeleccionarTalla al cambiar", () => {
    const alSeleccionar = vi.fn();
    const variantes = [crearVariante("38"), crearVariante("40")];

    render(<SelectorTalla variantes={variantes} tallaSeleccionada="38" alSeleccionarTalla={alSeleccionar} />);

    const radio38 = screen.getByRole("radio", { name: "38" });
    const radio40 = screen.getByRole("radio", { name: "40" });

    expect(radio38).toBeChecked();
    expect(radio40).not.toBeChecked();

    fireEvent.click(radio40);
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

    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Medida única")).toBeInTheDocument();
    expect(screen.getByText(/Talla:/i)).toBeInTheDocument();
  });
});
