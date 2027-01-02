import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type JSX,
  type ReactNode,
} from "react";

import {
  añadirLinea,
  CLAVE_CARRITO_LOCALSTORAGE,
  estaEnCarrito as contieneVariante,
  leerCarrito,
  quitarLinea,
  serializar,
  totalCentimos,
  type LineaCarrito,
} from "./carrito";

/** API expuesta por el contexto global del carrito. */
export interface ValorContextoCarrito {
  lineas: LineaCarrito[];
  hidratado: boolean;
  añadir: (linea: LineaCarrito) => boolean;
  quitar: (varianteId: string) => void;
  vaciar: () => void;
  estaEnCarrito: (varianteId: string) => boolean;
  total: number;
}

interface AlmacenCarrito {
  leerSnapshot: () => LineaCarrito[];
  escribir: (lineas: LineaCarrito[]) => void;
  suscribir: (oyente: () => void) => () => void;
}

const LINEAS_VACIAS: LineaCarrito[] = [];
const ContextoCarrito = createContext<ValorContextoCarrito | null>(null);

function suscribirVacio(): () => void {
  return () => {};
}

function crearLectorSnapshot(estado: {
  ultimoTexto: string | null | undefined;
  ultimasLineas: LineaCarrito[];
  enMemoria: boolean;
}): () => LineaCarrito[] {
  return () => {
    if (estado.enMemoria) return estado.ultimasLineas;
    try {
      const texto = window.localStorage.getItem(CLAVE_CARRITO_LOCALSTORAGE);
      if (texto !== estado.ultimoTexto) {
        estado.ultimoTexto = texto;
        estado.ultimasLineas = leerCarrito(texto);
      }
      return estado.ultimasLineas;
    } catch {
      estado.enMemoria = true;
      return estado.ultimasLineas;
    }
  };
}

function crearEscritorSnapshot(
  estado: { ultimoTexto: string | null | undefined; ultimasLineas: LineaCarrito[]; enMemoria: boolean },
  notificar: () => void,
): (lineas: LineaCarrito[]) => void {
  return (lineas: LineaCarrito[]) => {
    const texto = serializar(lineas);
    estado.ultimoTexto = texto;
    estado.ultimasLineas = lineas;
    try {
      window.localStorage.setItem(CLAVE_CARRITO_LOCALSTORAGE, texto);
      estado.enMemoria = false;
    } catch {
      estado.enMemoria = true;
    }
    notificar();
  };
}

function crearSuscriptorStorage(
  oyentes: Set<() => void>,
  estado: { ultimoTexto: string | null | undefined; enMemoria: boolean },
  notificar: () => void,
): (oyente: () => void) => () => void {
  return (oyente: () => void) => {
    oyentes.add(oyente);
    function alCambiarStorage(evento: StorageEvent): void {
      if (evento.key !== null && evento.key !== CLAVE_CARRITO_LOCALSTORAGE) return;
      estado.ultimoTexto = undefined;
      estado.enMemoria = false;
      notificar();
    }
    window.addEventListener("storage", alCambiarStorage);
    return () => {
      oyentes.delete(oyente);
      window.removeEventListener("storage", alCambiarStorage);
    };
  };
}

function crearAlmacenCarrito(): AlmacenCarrito {
  const oyentes = new Set<() => void>();
  const estado = {
    ultimoTexto: undefined as string | null | undefined,
    ultimasLineas: LINEAS_VACIAS,
    enMemoria: false,
  };
  const notificar = (): void => {
    for (const oyente of oyentes) oyente();
  };
  return {
    leerSnapshot: crearLectorSnapshot(estado),
    escribir: crearEscritorSnapshot(estado, notificar),
    suscribir: crearSuscriptorStorage(oyentes, estado, notificar),
  };
}

function useAccionesCarrito(
  almacen: AlmacenCarrito,
): Pick<ValorContextoCarrito, "añadir" | "quitar" | "vaciar"> {
  const añadir = useCallback(
    (linea: LineaCarrito): boolean => {
      const resultado = añadirLinea(almacen.leerSnapshot(), linea);
      if (resultado.yaEstaba) return false;
      almacen.escribir(resultado.lineas);
      return true;
    },
    [almacen],
  );
  const quitar = useCallback(
    (varianteId: string): void => almacen.escribir(quitarLinea(almacen.leerSnapshot(), varianteId)),
    [almacen],
  );
  const vaciar = useCallback((): void => almacen.escribir([]), [almacen]);
  return { añadir, quitar, vaciar };
}

function useValorCarrito(almacen: AlmacenCarrito): ValorContextoCarrito {
  const hidratado = useSyncExternalStore(
    suscribirVacio,
    () => true,
    () => false,
  );
  const lineas = useSyncExternalStore(almacen.suscribir, almacen.leerSnapshot, () => LINEAS_VACIAS);
  const { añadir, quitar, vaciar } = useAccionesCarrito(almacen);
  return useMemo<ValorContextoCarrito>(
    () => ({
      lineas,
      hidratado,
      añadir,
      quitar,
      vaciar,
      estaEnCarrito: (varianteId: string) => contieneVariante(lineas, varianteId),
      total: totalCentimos(lineas),
    }),
    [lineas, hidratado, añadir, quitar, vaciar],
  );
}

/**
 * Proveedor del carrito respaldado por localStorage mediante useSyncExternalStore.
 * En SSR y en el primer render de hidratación devuelve `[]` e `hidratado = false`.
 */
export function ProveedorCarrito({ children }: { children: ReactNode }): JSX.Element {
  const [almacen] = useState(crearAlmacenCarrito);
  const valor = useValorCarrito(almacen);
  return <ContextoCarrito.Provider value={valor}>{children}</ContextoCarrito.Provider>;
}

/** Devuelve la API del carrito; lanza error si se usa fuera de `ProveedorCarrito`. */
export function useCarrito(): ValorContextoCarrito {
  const contexto = useContext(ContextoCarrito);
  if (!contexto) {
    throw new Error("useCarrito debe usarse dentro de un ProveedorCarrito.");
  }
  return contexto;
}
