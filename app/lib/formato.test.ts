import { describe, expect, it } from "vitest";

import {
  esTallaValidaParaChip,
  formatearResumenTallas,
  ordenarPorTalla,
  ordenarTallas,
  resumirDescripcion,
} from "./formato";

describe("formatearResumenTallas", () => {
  it("devuelve 'Consultar' cuando no hay variantes", () => {
    expect(formatearResumenTallas()).toBe("Consultar");
    expect(formatearResumenTallas([])).toBe("Consultar");
  });

  it("devuelve la talla individual si solo hay una variante", () => {
    expect(formatearResumenTallas([{ talla: "Medida única" }])).toBe("Medida única");
    expect(formatearResumenTallas([{ talla: "38" }])).toBe("38");
  });

  it("muestra el rango de tallas numéricas", () => {
    expect(formatearResumenTallas([{ talla: "38" }, { talla: "40" }, { talla: "42" }])).toBe("38 a 42");
  });

  it("muestra una sola talla si todas las variantes numéricas son iguales", () => {
    expect(formatearResumenTallas([{ talla: "40" }, { talla: "40" }])).toBe("40");
  });

  it("enumera las tallas separadas por coma cuando hay mezclas no numéricas", () => {
    expect(formatearResumenTallas([{ talla: "42" }, { talla: "48 curvy" }])).toBe("42, 48 curvy");
  });
});

describe("esTallaValidaParaChip", () => {
  it("excluye 'Medida única' y 'Talla única' en cualquier variante de mayúsculas/acentos", () => {
    expect(esTallaValidaParaChip("Medida única")).toBe(false);
    expect(esTallaValidaParaChip("medida unica")).toBe(false);
    expect(esTallaValidaParaChip("Talla única")).toBe(false);
    expect(esTallaValidaParaChip("TALLA UNICA")).toBe(false);
  });

  it("admite tallas estándar", () => {
    expect(esTallaValidaParaChip("38")).toBe(true);
    expect(esTallaValidaParaChip("48 curvy")).toBe(true);
    expect(esTallaValidaParaChip("M")).toBe(true);
  });
});

describe("ordenarTallas", () => {
  it("ordena primero numéricas (menor a mayor), luego curvy por número, después letras en orden textil", () => {
    const desordenadas = [
      "XL",
      "48 curvy",
      "Medida única",
      "38",
      "M",
      "42",
      "46 curvy",
      "XS",
      "Talla única",
      "S",
      "L",
      "XXL",
      "36",
    ];

    const resultado = ordenarTallas(desordenadas);

    expect(resultado).toEqual([
      // 1. Numéricas
      "36",
      "38",
      "42",
      // 2. Curvy
      "46 curvy",
      "48 curvy",
      // 3. Letras
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "XXL",
    ]);
  });

  it("conserva 'Medida única' y 'Talla única' al final cuando incluirUnicas es true", () => {
    const resultado = ordenarTallas(["Talla única", "42", "Medida única", "38"], {
      incluirUnicas: true,
    });
    expect(resultado).toEqual(["38", "42", "Medida única", "Talla única"]);
  });
});

describe("ordenarPorTalla", () => {
  it("ordena objetos por talla conservando 'Talla única' al final y el resto de propiedades", () => {
    const variantes = [
      { id: "v-unica", talla: "Talla única", precio: 1500 },
      { id: "v-48c", talla: "48 curvy", precio: 1400 },
      { id: "v-m", talla: "M", precio: 1200 },
      { id: "v-38", talla: "38", precio: 1000 },
    ];

    expect(ordenarPorTalla(variantes)).toEqual([
      { id: "v-38", talla: "38", precio: 1000 },
      { id: "v-48c", talla: "48 curvy", precio: 1400 },
      { id: "v-m", talla: "M", precio: 1200 },
      { id: "v-unica", talla: "Talla única", precio: 1500 },
    ]);
  });
});

describe("resumirDescripcion", () => {
  it("limpia etiquetas HTML y respeta textos cortos", () => {
    expect(resumirDescripcion("<p>Patrón de <strong>falda</strong> cómoda.</p>")).toBe(
      "Patrón de falda cómoda.",
    );
  });

  it("recorta textos largos hasta el máximo sin partir palabras y añade '…'", () => {
    const largo =
      "Vestido camisero con cuello Mao o tirilla, tapeta delantera abotonada hasta la cintura, pinza en el pecho, muceta en espalda y manga francesa con puño para coser fácil.";
    const resultado = resumirDescripcion(largo, 155);

    expect(resultado.endsWith("…")).toBe(true);
    expect(resultado.length).toBeLessThanOrEqual(155);
    expect(resultado).not.toContain("coser");
  });
});
