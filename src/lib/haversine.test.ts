import { describe, expect, it } from 'vitest';
import { crearRuta } from '../test/fabricas';
import { distanciaAPolilinea, haversineKm } from './haversine';
import { buscarRutaCercana } from './rutaCercana';

describe('haversineKm', () => {
  it('es cero para el mismo punto', () => {
    expect(haversineKm({ lat: -1, lng: -78 }, { lat: -1, lng: -78 })).toBe(0);
  });

  it('un grado de latitud mide unos 111,2 km', () => {
    expect(haversineKm({ lat: 0, lng: -78 }, { lat: 1, lng: -78 })).toBeCloseTo(111.19, 1);
  });

  it('es simétrica', () => {
    const a = { lat: -0.18, lng: -78.47 };
    const b = { lat: -2.19, lng: -79.89 };
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 10);
  });
});

describe('distanciaAPolilinea', () => {
  const linea = [
    { lat: 0, lng: -78 },
    { lat: 0, lng: -77 },
  ];

  it('mide hasta el punto interior más próximo del segmento, no hasta un vértice', () => {
    const resultado = distanciaAPolilinea({ lat: 0.1, lng: -77.5 }, linea);
    expect(resultado?.punto.lng).toBeCloseTo(-77.5, 6);
    expect(resultado?.punto.lat).toBeCloseTo(0, 6);
    expect(resultado?.distanciaKm).toBeCloseTo(11.12, 1);
  });

  it('usa el extremo cuando el punto queda fuera del segmento', () => {
    const resultado = distanciaAPolilinea({ lat: 0, lng: -76 }, linea);
    expect(resultado?.punto).toEqual({ lat: 0, lng: -77 });
  });

  it('devuelve null para una línea vacía', () => {
    expect(distanciaAPolilinea({ lat: 0, lng: 0 }, [])).toBeNull();
  });
});

describe('buscarRutaCercana', () => {
  it('elige la ruta con el trazado más próximo e ignora las rutas sin ubicación', () => {
    const lejana = crearRuta({ id: 'lejana' });
    const cercana = crearRuta({
      id: 'cercana',
      origen: { nombre: null, coordenada: { lat: -2, lng: -79 } },
      destino: { nombre: null, coordenada: { lat: -2, lng: -78.9 } },
    });
    const sinUbicacion = crearRuta({ id: 'sin', origen: null, destino: null });
    const resultado = buscarRutaCercana(
      { lat: -2.01, lng: -78.95 },
      [lejana, sinUbicacion, cercana],
      {},
    );
    expect(resultado?.rutaId).toBe('cercana');
    expect(resultado?.distanciaKm).toBeCloseTo(1.11, 1);
  });
});
