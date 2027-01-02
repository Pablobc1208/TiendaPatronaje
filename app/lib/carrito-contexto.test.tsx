import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLAVE_CARRITO_LOCALSTORAGE, serializar, type LineaCarrito } from "./carrito";
import { ProveedorCarrito, useCarrito } from "./carrito-contexto";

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

function ConsumidorPrueba() {
  const { lineas, hidratado, añadir, quitar, vaciar, estaEnCarrito, total } = useCarrito();
  return (
    <div>
      <span data-testid="hidratado">{String(hidratado)}</span>
      <span data-testid="cantidad">{lineas.length}</span>
      <span data-testid="total">{total}</span>
      <span data-testid="tiene-38">{String(estaEnCarrito("var-38"))}</span>
      <button type="button" onClick={() => añadir(linea38)}>
        Añadir 38
      </button>
      <button type="button" onClick={() => añadir(linea42)}>
        Añadir 42
      </button>
      <button type="button" onClick={() => quitar("var-38")}>
        Quitar 38
      </button>
      <button type="button" onClick={vaciar}>
        Vaciar
      </button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ProveedorCarrito y useCarrito", () => {
  it("en el primer render (antes de useEffect) devuelve [] e hidratado = false aunque haya datos en localStorage", () => {
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, serializar([linea38]));

    const html = renderToString(
      <ProveedorCarrito>
        <ConsumidorPrueba />
      </ProveedorCarrito>,
    );

    expect(html).toContain('data-testid="hidratado">false');
    expect(html).toContain('data-testid="cantidad">0');
    expect(html).toContain('data-testid="total">0');
  });

  it("hidrata desde localStorage tras montar y permite añadir, quitar y vaciar persistiendo", () => {
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, serializar([linea38]));

    render(
      <ProveedorCarrito>
        <ConsumidorPrueba />
      </ProveedorCarrito>,
    );

    expect(screen.getByTestId("hidratado")).toHaveTextContent("true");
    expect(screen.getByTestId("cantidad")).toHaveTextContent("1");
    expect(screen.getByTestId("tiene-38")).toHaveTextContent("true");
    expect(screen.getByTestId("total")).toHaveTextContent("1250");

    fireEvent.click(screen.getByRole("button", { name: "Añadir 38" }));
    expect(screen.getByTestId("cantidad")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "Añadir 42" }));
    expect(screen.getByTestId("cantidad")).toHaveTextContent("2");
    expect(screen.getByTestId("total")).toHaveTextContent("2650");
    expect(JSON.parse(window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE) ?? "[]")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Quitar 38" }));
    expect(screen.getByTestId("cantidad")).toHaveTextContent("1");
    expect(screen.getByTestId("total")).toHaveTextContent("1400");

    fireEvent.click(screen.getByRole("button", { name: "Vaciar" }));
    expect(screen.getByTestId("cantidad")).toHaveTextContent("0");
    expect(window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE)).toBe("[]");
  });

  it("no rompe la página si localStorage contiene JSON corrupto", () => {
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, "{corrupto!!!");

    render(
      <ProveedorCarrito>
        <ConsumidorPrueba />
      </ProveedorCarrito>,
    );

    expect(screen.getByTestId("hidratado")).toHaveTextContent("true");
    expect(screen.getByTestId("cantidad")).toHaveTextContent("0");
    expect(screen.getByTestId("total")).toHaveTextContent("0");
  });

  it("ignora errores de localStorage (modo privado) sin romper la página", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    render(
      <ProveedorCarrito>
        <ConsumidorPrueba />
      </ProveedorCarrito>,
    );

    expect(screen.getByTestId("hidratado")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "Añadir 38" }));
    expect(screen.getByTestId("cantidad")).toHaveTextContent("1");
  });

  it("sincroniza cambios desde otras pestañas mediante el evento storage", () => {
    render(
      <ProveedorCarrito>
        <ConsumidorPrueba />
      </ProveedorCarrito>,
    );

    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "otra-clave", newValue: "[]" }));
    });
    expect(screen.getByTestId("cantidad")).toHaveTextContent("0");

    act(() => {
      const nuevoValor = serializar([linea38, linea42]);
      window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, nuevoValor);
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CLAVE_CARRITO_LOCALSTORAGE,
          newValue: nuevoValor,
        }),
      );
    });
    expect(screen.getByTestId("cantidad")).toHaveTextContent("2");
    expect(screen.getByTestId("total")).toHaveTextContent("2650");
  });

  it("lanza error claro si useCarrito se usa fuera de ProveedorCarrito", () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ConsumidorPrueba />)).toThrow(
      "useCarrito debe usarse dentro de un ProveedorCarrito.",
    );
    consola.mockRestore();
  });
});
