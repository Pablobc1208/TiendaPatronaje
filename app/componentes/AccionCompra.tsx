import { useEffect, useRef, useState, type JSX } from "react";
import { Link } from "react-router";

import { Boton, obtenerClasesBoton } from "~/componentes/Boton";
import type { LineaCarrito } from "~/lib/carrito";
import { useCarrito } from "~/lib/carrito-contexto";
import type { PatronConRelaciones, VarianteProducto } from "~/lib/catalogo.servidor";

function crearLineaCarrito(patron: PatronConRelaciones, variante: VarianteProducto): LineaCarrito {
  return {
    variante_id: variante.id,
    producto_id: patron.id,
    nombre: patron.nombre,
    slug: patron.slug,
    talla: variante.talla,
    precio_centimos: variante.precio_centimos,
  };
}

function obtenerMensajeEstado(
  variante: VarianteProducto | undefined,
  recienAnadida: boolean,
  yaEnCarrito: boolean,
): string {
  if (!variante) return "Elige una talla para añadirlo al carrito";
  if (recienAnadida) return "Añadido al carrito";
  if (yaEnCarrito) return "Ya está en el carrito";
  return "";
}

function useEstadoRecienAnadida(varianteId: string | undefined): {
  recienAnadida: boolean;
  marcarRecienAnadida: () => void;
} {
  const [estado, setEstado] = useState<{ varianteId?: string; recienAnadida: boolean }>({
    varianteId,
    recienAnadida: false,
  });

  if (estado.varianteId !== varianteId) {
    setEstado({ varianteId, recienAnadida: false });
  }

  return {
    recienAnadida: estado.varianteId === varianteId && estado.recienAnadida,
    marcarRecienAnadida: () => setEstado({ varianteId, recienAnadida: true }),
  };
}

function AvisoEntrega(): JSX.Element {
  return (
    <p className="rounded-tarjeta bg-salvia-claro px-4 py-3 text-sm text-tinta">
      Recibirás el patrón en PDF en tu correo nada más pagar, junto con la factura
    </p>
  );
}

interface PropsEnlaceVerCarrito {
  recienAnadida: boolean;
}

function EnlaceVerCarrito({ recienAnadida }: PropsEnlaceVerCarrito): JSX.Element {
  const enlaceRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (recienAnadida) {
      enlaceRef.current?.focus();
    }
  }, [recienAnadida]);

  return (
    <Link ref={enlaceRef} to="/carrito" className={obtenerClasesBoton("principal", true)}>
      Ver carrito
    </Link>
  );
}

interface PropsMensajeEstado {
  mensaje: string;
}

function MensajeEstado({ mensaje }: PropsMensajeEstado): JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className={mensaje ? "text-center text-sm font-medium text-tinta-suave" : "sr-only"}
    >
      {mensaje}
    </div>
  );
}

interface PropsControlCompra {
  deshabilitado: boolean;
  yaEnCarrito: boolean;
  recienAnadida: boolean;
  alAnadir: () => void;
}

function ControlCompra({
  deshabilitado,
  yaEnCarrito,
  recienAnadida,
  alAnadir,
}: PropsControlCompra): JSX.Element {
  if (yaEnCarrito) {
    return <EnlaceVerCarrito recienAnadida={recienAnadida} />;
  }
  return (
    <Boton type="button" variante="principal" anchoCompleto disabled={deshabilitado} onClick={alAnadir}>
      Añadir al carrito
    </Boton>
  );
}

export interface PropsAccionCompra {
  patron: PatronConRelaciones;
  variante?: VarianteProducto;
}

/**
 * Bloque de acción de compra de la ficha de producto (US2, AC 2.1 y AC 2.2).
 * Gestiona la adición al carrito sin duplicar variantes y con anuncios accesibles en role="status".
 */
export function AccionCompra({ patron, variante }: PropsAccionCompra): JSX.Element {
  const { hidratado, añadir, estaEnCarrito } = useCarrito();
  const { recienAnadida, marcarRecienAnadida } = useEstadoRecienAnadida(variante?.id);
  const yaEnCarrito = Boolean(variante && hidratado && estaEnCarrito(variante.id));
  const mostrarRecienAnadida = recienAnadida && yaEnCarrito;
  const alAnadir = (): void => {
    if (variante && añadir(crearLineaCarrito(patron, variante))) marcarRecienAnadida();
  };

  return (
    <div className="space-y-3 pt-1">
      <ControlCompra
        deshabilitado={!variante || !hidratado}
        yaEnCarrito={yaEnCarrito}
        recienAnadida={mostrarRecienAnadida}
        alAnadir={alAnadir}
      />
      <MensajeEstado mensaje={obtenerMensajeEstado(variante, mostrarRecienAnadida, yaEnCarrito)} />
      <AvisoEntrega />
    </div>
  );
}
