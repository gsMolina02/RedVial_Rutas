import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { CODIGO_VIA_AUSENTE, FILTROS_INICIALES, type Filtros } from '../types/filtros';
import { aplicarFiltros } from './aplicarFiltros';

const rutas = [
  crearRuta({
    id: 'a',
    provincia: 'ORELLANA',
    nombre: 'INÉS ARANGO - TIGUINO',
    codigo_via: 'E45A',
    longitud_km: 20,
    obras: [crearObra({ anio: 2018, tipo: 'PUENTE', codigo_contrato: 'LICO-001' })],
  }),
  crearRuta({
    id: 'b',
    provincia: 'NAPO',
    codigo_via: null,
    longitud_km: 55,
    obras: [
      crearObra({ codigo_contrato: 'SIN_CODIGO', link: null, contratista: 'CONSTRUCTORA SUR' }),
    ],
  }),
  crearRuta({ id: 'c', provincia: 'NAPO', codigo_via: 'E20', longitud_km: null, obras: [] }),
  crearRuta({
    id: 'd',
    provincia: 'ORELLANA',
    codigo_via: 'E20',
    longitud_km: 8,
    obras: [
      crearObra({ anio: 2018, tipo: 'CARRETERA', link: 'http://inseguro.example' }),
      crearObra({ anio: 2022, tipo: 'PUENTE', codigo_contrato: 'SIN_CODIGO' }),
    ],
  }),
];

const ids = (cambios: Partial<Filtros>): string[] =>
  aplicarFiltros(rutas, { ...FILTROS_INICIALES, ...cambios }).map((r) => r.id);

describe('aplicarFiltros', () => {
  it('sin filtros devuelve todas las rutas', () => {
    expect(ids({})).toEqual(['a', 'b', 'c', 'd']);
  });

  it('filtra por una o varias provincias', () => {
    expect(ids({ provincias: ['NAPO'] })).toEqual(['b', 'c']);
    expect(ids({ provincias: ['NAPO', 'ORELLANA'] })).toEqual(['a', 'b', 'c', 'd']);
  });

  it('filtra por código de vía, incluidos los tramos sin código', () => {
    expect(ids({ codigoVia: 'e20' })).toEqual(['c', 'd']);
    expect(ids({ codigoVia: CODIGO_VIA_AUSENTE })).toEqual(['b']);
  });

  it('busca sin distinguir tildes ni mayúsculas en nombre, contratista y código', () => {
    expect(ids({ texto: 'ines arango' })).toEqual(['a']);
    expect(ids({ texto: 'constructora sur' })).toEqual(['b']);
    expect(ids({ texto: 'lico-001' })).toEqual(['a']);
  });

  it('filtra por rango de longitud y excluye las rutas sin longitud', () => {
    expect(ids({ longitudMin: 10 })).toEqual(['a', 'b']);
    expect(ids({ longitudMin: 5, longitudMax: 20 })).toEqual(['a', 'd']);
  });

  it('filtra con obras y sin obras', () => {
    expect(ids({ obras: 'con' })).toEqual(['a', 'b', 'd']);
    expect(ids({ obras: 'sin' })).toEqual(['c']);
  });

  it('SIN_CODIGO deja solo las rutas con alguna obra sin código', () => {
    expect(ids({ codigoContrato: 'sin' })).toEqual(['b', 'd']);
    expect(ids({ codigoContrato: 'con' })).toEqual(['a', 'd']);
  });

  it('solo cuenta como enlace un https válido', () => {
    expect(ids({ enlace: 'con' })).toEqual(['a', 'd']);
    expect(ids({ enlace: 'sin' })).toEqual(['b', 'd']);
  });

  it('exige que año, tipo y código se cumplan en una misma obra', () => {
    expect(ids({ anio: 2018, tipo: 'PUENTE' })).toEqual(['a']);
    expect(ids({ anio: 2018, codigoContrato: 'sin' })).toEqual([]);
    expect(ids({ anio: 2022, codigoContrato: 'sin' })).toEqual(['d']);
  });

  it('combina filtros de ruta y de obra', () => {
    expect(ids({ provincias: ['ORELLANA'], tipo: 'PUENTE', longitudMax: 10 })).toEqual(['d']);
  });
});

describe('provincias', () => {
  it('coinciden sin importar tildes ni mayúsculas', () => {
    const conTilde = [crearRuta({ id: 'x', provincia: 'Bolivar' })];
    expect(
      aplicarFiltros(conTilde, { ...FILTROS_INICIALES, provincias: ['BOLÍVAR'] }),
    ).toHaveLength(1);
  });
});
