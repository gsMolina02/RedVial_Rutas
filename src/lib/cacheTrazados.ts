import type { Coordenada } from '../types/rutas';

/** Geometría y distancia devueltas por OSRM para un tramo. */
export interface GeometriaOsrm {
  coordenadas: Coordenada[];
  distanciaKm: number;
}

export interface AlmacenTrazados {
  leer(clave: string): GeometriaOsrm | null;
  guardar(clave: string, geometria: GeometriaOsrm): void;
}

/** Prefijo versionado: si cambia el formato guardado, basta con subir la versión. */
const PREFIJO = 'red-vial:osrm:v1:';

/** Hash FNV-1a de 32 bits de las coordenadas (6 decimales), en hexadecimal. */
export function hashCoordenadas(puntos: Coordenada[]): string {
  const texto = puntos.map((p) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join(';');
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Clave = id de la ruta + hash de sus coordenadas. Si cambian los puntos, cambia la clave. */
export function claveCache(idRuta: string, puntos: Coordenada[]): string {
  return `${idRuta}:${hashCoordenadas(puntos)}`;
}

const redondear = (valor: number): number => Math.round(valor * 1e5) / 1e5;

function codificar(geometria: GeometriaOsrm): { d: number; c: Array<[number, number]> } {
  return {
    d: geometria.distanciaKm,
    c: geometria.coordenadas.map((p) => [redondear(p.lat), redondear(p.lng)]),
  };
}

function decodificar(valor: unknown): GeometriaOsrm | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { d, c } = valor as { d?: unknown; c?: unknown };
  if (typeof d !== 'number' || !Array.isArray(c) || c.length < 2) return null;
  const coordenadas: Coordenada[] = [];
  for (const par of c) {
    if (!Array.isArray(par) || typeof par[0] !== 'number' || typeof par[1] !== 'number') {
      return null;
    }
    coordenadas.push({ lat: par[0], lng: par[1] });
  }
  return { coordenadas, distanciaKm: d };
}

/**
 * Caché en localStorage. Todo acceso va en try/catch: si el almacenamiento está
 * bloqueado, lleno o corrupto, la página sigue sin caché.
 */
export function crearAlmacenLocal(
  obtenerAlmacen: () => Storage = () => window.localStorage,
): AlmacenTrazados {
  return {
    leer(clave) {
      try {
        const texto = obtenerAlmacen().getItem(PREFIJO + clave);
        return texto === null ? null : decodificar(JSON.parse(texto));
      } catch {
        return null;
      }
    },
    guardar(clave, geometria) {
      try {
        obtenerAlmacen().setItem(PREFIJO + clave, JSON.stringify(codificar(geometria)));
      } catch {
        // Sin caché: el trazado se volverá a pedir en la próxima visita.
      }
    },
  };
}
