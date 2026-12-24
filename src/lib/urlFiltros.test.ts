import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES, type Filtros } from '../types/filtros';
import { filtrosAQueryString, leerFiltrosDeUrl } from './urlFiltros';

describe('urlFiltros', () => {
  it('los filtros iniciales producen una query string vacía', () => {
    expect(filtrosAQueryString(FILTROS_INICIALES)).toBe('');
  });

  it('ida y vuelta conserva todos los filtros', () => {
    const filtros: Filtros = {
      provincias: ['ORELLANA', 'SANTO DOMINGO DE LOS TSÁCHILAS'],
      codigoVia: 'E45A',
      zona: '3',
      obra: 'puente Pelileo',
      texto: 'puente & río',
      longitudMin: 5,
      longitudMax: 20.5,
      obras: 'con',
      codigoContrato: 'sin',
      enlace: 'con',
      anio: 2018,
      tipo: 'PUENTE',
      mostrarTodos: true,
    };
    expect(leerFiltrosDeUrl(`?${filtrosAQueryString(filtros)}`)).toEqual(filtros);
  });

  it('ignora valores no válidos', () => {
    const filtros = leerFiltrosDeUrl('?kmMin=abc&obras=talvez&tipo=TUNEL&anio=20.5&zona=12');
    expect(filtros).toEqual(FILTROS_INICIALES);
  });
});
