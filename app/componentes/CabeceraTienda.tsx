import type { JSX } from "react";
import { Link, NavLink } from "react-router";

import { useCarrito } from "~/lib/carrito-contexto";

const CLASE_FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracota";

function obtenerEtiquetaCarrito(cantidad: number, hidratado: boolean): string {
  if (!hidratado) return "Carrito";
  if (cantidad === 0) return "Carrito, vacío";
  if (cantidad === 1) return "Carrito, 1 patrón";
  return `Carrito, ${cantidad} patrones`;
}

function IconoCarrito(): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M3 4h2l2.4 10.5a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 7H6" />
    </svg>
  );
}

function ContadorCarrito({ cantidad }: { cantidad: number }): JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="absolute top-0.5 right-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-terracota px-1 text-xs leading-none font-bold text-white"
    >
      {cantidad}
    </span>
  );
}

function EnlaceCarrito(): JSX.Element {
  const { lineas, hidratado } = useCarrito();
  const cantidad = lineas.length;
  const etiqueta = obtenerEtiquetaCarrito(cantidad, hidratado);

  return (
    <NavLink
      to="/carrito"
      aria-label={etiqueta}
      className={({ isActive }) =>
        `relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-boton transition-colors hover:text-terracota ${CLASE_FOCO} ${
          isActive ? "text-terracota" : "text-tinta"
        }`
      }
    >
      <IconoCarrito />
      {hidratado && cantidad > 0 && <ContadorCarrito cantidad={cantidad} />}
    </NavLink>
  );
}

function NavegacionPrincipal(): JSX.Element {
  return (
    <nav aria-label="Principal" className="flex shrink-0 items-center gap-1 sm:gap-2">
      <NavLink
        to="/patrones"
        className={({ isActive }) =>
          `inline-flex min-h-11 items-center rounded-boton px-3 text-sm font-medium whitespace-nowrap transition-colors hover:text-terracota sm:text-base ${CLASE_FOCO} ${
            isActive ? "text-terracota" : "text-tinta"
          }`
        }
      >
        Catálogo
      </NavLink>
      <EnlaceCarrito />
    </nav>
  );
}

/**
 * Cabecera global de la tienda (US2, AC 2.3 y AC 2.5).
 * Una sola fila adaptada a móvil desde 360 px; el contador del carrito solo aparece tras hidratar.
 */
export function CabeceraTienda(): JSX.Element {
  return (
    <header className="border-b border-hilo bg-lino">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          to="/"
          className={`inline-flex min-h-11 shrink-0 items-center rounded-boton font-titulos text-base font-semibold whitespace-nowrap text-tinta transition-colors hover:text-terracota sm:text-xl ${CLASE_FOCO}`}
        >
          Clemen Corbacho
        </Link>
        <NavegacionPrincipal />
      </div>
    </header>
  );
}
