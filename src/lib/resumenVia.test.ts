import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { FILTROS_INICIALES } from '../types/filtros';
import type { RedReferencia } from '../types/redReferencia';
import { opcionesDeFiltro, opcionesDeObra } from './opcionesFiltro';
import { resumirVia } from './resumenVia';

const rutas = [
  crearRuta({
    id: 'a',
    codigo_via: 'E35',
    longitud_km: 20,
    obras: [crearObra({ anio: 2018, tipo: 'PUENTE' }), crearObra({ anio: 2021, tipo: 'VIA' })],
  }),
  crearRuta({ id: 'b', codigo_via: 'e35', longitud_km: 12.5, obras: [crearObra({ anio: 2018 })] }),
  crearRuta({ id: 'c', codigo_via: 'E20', obras: [crearObra({ anio: 2010, tipo: 'AEROPUERTO' })] }),
];

const red: RedReferencia = {
  fuente: 'OSM',
  licencia: 'ODbL',
  descargado: '2026-12-18',
  vias: [{ codigo: 'E35', nombres: ['Panamericana Sur'], longitudKm: 1103.6, lineas: [] }],
};

describe('resumirVia', () => {
  it('combina el nombre y la longitud de OSM con los tramos y obras cargados', () => {
    expect(resumirVia('E35', rutas, red)).toEqual({
      codigo: 'E35',
      nombres: ['Panamericana Sur'],
      longitudOsmKm: 1103.6,
      tramos: 2,
      longitudOficialKm: 32.5,
      obras: 3,
      anios: [2018, 2021],
      tipos: ['PUENTE', 'CARRETERA', 'VIA'],
    });
  });

  it('usa los nombres de los tramos si la vía no está en la red de referencia', () => {
    const resumen = resumirVia('E20', rutas, red);
    expect(resumen.nombres).toEqual(['ORIGEN - DESTINO']);
    expect(resumen.longitudOsmKm).toBeNull();
  });
});

describe('opcionesDeObra', () => {
  it('ofrece solo los años y tipos de la vía elegida', () => {
    const opciones = opcionesDeObra(rutas, { ...FILTROS_INICIALES, codigoVia: 'E20' });
    expect(opciones).toEqual({ anios: [2010], tipos: ['AEROPUERTO'] });
  });

  it('conserva el valor elegido aunque ya no tenga resultados', () => {
    const opciones = opcionesDeObra(rutas, { ...FILTROS_INICIALES, codigoVia: 'E20', anio: 2018 });
    expect(opciones.anios).toEqual([2018, 2010]);
  });
});

describe('opcionesDeFiltro', () => {
  it('ofrece siempre las 24 provincias y une las escritas sin tilde', () => {
    const opciones = opcionesDeFiltro([crearRuta({ provincia: 'Bolivar' })]);
    expect(opciones.provincias).toHaveLength(24);
    expect(opciones.provincias.find((p) => p.nombre === 'BOLÍVAR')?.cantidad).toBe(1);
    expect(opciones.provincias.find((p) => p.nombre === 'NAPO')?.cantidad).toBe(0);
  });
});
