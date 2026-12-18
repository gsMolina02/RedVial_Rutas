import { describe, expect, it, vi } from 'vitest';
import { crearRuta } from '../test/fabricas';
import type { AlmacenTrazados, GeometriaOsrm } from './cacheTrazados';
import { ColaOSRM } from './colaOSRM';
import {
  construirUrlOsrm,
  crearTrazador,
  interpretarRespuestaOsrm,
  requiereRevision,
  type DependenciasTrazador,
} from './trazarRuta';

/** Respuesta mínima de OSRM con la distancia indicada en km. */
function respuestaOsrm(distanciaKm: number): Response {
  const cuerpo = {
    code: 'Ok',
    routes: [
      {
        distance: distanciaKm * 1000,
        geometry: {
          coordinates: [
            [-78.5, -0.2],
            [-78.55, -0.25],
            [-78.6, -0.3],
          ],
        },
      },
    ],
  };
  return new Response(JSON.stringify(cuerpo), { status: 200 });
}

function almacenEnMemoria(): AlmacenTrazados & { datos: Map<string, GeometriaOsrm> } {
  const datos = new Map<string, GeometriaOsrm>();
  return {
    datos,
    leer: (clave) => datos.get(clave) ?? null,
    guardar: (clave, geometria) => void datos.set(clave, geometria),
  };
}

function dependencias(cambios: Partial<DependenciasTrazador> = {}): DependenciasTrazador {
  return {
    cola: new ColaOSRM(0),
    almacen: almacenEnMemoria(),
    pedir: vi.fn(() => Promise.resolve(respuestaOsrm(10))),
    urlBase: 'https://osrm.prueba',
    tiempoMaximoMs: 1000,
    maxFallosSeguidos: 3,
    estaEnLinea: () => true,
    ...cambios,
  };
}

describe('construirUrlOsrm', () => {
  it('pone origen, intermedios y destino en orden lng,lat', () => {
    const url = construirUrlOsrm('https://router.project-osrm.org', [
      { lat: -0.2, lng: -78.5 },
      { lat: -0.25, lng: -78.55 },
      { lat: -0.3, lng: -78.6 },
    ]);
    expect(url).toBe(
      'https://router.project-osrm.org/route/v1/driving/-78.500000,-0.200000;-78.550000,-0.250000;-78.600000,-0.300000?overview=full&geometries=geojson',
    );
  });
});

describe('interpretarRespuestaOsrm', () => {
  it('rechaza respuestas sin ruta', () => {
    expect(interpretarRespuestaOsrm({ code: 'NoRoute', routes: [] })).toBeNull();
    expect(interpretarRespuestaOsrm(null)).toBeNull();
  });
});

describe('requiereRevision', () => {
  it('marca diferencias mayores a 25 %', () => {
    expect(requiereRevision(12.5, 10)).toBe(false);
    expect(requiereRevision(12.6, 10)).toBe(true);
    expect(requiereRevision(7.4, 10)).toBe(true);
    expect(requiereRevision(50, null)).toBe(false);
  });
});

describe('crearTrazador', () => {
  it('traza por calles, guarda en caché y no repite la petición', async () => {
    const deps = dependencias();
    const ruta = crearRuta({ longitud_km: 10 });
    const trazado = await crearTrazador(deps)(ruta);
    expect(trazado?.fuente).toBe('osrm');
    expect(trazado?.revisar).toBe(false);
    expect(deps.pedir).toHaveBeenCalledTimes(1);

    // Un trazador nuevo (como tras recargar la página) usa la caché.
    const deNuevo = await crearTrazador(deps)(ruta);
    expect(deNuevo?.fuente).toBe('osrm');
    expect(deps.pedir).toHaveBeenCalledTimes(1);
  });

  it('marca "Revisar trazado" si OSRM difiere más de 25 % de la longitud oficial', async () => {
    const deps = dependencias({ pedir: () => Promise.resolve(respuestaOsrm(41)) });
    const trazado = await crearTrazador(deps)(crearRuta({ longitud_km: 20 }));
    expect(trazado?.revisar).toBe(true);
    expect(trazado?.distanciaOsrmKm).toBe(41);
  });

  it('usa línea recta aproximada si OSRM no responde', async () => {
    const deps = dependencias({ pedir: () => Promise.reject(new TypeError('sin red')) });
    const ruta = crearRuta();
    const trazado = await crearTrazador(deps)(ruta);
    expect(trazado?.fuente).toBe('aproximado');
    expect(trazado?.lineas).toEqual([[ruta.origen?.coordenada, ruta.destino?.coordenada]]);
  });

  it('deja de consultar OSRM tras varios fallos seguidos del servidor', async () => {
    const pedir = vi.fn(() => Promise.resolve(new Response('', { status: 503 })));
    const trazar = crearTrazador(dependencias({ pedir, maxFallosSeguidos: 2 }));
    const rutas = ['1', '2', '3', '4'].map((id) => crearRuta({ id }));
    const trazados = await Promise.all(rutas.map(trazar));
    expect(trazados.every((t) => t?.fuente === 'aproximado')).toBe(true);
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it('no consulta OSRM sin conexión', async () => {
    const pedir = vi.fn();
    const trazado = await crearTrazador(dependencias({ pedir, estaEnLinea: () => false }))(
      crearRuta(),
    );
    expect(trazado?.fuente).toBe('aproximado');
    expect(pedir).not.toHaveBeenCalled();
  });

  it('devuelve null para rutas sin ubicación', () => {
    expect(crearTrazador(dependencias())(crearRuta({ origen: null }))).toBeNull();
  });
});
