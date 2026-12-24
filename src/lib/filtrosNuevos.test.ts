import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { FILTROS_INICIALES } from '../types/filtros';
import { aplicarFiltros, recortarObras } from './aplicarFiltros';
import { describirFiltrosActivos } from './filtrosActivos';
import { opcionesSincronizadas } from './opcionesFiltro';
import { leerZona, provinciaEnZona } from './zonas';

/* Datos ficticios de prueba. */
const rutas = [
  crearRuta({
    id: 'e35-azuay',
    codigo_via: 'E35',
    provincia: 'AZUAY',
    obras: [
      crearObra({ nombre: 'Puente sobre el río', codigo_contrato: null }),
      crearObra({ nombre: 'Bacheo' }),
    ],
  }),
  crearRuta({ id: 'e35-canar', codigo_via: 'E35', provincia: 'CAÑAR', obras: [] }),
  crearRuta({ id: 'e20-napo', codigo_via: 'E20', provincia: 'NAPO', obras: [] }),
  crearRuta({ id: 'e20-pichincha', codigo_via: 'E20', provincia: 'PICHINCHA', obras: [] }),
];

describe('zonas', () => {
  it('ubica las provincias en su zona; Pichincha está en las zonas 2 y 9', () => {
    expect(provinciaEnZona('Azuay', '6')).toBe(true);
    expect(provinciaEnZona('PICHINCHA', '2')).toBe(true);
    expect(provinciaEnZona('PICHINCHA', '9')).toBe(true);
    expect(provinciaEnZona('NAPO', '9')).toBe(false);
  });

  it('lee la zona escrita de distintas formas', () => {
    expect(leerZona('Zona 3')).toBe('3');
    expect(leerZona('ZONAL 7')).toBe('7');
    expect(leerZona('z2')).toBe('2');
    expect(leerZona('Zona 12')).toBeNull();
  });
});

describe('filtro por zona y por nombre de obra', () => {
  it('filtra los tramos por zona administrativa', () => {
    const ids = aplicarFiltros(rutas, { ...FILTROS_INICIALES, zona: '6' }).map((r) => r.id);
    expect(ids).toEqual(['e35-azuay', 'e35-canar']);
  });

  it('busca por nombre de obra sin necesitar datos del contrato y recorta las obras', () => {
    const filtros = { ...FILTROS_INICIALES, obra: 'puente' };
    const visibles = recortarObras(aplicarFiltros(rutas, filtros), filtros);
    expect(visibles.map((r) => r.id)).toEqual(['e35-azuay']);
    expect(visibles[0]!.obras.map((o) => o.nombre)).toEqual(['Puente sobre el río']);
  });

  it('describe los filtros nuevos como etiquetas', () => {
    const textos = describirFiltrosActivos({ ...FILTROS_INICIALES, zona: '9', obra: 'puente' }).map(
      (f) => f.texto,
    );
    expect(textos).toEqual(['Zona 9', 'Obra: "puente"']);
  });
});

describe('opcionesSincronizadas', () => {
  it('al elegir una zona, la lista de vías muestra solo las que pasan por ella', () => {
    const opciones = opcionesSincronizadas(rutas, { ...FILTROS_INICIALES, zona: '6' }, [
      'E20',
      'E35',
      'E45',
    ]);
    expect(opciones.codigosVia).toEqual([{ codigo: 'E35', cantidad: 2 }]);
  });

  it('al elegir una vía, las provincias y zonas cuentan solo sus tramos', () => {
    const opciones = opcionesSincronizadas(rutas, { ...FILTROS_INICIALES, codigoVia: 'E20' });
    const conTramos = opciones.provincias.filter((p) => p.cantidad > 0).map((p) => p.nombre);
    expect(conTramos).toEqual(['NAPO', 'PICHINCHA']);
    expect(opciones.zonas.find((z) => z.id === '2')?.cantidad).toBe(2);
    expect(opciones.zonas.find((z) => z.id === '9')?.cantidad).toBe(1);
    expect(opciones.zonas.find((z) => z.id === '6')?.cantidad).toBe(0);
  });

  it('sin otros filtros lista también las vías de la red de referencia', () => {
    const opciones = opcionesSincronizadas(rutas, FILTROS_INICIALES, ['E45']);
    expect(opciones.codigosVia.map((c) => c.codigo)).toEqual(['E20', 'E35', 'E45']);
  });
});
