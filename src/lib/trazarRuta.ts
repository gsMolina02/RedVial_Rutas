import type { Coordenada, Ruta, Trazado } from '../types/rutas';
import { claveCache, type AlmacenTrazados, type GeometriaOsrm } from './cacheTrazados';
import type { ColaOSRM } from './colaOSRM';
import { puntosDeRuta } from './ruta';
import { simplificarLinea } from './simplificar';

export const OSRM_URL_PUBLICA = 'https://router.project-osrm.org';

/** Diferencia relativa máxima aceptada entre la distancia de OSRM y la longitud oficial. */
export const UMBRAL_REVISION = 0.25;

/** Tolerancia de simplificación en grados (unos 5 m). */
const TOLERANCIA_SIMPLIFICACION = 0.00005;

/** Error de una petición a OSRM. servicioCaido distingue un fallo del servidor de una ruta imposible. */
class ErrorOsrm extends Error {
  readonly servicioCaido: boolean;
  constructor(mensaje: string, servicioCaido: boolean) {
    super(mensaje);
    this.name = 'ErrorOsrm';
    this.servicioCaido = servicioCaido;
  }
}

/** URL /route/v1/driving/ con origen, intermedios y destino en orden (OSRM usa lng,lat). */
export function construirUrlOsrm(urlBase: string, puntos: Coordenada[]): string {
  const coordenadas = puntos.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  return `${urlBase}/route/v1/driving/${coordenadas}?overview=full&geometries=geojson`;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}

/** Extrae la geometría y la distancia de la respuesta de OSRM; null si no es válida. */
export function interpretarRespuestaOsrm(json: unknown): GeometriaOsrm | null {
  if (!esObjeto(json) || json.code !== 'Ok' || !Array.isArray(json.routes)) return null;
  const ruta: unknown = json.routes[0];
  if (!esObjeto(ruta) || typeof ruta.distance !== 'number' || !esObjeto(ruta.geometry)) return null;
  const pares = ruta.geometry.coordinates;
  if (!Array.isArray(pares) || pares.length < 2) return null;
  const coordenadas: Coordenada[] = [];
  for (const par of pares) {
    if (!Array.isArray(par) || typeof par[0] !== 'number' || typeof par[1] !== 'number') {
      return null;
    }
    coordenadas.push({ lat: par[1], lng: par[0] });
  }
  return {
    coordenadas: simplificarLinea(coordenadas, TOLERANCIA_SIMPLIFICACION),
    distanciaKm: ruta.distance / 1000,
  };
}

/** true si la distancia de OSRM difiere más de 25 % de la longitud oficial. */
export function requiereRevision(
  distanciaOsrmKm: number,
  longitudOficialKm: number | null,
): boolean {
  if (longitudOficialKm === null || longitudOficialKm <= 0) return false;
  return Math.abs(distanciaOsrmKm - longitudOficialKm) / longitudOficialKm > UMBRAL_REVISION;
}

export function trazadoProvisional(
  puntos: Coordenada[],
  fuente: 'aproximado' | 'pendiente',
): Trazado {
  return { fuente, lineas: [puntos], distanciaOsrmKm: null, revisar: false };
}

/**
 * Trazado que se dibuja antes de tener la respuesta de OSRM: la geometría de la ruta si la
 * trae, o una línea recta provisional entre sus puntos. null si la ruta no tiene ubicación.
 */
export function trazadoInicial(ruta: Ruta): Trazado | null {
  if (ruta.geometria) return trazadoDeGeometria(ruta.geometria);
  const puntos = puntosDeRuta(ruta);
  return puntos ? trazadoProvisional(puntos, 'pendiente') : null;
}

/** Trazado de una ruta que ya trae su geometría (no necesita OSRM). */
export function trazadoDeGeometria(geometria: Coordenada[][]): Trazado {
  return { fuente: 'osm', lineas: geometria, distanciaOsrmKm: null, revisar: false };
}

function trazadoDesdeOsrm(geometria: GeometriaOsrm, longitudOficialKm: number | null): Trazado {
  return {
    fuente: 'osrm',
    lineas: [geometria.coordenadas],
    distanciaOsrmKm: geometria.distanciaKm,
    revisar: requiereRevision(geometria.distanciaKm, longitudOficialKm),
  };
}

export interface DependenciasTrazador {
  cola: ColaOSRM;
  almacen: AlmacenTrazados;
  pedir: (url: string, opciones: RequestInit) => Promise<Response>;
  urlBase: string;
  tiempoMaximoMs: number;
  /** Fallos seguidos del servidor tras los cuales se deja de consultar OSRM en esta sesión. */
  maxFallosSeguidos: number;
  estaEnLinea: () => boolean;
}

/**
 * Crea la función trazarRuta. Mantiene en memoria las promesas ya iniciadas (evita
 * peticiones duplicadas) y deja de consultar OSRM si el servidor falla varias veces seguidas.
 */
export function crearTrazador(deps: DependenciasTrazador) {
  const enCurso = new Map<string, Promise<Trazado>>();
  let fallosSeguidos = 0;
  const servicioNoDisponible = () =>
    fallosSeguidos >= deps.maxFallosSeguidos || !deps.estaEnLinea();

  async function pedirGeometria(puntos: Coordenada[]): Promise<GeometriaOsrm> {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), deps.tiempoMaximoMs);
    try {
      let respuesta: Response;
      try {
        respuesta = await deps.pedir(construirUrlOsrm(deps.urlBase, puntos), {
          signal: control.signal,
        });
      } catch {
        throw new ErrorOsrm('Sin respuesta de OSRM', true);
      }
      if (respuesta.status === 429 || respuesta.status >= 500) {
        throw new ErrorOsrm(`OSRM respondió ${respuesta.status}`, true);
      }
      const geometria = interpretarRespuestaOsrm(await respuesta.json().catch(() => null));
      if (!geometria) throw new ErrorOsrm('OSRM no encontró un recorrido', false);
      return geometria;
    } finally {
      clearTimeout(temporizador);
    }
  }

  async function resolver(ruta: Ruta, puntos: Coordenada[]): Promise<Trazado> {
    const clave = claveCache(ruta.id, puntos);
    const guardado = deps.almacen.leer(clave);
    if (guardado) return trazadoDesdeOsrm(guardado, ruta.longitud_km);
    if (servicioNoDisponible()) return trazadoProvisional(puntos, 'aproximado');
    try {
      const geometria = await deps.cola.encolar(() => pedirGeometria(puntos), servicioNoDisponible);
      fallosSeguidos = 0;
      deps.almacen.guardar(clave, geometria);
      return trazadoDesdeOsrm(geometria, ruta.longitud_km);
    } catch (error) {
      if (error instanceof ErrorOsrm && error.servicioCaido) fallosSeguidos += 1;
      return trazadoProvisional(puntos, 'aproximado');
    }
  }

  /**
   * Devuelve el trazado de la ruta: su geometría si la trae; si no, el recorrido de OSRM entre
   * origen y destino. null si no tiene ubicación.
   */
  return function trazarRuta(ruta: Ruta): Promise<Trazado> | null {
    if (ruta.geometria) return Promise.resolve(trazadoDeGeometria(ruta.geometria));
    const puntos = puntosDeRuta(ruta);
    if (!puntos) return null;
    const clave = claveCache(ruta.id, puntos);
    let promesa = enCurso.get(clave);
    if (!promesa) {
      promesa = resolver(ruta, puntos);
      enCurso.set(clave, promesa);
    }
    return promesa;
  };
}
