import type { JSX } from "react";
import { Form } from "react-router";

import { Boton } from "~/componentes/Boton";
import type { ParametrosFiltros } from "~/lib/filtros";

interface PropsCamposOcultos {
  filtros: ParametrosFiltros;
}

function CamposOcultosBusqueda({ filtros }: PropsCamposOcultos): JSX.Element {
  return (
    <>
      {filtros.categoria && <input type="hidden" name="categoria" value={filtros.categoria} />}
      {filtros.talla && <input type="hidden" name="talla" value={filtros.talla} />}
      {filtros.orden && <input type="hidden" name="orden" value={filtros.orden} />}
    </>
  );
}

function CampoBusqueda({ termino }: { termino: string }): JSX.Element {
  return (
    <>
      <label htmlFor="buscador-patrones" className="sr-only">
        Buscar patrones
      </label>
      <input
        key={termino}
        id="buscador-patrones"
        type="search"
        name="q"
        defaultValue={termino}
        placeholder="Busca por nombre, tela o categoría"
        className="min-h-11 min-w-0 flex-1 rounded-boton border border-hilo bg-white px-4 py-2 text-base text-tinta shadow-xs placeholder:text-tinta-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracota"
      />
    </>
  );
}

export interface PropsBuscador {
  filtros: ParametrosFiltros;
}

/**
 * Formulario de búsqueda del catálogo (AC 4.1).
 * Conserva categoría, talla y orden en campos ocultos para no perderlos al buscar.
 */
export function Buscador({ filtros }: PropsBuscador): JSX.Element {
  const terminoActual = filtros.busqueda?.trim() ?? "";

  return (
    <Form method="get" action="/patrones" role="search" className="flex w-full max-w-xl items-center gap-2">
      <CamposOcultosBusqueda filtros={filtros} />
      <CampoBusqueda termino={terminoActual} />
      {/* Altura mínima de 44 px garantizada por Boton (WCAG 2.5.5) */}
      <Boton type="submit" variante="principal" className="shrink-0">
        Buscar
      </Boton>
    </Form>
  );
}
