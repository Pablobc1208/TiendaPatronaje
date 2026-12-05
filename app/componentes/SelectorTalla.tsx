import type { JSX } from "react";

import type { VarianteProducto } from "~/lib/catalogo.servidor";
import { ordenarTallas } from "~/lib/formato";

function ordenarVariantes(variantes: VarianteProducto[]): VarianteProducto[] {
  const tallasOrdenadas = ordenarTallas(
    variantes.map((v) => v.talla),
    { incluirUnicas: true },
  );
  const mapaPorTalla = new Map(variantes.map((v) => [v.talla, v]));
  return tallasOrdenadas
    .map((talla) => mapaPorTalla.get(talla))
    .filter((v): v is VarianteProducto => v !== undefined);
}

interface PropsBotonTalla {
  talla: string;
  seleccionada: boolean;
  alPulsar: () => void;
}

function BotonTalla({ talla, seleccionada, alPulsar }: PropsBotonTalla): JSX.Element {
  const base =
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-tarjeta px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracota";
  const estado = seleccionada
    ? "border border-terracota bg-terracota text-white shadow-xs"
    : "border border-hilo bg-white text-tinta hover:border-terracota hover:bg-lino hover:text-terracota";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={seleccionada}
      onClick={alPulsar}
      className={`${base} ${estado}`}
    >
      {talla}
    </button>
  );
}

export interface PropsSelectorTalla {
  variantes: VarianteProducto[];
  tallaSeleccionada: string | null;
  alSeleccionarTalla: (talla: string) => void;
}

/**
 * Selector accesible de tallas para la ficha de producto (AC 5.3).
 * Si solo existe una talla, se muestra como texto sin botones de selección.
 */
export function SelectorTalla({
  variantes,
  tallaSeleccionada,
  alSeleccionarTalla,
}: PropsSelectorTalla): JSX.Element | null {
  if (variantes.length === 0) {
    return null;
  }

  if (variantes.length === 1) {
    return (
      <p className="text-sm text-tinta-suave">
        Talla: <span className="font-semibold text-tinta">{variantes[0]!.talla}</span>
      </p>
    );
  }

  const variantesOrdenadas = ordenarVariantes(variantes);

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-tinta">Elige tu talla</legend>
      <div role="radiogroup" aria-label="Elige tu talla" className="flex flex-wrap gap-2">
        {variantesOrdenadas.map((variante) => (
          <BotonTalla
            key={variante.id}
            talla={variante.talla}
            seleccionada={tallaSeleccionada === variante.talla}
            alPulsar={() => alSeleccionarTalla(variante.talla)}
          />
        ))}
      </div>
    </fieldset>
  );
}
