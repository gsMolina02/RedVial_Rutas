import { describe, expect, it } from 'vitest';
import { claveCache, crearAlmacenLocal } from './cacheTrazados';

const puntos = [
  { lat: -0.2, lng: -78.5 },
  { lat: -0.3, lng: -78.6 },
];

describe('cacheTrazados', () => {
  it('la clave combina el id con un hash que cambia si cambian las coordenadas', () => {
    const clave = claveCache('r1', puntos);
    expect(clave).toMatch(/^r1:[0-9a-f]{8}$/);
    expect(claveCache('r1', [puntos[0], { lat: -0.31, lng: -78.6 }])).not.toBe(clave);
  });

  it('guarda y lee una geometría en localStorage', () => {
    const almacen = crearAlmacenLocal();
    almacen.guardar('r1:abc', { coordenadas: puntos, distanciaKm: 12.3 });
    expect(almacen.leer('r1:abc')).toEqual({ coordenadas: puntos, distanciaKm: 12.3 });
  });

  it('sigue sin caché si el almacenamiento falla o tiene datos corruptos', () => {
    const roto = crearAlmacenLocal(() => {
      throw new Error('bloqueado');
    });
    expect(() => roto.guardar('x', { coordenadas: puntos, distanciaKm: 1 })).not.toThrow();
    expect(roto.leer('x')).toBeNull();

    window.localStorage.setItem('red-vial:osrm:v1:corrupto', '{no es json');
    expect(crearAlmacenLocal().leer('corrupto')).toBeNull();
  });
});
