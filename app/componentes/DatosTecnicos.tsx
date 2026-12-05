import type { JSX } from "react";

import { Etiqueta } from "~/componentes/Etiqueta";
import type { PatronConRelaciones, VarianteProducto } from "~/lib/catalogo.servidor";
import { ordenarPorTalla } from "~/lib/formato";

/** Convierte claves JSONB tipo "largo_desde_cintura" en "Largo desde cintura". */
export function formatearNombreMedida(clave: string): string {
  const texto = clave.replace(/_/g, " ").trim();
  if (!texto) return "";
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function tieneMedidas(variante: VarianteProducto): boolean {
  return Boolean(variante.medidas && Object.keys(variante.medidas).length > 0);
}

function obtenerClavesMedidas(variantes: VarianteProducto[]): string[] {
  const claves = new Set<string>();
  for (const variante of variantes) {
    if (variante.medidas) {
      for (const clave of Object.keys(variante.medidas)) {
        claves.add(clave);
      }
    }
  }
  return Array.from(claves);
}

function ElementoEspecificacion({
  etiqueta,
  valor,
}: {
  etiqueta: string;
  valor: JSX.Element | string;
}): JSX.Element {
  return (
    <div className="rounded-tarjeta border border-hilo bg-white p-4">
      <dt className="text-xs font-semibold tracking-wider text-tinta-suave uppercase">{etiqueta}</dt>
      <dd className="mt-1 text-base text-tinta">{valor}</dd>
    </div>
  );
}

function MargenCosturaBadge({ incluyeMargen }: { incluyeMargen: boolean }): JSX.Element {
  if (incluyeMargen) {
    return (
      <span className="inline-flex items-center rounded-full bg-salvia-claro px-3 py-1 text-sm font-semibold text-tinta">
        Sí, incluye margen de costura
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-lino px-3 py-1 text-sm font-semibold text-tinta">
      No incluye margen de costura
    </span>
  );
}

function ListaEspecificaciones({
  patron,
  hojasA4Seleccionadas,
}: {
  patron: PatronConRelaciones;
  hojasA4Seleccionadas: number | null;
}): JSX.Element | null {
  const tela = patron.tela_recomendada?.trim();
  const metraje = patron.metraje?.trim();
  const hayCampos = Boolean(
    patron.nivel || patron.margen_costura !== null || tela || metraje || hojasA4Seleccionadas !== null,
  );
  if (!hayCampos) return null;

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {patron.nivel && (
        <ElementoEspecificacion etiqueta="Nivel" valor={<Etiqueta>{patron.nivel}</Etiqueta>} />
      )}
      {patron.margen_costura !== null && (
        <ElementoEspecificacion
          etiqueta="Margen de costura"
          valor={<MargenCosturaBadge incluyeMargen={patron.margen_costura} />}
        />
      )}
      {tela && <ElementoEspecificacion etiqueta="Tela recomendada" valor={tela} />}
      {metraje && <ElementoEspecificacion etiqueta="Metraje" valor={metraje} />}
      {hojasA4Seleccionadas !== null && (
        <ElementoEspecificacion etiqueta="Hojas A4" valor={`${hojasA4Seleccionadas} hojas`} />
      )}
    </dl>
  );
}

function FilaTablaTalla({
  variante,
  mostrarHojasA4,
  clavesMedidas,
}: {
  variante: VarianteProducto;
  mostrarHojasA4: boolean;
  clavesMedidas: string[];
}): JSX.Element {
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
      {clavesMedidas.map((clave) => {
        const valor = variante.medidas?.[clave];
        return (
          <td key={clave} className="px-4 py-3 whitespace-nowrap text-tinta-suave">
            {valor !== undefined && valor !== null ? `${valor} cm` : "—"}
          </td>
        );
      })}
    </tr>
  );
}

function TablaDetallesPorTalla({
  variantes,
  mostrarHojasA4,
  clavesMedidas,
}: {
  variantes: VarianteProducto[];
  mostrarHojasA4: boolean;
  clavesMedidas: string[];
}): JSX.Element {
  const textoCaption =
    clavesMedidas.length > 0 ? "Medidas orientativas por talla (en cm)" : "Hojas A4 por talla";

  return (
    <div className="overflow-x-auto rounded-tarjeta border border-hilo bg-white">
      <table className="w-full border-collapse text-sm">
        <caption className="bg-lino px-4 py-3 text-left text-sm font-semibold text-tinta">
          {textoCaption}
        </caption>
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
      </table>
    </div>
  );
}

export interface PropsDatosTecnicos {
  patron: PatronConRelaciones;
  tallaSeleccionada: string | null;
}

/**
 * Sección de especificaciones técnicas opcionales del patrón (AC 5.5).
 * Oculta los campos no indicados y la sección completa si no hay datos técnicos.
 */
export function DatosTecnicos({ patron, tallaSeleccionada }: PropsDatosTecnicos): JSX.Element | null {
  const varianteSeleccionada = tallaSeleccionada
    ? patron.variantes.find((v) => v.talla === tallaSeleccionada)
    : undefined;

  const hojasA4Seleccionadas = varianteSeleccionada ? varianteSeleccionada.hojas_a4 : null;
  const variantesTabla = varianteSeleccionada
    ? tieneMedidas(varianteSeleccionada)
      ? [varianteSeleccionada]
      : []
    : ordenarPorTalla(patron.variantes).filter((v) => v.hojas_a4 !== null || tieneMedidas(v));

  const mostrarHojasEnTabla = !varianteSeleccionada && variantesTabla.some((v) => v.hojas_a4 !== null);
  const clavesMedidas = obtenerClavesMedidas(variantesTabla);
  const hayEspecificaciones = Boolean(
    patron.nivel ||
    patron.margen_costura !== null ||
    patron.tela_recomendada?.trim() ||
    patron.metraje?.trim() ||
    hojasA4Seleccionadas !== null,
  );

  if (!hayEspecificaciones && variantesTabla.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="titulo-detalles-patron" className="space-y-6 border-t border-hilo pt-8">
      <h2 id="titulo-detalles-patron" className="text-2xl font-bold text-tinta">
        Detalles del patrón
      </h2>
      <ListaEspecificaciones patron={patron} hojasA4Seleccionadas={hojasA4Seleccionadas} />
      {variantesTabla.length > 0 && (
        <TablaDetallesPorTalla
          variantes={variantesTabla}
          mostrarHojasA4={mostrarHojasEnTabla}
          clavesMedidas={clavesMedidas}
        />
      )}
    </section>
  );
}
