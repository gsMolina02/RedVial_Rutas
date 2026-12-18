import { describe, expect, it, vi } from 'vitest';
import { interpretarCamino, pedirCamino, type Pedir } from './comoLlegar';

const RESPUESTA = {
  code: 'Ok',
  routes: [
    {
      distance: 21500,
      duration: 1800,
      geometry: {
        coordinates: [
          [-78.48, -0.18],
          [-78.45, -0.25],
          [-78.44, -0.33],
        ],
      },
    },
  ],
};

describe('interpretarCamino', () => {
  it('extrae línea, distancia en km y duración en minutos', () => {
    const camino = interpretarCamino(RESPUESTA);
    expect(camino?.distanciaKm).toBeCloseTo(21.5);
    expect(camino?.duracionMin).toBe(30);
    expect(camino?.linea[0]).toEqual({ lat: -0.18, lng: -78.48 });
  });

  it('devuelve null si OSRM no encontró camino', () => {
    expect(interpretarCamino({ code: 'NoRoute', routes: [] })).toBeNull();
  });
});

describe('pedirCamino', () => {
  it('pide el camino en auto entre origen y destino', async () => {
    const pedir = vi.fn<Pedir>(() => Promise.resolve(new Response(JSON.stringify(RESPUESTA))));
    const camino = await pedirCamino(
      { lat: -0.18, lng: -78.48 },
      { lat: -0.33, lng: -78.44 },
      pedir,
      'https://osrm.prueba',
    );
    expect(camino.distanciaKm).toBeCloseTo(21.5);
    expect(pedir.mock.calls[0]?.[0]).toBe(
      'https://osrm.prueba/route/v1/driving/-78.480000,-0.180000;-78.440000,-0.330000?overview=full&geometries=geojson',
    );
  });

  it('rechaza si el servidor responde con error', async () => {
    const pedir = () => Promise.resolve(new Response('', { status: 503 }));
    await expect(
      pedirCamino({ lat: 0, lng: 0 }, { lat: 1, lng: 1 }, pedir, 'https://osrm.prueba'),
    ).rejects.toThrow();
  });
});
