import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { CLAVE_CARRITO_LOCALSTORAGE, serializar, type LineaCarrito } from "~/lib/carrito";
import { ProveedorCarrito } from "~/lib/carrito-contexto";
import type { PatronConRelaciones, VarianteProducto } from "~/lib/catalogo.servidor";

import { AccionCompra } from "./AccionCompra";

const variante38: VarianteProducto = {
  id: "var-38",
  producto_id: "prod-1",
  talla: "38",
  precio_centimos: 1250,
  hojas_a4: 20,
  medidas: null,
  creada_en: "2026-11-20T10:00:00Z",
};

const variante42: VarianteProducto = {
  ...variante38,
  id: "var-42",
  talla: "42",
  precio_centimos: 1400,
};

const patronPrueba: PatronConRelaciones = {
  id: "prod-1",
  categoria_id: "cat-1",
  nombre: "Vestido flamenca de nejas",
  slug: "vestido-flamenca-nejas",
  descripcion: "Vestido de nejas",
  tela_recomendada: null,
  metraje: null,
  nivel: "Intermedio",
  margen_costura: true,
  activo: true,
  creado_en: "2026-11-20T12:00:00Z",
  categoria: {
    id: "cat-1",
    nombre: "Flamenca",
    slug: "flamenca",
    creada_en: "2026-11-20T10:00:00Z",
  },
  variantes: [variante38, variante42],
  precio_desde_centimos: 1250,
};

function renderizarAccion(variante?: VarianteProducto) {
  return render(
    <MemoryRouter>
      <ProveedorCarrito>
        <AccionCompra patron={patronPrueba} variante={variante} />
      </ProveedorCarrito>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("AccionCompra (AC 2.1, AC 2.2)", () => {
  it("sin talla elegida mantiene el botón deshabilitado, role='status' visible y texto de ayuda", () => {
    renderizarAccion(undefined);

    expect(screen.getByRole("button", { name: "Añadir al carrito" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Elige una talla para añadirlo al carrito");
    expect(
      screen.getByText("Recibirás el patrón en PDF en tu correo nada más pagar, junto con la factura"),
    ).toBeInTheDocument();
  });

  it("antes de hidratar (SSR) mantiene el botón deshabilitado aunque haya talla elegida", () => {
    const html = renderToString(
      <MemoryRouter>
        <ProveedorCarrito>
          <AccionCompra patron={patronPrueba} variante={variante38} />
        </ProveedorCarrito>
      </MemoryRouter>,
    );

    expect(html).toContain("disabled");
    expect(html).toContain('role="status"');
  });

  it("al añadir guarda solo LineaCarrito en localStorage, anuncia 'Añadido al carrito' y enfoca 'Ver carrito'", () => {
    renderizarAccion(variante38);

    const boton = screen.getByRole("button", { name: "Añadir al carrito" });
    expect(boton).toBeEnabled();
    fireEvent.click(boton);

    expect(screen.getByRole("status")).toHaveTextContent("Añadido al carrito");
    const enlace = screen.getByRole("link", { name: "Ver carrito" });
    expect(enlace).toHaveAttribute("href", "/carrito");
    expect(enlace).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Añadir al carrito" })).toBeNull();

    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE) ?? "[]");
    expect(guardado).toEqual([
      {
        variante_id: "var-38",
        producto_id: "prod-1",
        nombre: "Vestido flamenca de nejas",
        slug: "vestido-flamenca-nejas",
        talla: "38",
        precio_centimos: 1250,
      },
    ]);
  });

  it("si la talla ya estaba en el carrito muestra 'Ya está en el carrito' sin robar el foco", () => {
    const linea: LineaCarrito = {
      variante_id: "var-38",
      producto_id: "prod-1",
      nombre: "Vestido flamenca de nejas",
      slug: "vestido-flamenca-nejas",
      talla: "38",
      precio_centimos: 1250,
    };
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, serializar([linea]));

    renderizarAccion(variante38);

    expect(screen.getByRole("status")).toHaveTextContent("Ya está en el carrito");
    const enlace = screen.getByRole("link", { name: "Ver carrito" });
    expect(enlace).toHaveAttribute("href", "/carrito");
    expect(enlace).not.toHaveFocus();
    expect(screen.queryByRole("button", { name: "Añadir al carrito" })).toBeNull();
  });

  it("permite añadir dos tallas del mismo patrón y al volver a la primera muestra 'Ya está en el carrito'", () => {
    const { rerender } = renderizarAccion(variante38);

    fireEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(screen.getByRole("status")).toHaveTextContent("Añadido al carrito");

    rerender(
      <MemoryRouter>
        <ProveedorCarrito>
          <AccionCompra patron={patronPrueba} variante={variante42} />
        </ProveedorCarrito>
      </MemoryRouter>,
    );

    const boton42 = screen.getByRole("button", { name: "Añadir al carrito" });
    expect(boton42).toBeEnabled();
    fireEvent.click(boton42);
    expect(screen.getByRole("status")).toHaveTextContent("Añadido al carrito");

    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE) ?? "[]");
    expect(guardado).toHaveLength(2);

    const enlace42 = screen.getByRole("link", { name: "Ver carrito" });
    expect(enlace42).toHaveFocus();
    enlace42.blur();

    rerender(
      <MemoryRouter>
        <ProveedorCarrito>
          <AccionCompra patron={patronPrueba} variante={variante38} />
        </ProveedorCarrito>
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Ya está en el carrito");
    expect(screen.getByRole("link", { name: "Ver carrito" })).not.toHaveFocus();
  });

  it("si se quita la variante desde otra pestaña vuelven el botón activo y el mensaje vacío", () => {
    renderizarAccion(variante38);

    fireEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));
    expect(screen.getByRole("status")).toHaveTextContent("Añadido al carrito");

    act(() => {
      window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, "[]");
      window.dispatchEvent(new StorageEvent("storage", { key: CLAVE_CARRITO_LOCALSTORAGE, newValue: "[]" }));
    });

    expect(screen.getByRole("button", { name: "Añadir al carrito" })).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});
