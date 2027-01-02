import { describe, expect, it } from "vitest";

import {
  añadirLinea,
  CLAVE_CARRITO_LOCALSTORAGE,
  estaEnCarrito,
  leerCarrito,
  quitarLinea,
  serializar,
  totalCentimos,
  type LineaCarrito,
} from "./carrito";

const linea38: LineaCarrito = {
  variante_id: "var-38",
  producto_id: "prod-1",
  nombre: "Vestido flamenca de nejas",
  slug: "vestido-flamenca-nejas",
  talla: "38",
  precio_centimos: 1250,
};

const linea42: LineaCarrito = {
  ...linea38,
  variante_id: "var-42",
  talla: "42",
  precio_centimos: 1400,
};

describe("carrito (lógica pura)", () => {
  it("usa la clave de localStorage acordada", () => {
    expect(CLAVE_CARRITO_LOCALSTORAGE).toBe("tienda-patronaje:carrito");
  });

  it("añade líneas nuevas sin mutar el array y evita duplicados por variante_id", () => {
    const inicial: LineaCarrito[] = [];
    const primero = añadirLinea(inicial, linea38);
    expect(primero.yaEstaba).toBe(false);
    expect(primero.lineas).toEqual([linea38]);
    expect(inicial).toEqual([]);

    const segundaTalla = añadirLinea(primero.lineas, linea42);
    expect(segundaTalla.yaEstaba).toBe(false);
    expect(segundaTalla.lineas).toEqual([linea38, linea42]);

    const duplicado = añadirLinea(segundaTalla.lineas, { ...linea38, precio_centimos: 9999 });
    expect(duplicado.yaEstaba).toBe(true);
    expect(duplicado.lineas).toEqual([linea38, linea42]);
  });

  it("quita líneas por variante_id y comprueba existencia", () => {
    const lineas = [linea38, linea42];
    expect(estaEnCarrito(lineas, "var-38")).toBe(true);
    expect(estaEnCarrito(lineas, "var-99")).toBe(false);

    const resultado = quitarLinea(lineas, "var-38");
    expect(resultado).toEqual([linea42]);
    expect(lineas).toHaveLength(2);
  });

  it("calcula el total en céntimos correctamente", () => {
    expect(totalCentimos([])).toBe(0);
    expect(totalCentimos([linea38, linea42])).toBe(2650);
  });

  it("serializa y recupera el carrito válido", () => {
    const texto = serializar([linea38, linea42]);
    expect(leerCarrito(texto)).toEqual([linea38, linea42]);
  });

  it("devuelve [] ante null, vacío, JSON corrupto o que no sea un array", () => {
    expect(leerCarrito(null)).toEqual([]);
    expect(leerCarrito("")).toEqual([]);
    expect(leerCarrito("{no es json")).toEqual([]);
    expect(leerCarrito('{"variante_id":"var-38"}')).toEqual([]);
    expect(leerCarrito('"texto"')).toEqual([]);
  });

  it("descarta líneas mal formadas y deduplica por variante_id", () => {
    const json = JSON.stringify([
      linea38,
      null,
      { variante_id: "incompleta" },
      { ...linea42, precio_centimos: -10 },
      { ...linea42, precio_centimos: 12.5 },
      { ...linea42, nombre: "   " },
      { ...linea38, talla: "dup" },
      linea42,
    ]);

    expect(leerCarrito(json)).toEqual([linea38, linea42]);
  });
});
