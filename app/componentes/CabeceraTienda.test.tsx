import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { CLAVE_CARRITO_LOCALSTORAGE, serializar, type LineaCarrito } from "~/lib/carrito";
import { ProveedorCarrito } from "~/lib/carrito-contexto";

import { CabeceraTienda } from "./CabeceraTienda";

function crearLinea(numero: number): LineaCarrito {
  return {
    variante_id: `var-${numero}`,
    producto_id: `prod-${numero}`,
    nombre: `Patrón ${numero}`,
    slug: `patron-${numero}`,
    talla: "38",
    precio_centimos: 1200,
  };
}

function renderizarCabecera(ruta: string = "/") {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ProveedorCarrito>
        <CabeceraTienda />
      </ProveedorCarrito>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("CabeceraTienda (AC 2.3, AC 2.5)", () => {
  it("muestra enlaces correctos a /, /patrones y /carrito sin enlazar a /admin", () => {
    const { container } = renderizarCabecera("/patrones");

    expect(screen.getByRole("navigation", { name: "Principal" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clemen Corbacho" })).toHaveAttribute("href", "/");

    const enlaceCatalogo = screen.getByRole("link", { name: "Catálogo" });
    expect(enlaceCatalogo).toHaveAttribute("href", "/patrones");
    expect(enlaceCatalogo).toHaveAttribute("aria-current", "page");

    const enlaceCarrito = screen.getByRole("link", { name: "Carrito, vacío" });
    expect(enlaceCarrito).toHaveAttribute("href", "/carrito");

    const enlaces = Array.from(container.querySelectorAll("a"));
    expect(enlaces.some((a) => a.getAttribute("href")?.includes("/admin"))).toBe(false);
  });

  it("en SSR (renderToString) no pinta contador y usa aria-label 'Carrito' aunque haya datos en localStorage", () => {
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, serializar([crearLinea(1), crearLinea(2)]));

    const html = renderToString(
      <MemoryRouter initialEntries={["/"]}>
        <ProveedorCarrito>
          <CabeceraTienda />
        </ProveedorCarrito>
      </MemoryRouter>,
    );

    expect(html).toContain('aria-label="Carrito"');
    expect(html).not.toContain("2 patrones");
    expect(html).not.toContain("rounded-full bg-terracota");
  });

  it("tras hidratar muestra el contador y el aria-label en singular (1 patrón)", () => {
    window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, serializar([crearLinea(1)]));

    renderizarCabecera("/");

    const enlaceCarrito = screen.getByRole("link", { name: "Carrito, 1 patrón" });
    expect(enlaceCarrito).toHaveTextContent("1");
  });

  it("tras hidratar muestra el contador y el aria-label en plural (3 patrones)", () => {
    window.localStorage.setItem(
      CLAVE_CARRITO_LOCALSTORAGE,
      serializar([crearLinea(1), crearLinea(2), crearLinea(3)]),
    );

    renderizarCabecera("/");

    const enlaceCarrito = screen.getByRole("link", { name: "Carrito, 3 patrones" });
    expect(enlaceCarrito).toHaveTextContent("3");
  });

  it("marca el icono del carrito como página actual cuando la ruta es /carrito", () => {
    renderizarCabecera("/carrito");

    expect(screen.getByRole("link", { name: "Carrito, vacío" })).toHaveAttribute("aria-current", "page");
  });
});
