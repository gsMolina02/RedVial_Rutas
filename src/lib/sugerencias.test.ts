import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { FILTROS_INICIALES } from '../types/filtros';
import { sugerirFiltrosAQuitar } from './sugerencias';

describe('sugerirFiltrosAQuitar', () => {
  it('indica qué filtro deja la lista vacía y cuántas rutas mostraría sin él', () => {
    const rutas = [
      crearRuta({ id: 'a', codigo_via: 'EJ01', longitud_km: 24, obras: [crearObra()] }),
      crearRuta({ id: 'b', codigo_via: 'EJ02', longitud_km: 20, obras: [] }),
    ];
    const filtros = { ...FILTROS_INICIALES, codigoVia: 'E28B', obras: 'con' as const };
    const sugerencias = sugerirFiltrosAQuitar(rutas, filtros);
    expect(sugerencias.map((s) => [s.filtro.texto, s.resultados])).toEqual([['Vía E28B', 1]]);
  });
});
