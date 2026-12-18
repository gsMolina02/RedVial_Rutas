import { describe, expect, it } from 'vitest';
import { validarRedReferencia } from './cargarRedReferencia';

describe('validarRedReferencia', () => {
  it('convierte los pares [lat, lng] en coordenadas', () => {
    const resultado = validarRedReferencia({
      fuente: 'OSM',
      licencia: 'ODbL',
      descargado: '2026-12-18',
      vias: [
        {
          codigo: 'E35',
          longitud_km: 10,
          lineas: [
            [
              [-0.2, -78.5],
              [-0.3, -78.6],
            ],
          ],
        },
      ],
    });
    expect(resultado).toEqual({
      ok: true,
      red: {
        fuente: 'OSM',
        licencia: 'ODbL',
        descargado: '2026-12-18',
        vias: [
          {
            codigo: 'E35',
            nombres: [],
            longitudKm: 10,
            lineas: [
              [
                { lat: -0.2, lng: -78.5 },
                { lat: -0.3, lng: -78.6 },
              ],
            ],
          },
        ],
      },
    });
  });

  it('rechaza coordenadas fuera de rango', () => {
    const resultado = validarRedReferencia({
      fuente: 'OSM',
      licencia: 'ODbL',
      descargado: '2026-12-18',
      vias: [
        {
          codigo: 'E35',
          longitud_km: 10,
          lineas: [
            [
              [-200, -78.5],
              [-0.3, -78.6],
            ],
          ],
        },
      ],
    });
    expect(resultado.ok).toBe(false);
  });
});
