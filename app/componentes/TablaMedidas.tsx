import type { JSX } from "react";

import type { VarianteProducto } from "~/lib/catalogo.servidor";

/** Convierte claves JSONB tipo "largo_desde_cintura" en "Largo desde cintura". */
export function formatearNombreMedida(clave: string): string {
  const texto = clave.replace(/_/g, " ").trim();
  if (!texto) return "";
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatearValorMedida(valor: unknown): string {
  return valor !== undefined && valor !== null ? `${valor} cm` : "—";
}

interface PropsColumnasTabla {
  mostrarHojasA4: boolean;
  clavesMedidas: string[];
}

function CabeceraTablaTalla({ mostrarHojasA4, clavesMedidas }: PropsColumnasTabla): JSX.Element {
  return (
    <thead>
      <tr className="border-t border-hilo bg-crema text-left text-xs font-semibold tracking-wider text-tinta-suave uppercase">
        <th scope="col" className="px-4 py-3 whitespace-nowrap">
          Talla
        </th>
        {mostrarHojasA4 && (
          <th scope="col" className="px-4 py-3 whitespace-nowrap">
            Hojas A4
          </th>
        )}
        {clavesMedidas.map((clave) => (
          <th key={clave} scope="col" className="px-4 py-3 whitespace-nowrap">
            {formatearNombreMedida(clave)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

interface PropsFilaTabla extends PropsColumnasTabla {
  variante: VarianteProducto;
}

function FilaTablaTalla({ variante, mostrarHojasA4, clavesMedidas }: PropsFilaTabla): JSX.Element {
  return (
    <tr className="border-t border-hilo">
      <th scope="row" className="px-4 py-3 text-left font-semibold whitespace-nowrap text-tinta">
        {variante.talla}
      </th>
      {mostrarHojasA4 && (
        <td className="px-4 py-3 whitespace-nowrap text-tinta-suave">
          {variante.hojas_a4 !== null ? `${variante.hojas_a4}` : "—"}
        </td>
      )}
      {clavesMedidas.map((clave) => (
        <td key={clave} className="px-4 py-3 whitespace-nowrap text-tinta-suave">
          {formatearValorMedida(variante.medidas?.[clave])}
        </td>
      ))}
    </tr>
  );
}

export interface PropsTablaDetalles extends PropsColumnasTabla {
  variantes: VarianteProducto[];
}

function CuerpoTablaTalla({ variantes, mostrarHojasA4, clavesMedidas }: PropsTablaDetalles): JSX.Element {
  return (
    <tbody>
      {variantes.map((variante) => (
        <FilaTablaTalla
          key={variante.id}
          variante={variante}
          mostrarHojasA4={mostrarHojasA4}
          clavesMedidas={clavesMedidas}
        />
      ))}
    </tbody>
  );
}

/**
 * Tabla responsive de medidas orientativas y/o hojas A4 por talla (AC 5.5).
 */
export function TablaDetallesPorTalla(props: PropsTablaDetalles): JSX.Element {
  const textoCaption =
    props.clavesMedidas.length > 0 ? "Medidas orientativas por talla (en cm)" : "Hojas A4 por talla";

  return (
    <div className="overflow-x-auto rounded-tarjeta border border-hilo bg-white">
      <table className="w-full border-collapse text-sm">
        <caption className="bg-lino px-4 py-3 text-left text-sm font-semibold text-tinta">
          {textoCaption}
        </caption>
        <CabeceraTablaTalla mostrarHojasA4={props.mostrarHojasA4} clavesMedidas={props.clavesMedidas} />
        <CuerpoTablaTalla {...props} />
      </table>
    </div>
  );
}
