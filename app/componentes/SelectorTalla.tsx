import { useId, type JSX } from "react";

import type { VarianteProducto } from "~/lib/catalogo.servidor";
import { ordenarPorTalla } from "~/lib/formato";

interface PropsOpcionTalla {
  nombreGrupo: string;
  talla: string;
  seleccionada: boolean;
  alSeleccionar: () => void;
}

function OpcionTalla({ nombreGrupo, talla, seleccionada, alSeleccionar }: PropsOpcionTalla): JSX.Element {
  const base =
    "relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-tarjeta px-4 py-2 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-terracota";
  const estado = seleccionada
    ? "border border-terracota bg-terracota text-white shadow-xs"
    : "border border-hilo bg-white text-tinta hover:border-terracota hover:bg-lino hover:text-terracota";

  return (
    <label className={`${base} ${estado}`}>
      <input
        type="radio"
        name={nombreGrupo}
        value={talla}
        checked={seleccionada}
        onChange={alSeleccionar}
        className="sr-only"
      />
      {talla}
    </label>
  );
}

function TallaUnica({ talla }: { talla: string }): JSX.Element {
  return (
    <p className="text-sm text-tinta-suave">
      Talla: <span className="font-semibold text-tinta">{talla}</span>
    </p>
  );
}

interface PropsGrupoOpcionesTalla {
  nombreGrupo: string;
  variantes: VarianteProducto[];
  tallaSeleccionada: string | null;
  alSeleccionarTalla: (talla: string) => void;
}

function GrupoOpcionesTalla(props: PropsGrupoOpcionesTalla): JSX.Element {
  const variantesOrdenadas = ordenarPorTalla(props.variantes);

  return (
    <div className="flex flex-wrap gap-2">
      {variantesOrdenadas.map((variante) => (
        <OpcionTalla
          key={variante.id}
          nombreGrupo={props.nombreGrupo}
          talla={variante.talla}
          seleccionada={props.tallaSeleccionada === variante.talla}
          alSeleccionar={() => props.alSeleccionarTalla(variante.talla)}
        />
      ))}
    </div>
  );
}

export interface PropsSelectorTalla {
  variantes: VarianteProducto[];
  tallaSeleccionada: string | null;
  alSeleccionarTalla: (talla: string) => void;
}

/**
 * Selector accesible de tallas para la ficha de producto (AC 5.3).
 * Usa radios nativos dentro de fieldset/legend; si solo hay una talla, la muestra como texto.
 */
export function SelectorTalla(props: PropsSelectorTalla): JSX.Element | null {
  const nombreGrupo = useId();

  if (props.variantes.length === 0) return null;
  if (props.variantes.length === 1) return <TallaUnica talla={props.variantes[0]!.talla} />;

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-tinta">Elige tu talla</legend>
      <GrupoOpcionesTalla
        nombreGrupo={nombreGrupo}
        variantes={props.variantes}
        tallaSeleccionada={props.tallaSeleccionada}
        alSeleccionarTalla={props.alSeleccionarTalla}
      />
    </fieldset>
  );
}
