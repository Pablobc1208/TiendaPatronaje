import type { JSX } from "react";

import { construirUrlFiltros } from "~/lib/filtros";

function SeparadorMigas(): JSX.Element {
  return (
    <li aria-hidden="true" className="text-tinta-suave select-none">
      &rsaquo;
    </li>
  );
}

function EnlaceMiga({ href, texto }: { href: string; texto: string }): JSX.Element {
  return (
    <li className="min-w-0">
      <a
        href={href}
        /* Área táctil mínima de 44 px (WCAG 2.5.5) */
        className="inline-flex min-h-11 items-center rounded transition-colors hover:text-terracota focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracota"
      >
        {texto}
      </a>
    </li>
  );
}

export interface PropsMigasDePan {
  categoria: {
    nombre: string;
    slug: string;
  };
  nombrePatron: string;
}

/**
 * Navegación de migas de pan para la ficha de producto (AC 5.1):
 * Inicio > Categoría > Patrón.
 */
export function MigasDePan({ categoria, nombrePatron }: PropsMigasDePan): JSX.Element {
  const urlCategoria = construirUrlFiltros("/patrones", { categoria: categoria.slug });

  return (
    <nav aria-label="Migas de pan">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-tinta-suave">
        <EnlaceMiga href="/" texto="Inicio" />
        <SeparadorMigas />
        <EnlaceMiga href={urlCategoria} texto={categoria.nombre} />
        <SeparadorMigas />
        <li aria-current="page" className="min-w-0 font-medium break-words text-tinta">
          {nombrePatron}
        </li>
      </ol>
    </nav>
  );
}
