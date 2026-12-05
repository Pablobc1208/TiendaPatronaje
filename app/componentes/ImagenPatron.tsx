import type { JSX } from "react";

export interface PropsImagenPatron {
  /** URL de la foto; si falta se muestra el marcador "Foto pendiente". */
  imagen?: string;
  /** Texto alternativo de la imagen; vacío por defecto cuando acompaña a un título visible. */
  alt?: string;
  /** Clases CSS adicionales para el contenedor. */
  className?: string;
}

/**
 * Imagen principal de un patrón o marcador "Foto pendiente" cuando aún no hay fotografía.
 */
export function ImagenPatron({ imagen, alt = "", className = "" }: PropsImagenPatron): JSX.Element {
  return (
    <div className={`aspect-[3/4] overflow-hidden bg-lino ${className}`.trim()}>
      {imagen ? (
        <img src={imagen} alt={alt} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-tinta-suave">Foto pendiente</div>
      )}
    </div>
  );
}
