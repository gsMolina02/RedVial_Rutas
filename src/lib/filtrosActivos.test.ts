import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '../types/filtros';
import { describirFiltrosActivos } from './filtrosActivos';

describe('describirFiltrosActivos', () => {
  it('no hay etiquetas sin filtros', () => {
    expect(describirFiltrosActivos(FILTROS_INICIALES)).toEqual([]);
  });

  it('describe cada filtro en lenguaje sencillo y permite quitarlo por separado', () => {
    const filtros = {
      ...FILTROS_INICIALES,
      provincias: ['NAPO', 'ORELLANA'],
      codigoContrato: 'sin' as const,
      longitudMin: 5,
    };
    const activos = describirFiltrosActivos(filtros);
    expect(activos.map((a) => a.texto)).toEqual([
      'NAPO',
      'ORELLANA',
      'Desde 5,0 km',
      'Sin código (SIN_CODIGO)',
    ]);
    expect(activos[0].quitar(filtros).provincias).toEqual(['ORELLANA']);
    expect(activos[3].quitar(filtros).codigoContrato).toBe('todos');
  });
});
