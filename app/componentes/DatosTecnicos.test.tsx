import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PatronConRelaciones } from "~/lib/catalogo.servidor";

import { DatosTecnicos, formatearNombreMedida } from "./DatosTecnicos";

const patronBase: PatronConRelaciones = {
  id: "p-1",
  categoria_id: "cat-1",
  nombre: "Camisa de caballero",
  slug: "camisa-caballero",
  descripcion: "Camisa modelo Slim",
  tela_recomendada: "Algodón o sarga suave",
  metraje: "1,8 m de tejido",
  nivel: "Intermedio",
  margen_costura: true,
  activo: true,
  creado_en: "2026-11-20T12:00:00Z",
  categoria: {
    id: "cat-1",
    nombre: "Caballero",
    slug: "caballero",
    creada_en: "2026-11-20T10:00:00Z",
  },
  variantes: [
    {
      id: "v-1",
      producto_id: "p-1",
      talla: "S",
      precio_centimos: 1090,
      hojas_a4: 24,
      medidas: { pecho: 102, largo_desde_cintura: 72 },
      creada_en: "2026-11-20T10:00:00Z",
    },
    {
      id: "v-2",
      producto_id: "p-1",
      talla: "M",
      precio_centimos: 1090,
      hojas_a4: 26,
      medidas: { pecho: 108, largo_desde_cintura: 74 },
      creada_en: "2026-11-20T10:00:00Z",
    },
  ],
  precio_desde_centimos: 1090,
};

describe("DatosTecnicos (AC 5.5)", () => {
  it("convierte claves de medidas en cabeceras legibles en español", () => {
    expect(formatearNombreMedida("largo_desde_cintura")).toBe("Largo desde cintura");
    expect(formatearNombreMedida("pecho")).toBe("Pecho");
  });

  it("muestra todos los datos técnicos cuando están indicados y tabla por talla sin talla elegida", () => {
    const { container } = render(<DatosTecnicos patron={patronBase} tallaSeleccionada={null} />);

    expect(screen.getByRole("heading", { level: 2, name: "Detalles del patrón" })).toBeInTheDocument();
    expect(screen.getByText("Intermedio")).toBeInTheDocument();
    expect(screen.getByText("Sí, incluye margen de costura")).toBeInTheDocument();
    expect(screen.getByText("Algodón o sarga suave")).toBeInTheDocument();
    expect(screen.getByText("1,8 m de tejido")).toBeInTheDocument();

    // Tabla por talla dentro de contenedor con overflow-x-auto
    const tabla = screen.getByRole("table");
    expect(tabla.closest(".overflow-x-auto")).not.toBeNull();
    expect(screen.getByRole("columnheader", { name: "Talla" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Hojas A4" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Pecho" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Largo desde cintura" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "S" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "M" })).toBeInTheDocument();
    expect(screen.getByText("102 cm")).toBeInTheDocument();
    expect(screen.getByText("26")).toBeInTheDocument();

    // Sin enlaces a tabla general de medidas (EPIC6)
    expect(container.querySelectorAll("a")).toHaveLength(0);
  });

  it("destaca margen_costura = false como 'No incluye margen de costura'", () => {
    render(
      <DatosTecnicos
        patron={{
          ...patronBase,
          nivel: null,
          tela_recomendada: null,
          metraje: null,
          margen_costura: false,
          variantes: [{ ...patronBase.variantes[0]!, hojas_a4: null, medidas: null }],
        }}
        tallaSeleccionada="S"
      />,
    );

    expect(screen.getByText("No incluye margen de costura")).toBeInTheDocument();
    expect(screen.queryByText("Nivel")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("muestra únicamente las hojas A4 y medidas de la talla seleccionada cuando hay selección", () => {
    render(<DatosTecnicos patron={patronBase} tallaSeleccionada="M" />);

    expect(screen.getByText("26 hojas")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "M" })).toBeInTheDocument();
    expect(screen.getByText("108 cm")).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: "S" })).toBeNull();
    expect(screen.queryByText("102 cm")).toBeNull();
  });

  it("no pinta la sección cuando el patrón no tiene ningún dato técnico", () => {
    const patronSinDatos: PatronConRelaciones = {
      ...patronBase,
      nivel: null,
      margen_costura: null,
      tela_recomendada: null,
      metraje: null,
      variantes: [{ ...patronBase.variantes[0]!, hojas_a4: null, medidas: null }],
    };

    const { container } = render(<DatosTecnicos patron={patronSinDatos} tallaSeleccionada={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
