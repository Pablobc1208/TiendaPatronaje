import type { JSX } from "react";

import { Etiqueta } from "~/componentes/Etiqueta";
import { TablaDetallesPorTalla } from "~/componentes/TablaMedidas";
import type { PatronConRelaciones, VarianteProducto } from "~/lib/catalogo.servidor";
import { ordenarPorTalla } from "~/lib/formato";

export { formatearNombreMedida } from "~/componentes/TablaMedidas";

interface Especificacion {
  etiqueta: string;
  valor: JSX.Element | string;
}

interface DatosTecnicosPreparados {
  especificaciones: Especificacion[];
  variantesTabla: VarianteProducto[];
  mostrarHojasEnTabla: boolean;
  clavesMedidas: string[];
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

function obtenerVariantesTabla(
  variantes: VarianteProducto[],
  varianteSeleccionada?: VarianteProducto,
): VarianteProducto[] {
  if (varianteSeleccionada) {
    return tieneMedidas(varianteSeleccionada) ? [varianteSeleccionada] : [];
  }
  return ordenarPorTalla(variantes).filter((v) => v.hojas_a4 !== null || tieneMedidas(v));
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

function construirEspecificaciones(patron: PatronConRelaciones, hojasA4: number | null): Especificacion[] {
  const tela = patron.tela_recomendada?.trim();
  const metraje = patron.metraje?.trim();
  const lista: Especificacion[] = [];
  if (patron.nivel) lista.push({ etiqueta: "Nivel", valor: <Etiqueta>{patron.nivel}</Etiqueta> });
  if (patron.margen_costura !== null) {
    lista.push({
      etiqueta: "Margen de costura",
      valor: <MargenCosturaBadge incluyeMargen={patron.margen_costura} />,
    });
  }
  if (tela) lista.push({ etiqueta: "Tela recomendada", valor: tela });
  if (metraje) lista.push({ etiqueta: "Metraje", valor: metraje });
  if (hojasA4 !== null) lista.push({ etiqueta: "Hojas A4", valor: `${hojasA4} hojas` });
  return lista;
}

function prepararDatosTecnicos(
  patron: PatronConRelaciones,
  tallaSeleccionada: string | null,
): DatosTecnicosPreparados {
  const variante = tallaSeleccionada
    ? patron.variantes.find((v) => v.talla === tallaSeleccionada)
    : undefined;
  const hojasA4 = variante ? variante.hojas_a4 : null;
  const variantesTabla = obtenerVariantesTabla(patron.variantes, variante);

  return {
    especificaciones: construirEspecificaciones(patron, hojasA4),
    variantesTabla,
    mostrarHojasEnTabla: !variante && variantesTabla.some((v) => v.hojas_a4 !== null),
    clavesMedidas: obtenerClavesMedidas(variantesTabla),
  };
}

function ElementoEspecificacion({ etiqueta, valor }: Especificacion): JSX.Element {
  return (
    <div className="rounded-tarjeta border border-hilo bg-white p-4">
      <dt className="text-xs font-semibold tracking-wider text-tinta-suave uppercase">{etiqueta}</dt>
      <dd className="mt-1 text-base text-tinta">{valor}</dd>
    </div>
  );
}

function ListaEspecificaciones({ items }: { items: Especificacion[] }): JSX.Element | null {
  if (items.length === 0) return null;

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <ElementoEspecificacion key={item.etiqueta} etiqueta={item.etiqueta} valor={item.valor} />
      ))}
    </dl>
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
  const datos = prepararDatosTecnicos(patron, tallaSeleccionada);
  if (datos.especificaciones.length === 0 && datos.variantesTabla.length === 0) return null;

  return (
    <section aria-labelledby="titulo-detalles-patron" className="space-y-6 border-t border-hilo pt-8">
      <h2 id="titulo-detalles-patron" className="text-2xl font-bold text-tinta">
        Detalles del patrón
      </h2>
      <ListaEspecificaciones items={datos.especificaciones} />
      {datos.variantesTabla.length > 0 && (
        <TablaDetallesPorTalla
          variantes={datos.variantesTabla}
          mostrarHojasA4={datos.mostrarHojasEnTabla}
          clavesMedidas={datos.clavesMedidas}
        />
      )}
    </section>
  );
}
