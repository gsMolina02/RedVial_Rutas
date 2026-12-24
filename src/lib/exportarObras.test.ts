import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { FILTROS_INICIALES } from '../types/filtros';
import { generarCsv, obrasParaExportar } from './exportarObras';

describe('obrasParaExportar', () => {
  const ruta = crearRuta({ obras: [crearObra({ anio: 2020 }), crearObra({ anio: 2024 })] });

  it('incluye todas las obras de los tramos sin filtros de obra', () => {
    expect(obrasParaExportar([ruta], FILTROS_INICIALES)).toHaveLength(2);
  });

  it('incluye solo las obras que cumplen los filtros de obra', () => {
    const filas = obrasParaExportar([ruta], { ...FILTROS_INICIALES, anio: 2024 });
    expect(filas.map(({ obra }) => obra.anio)).toEqual([2024]);
  });
});

describe('generarCsv', () => {
  it('usa punto y coma, coma decimal, BOM y escapa comillas y fórmulas', () => {
    const ruta = crearRuta();
    const obra = crearObra({ nombre: '=SUMA(1) "puente"', monto_contrato: 1234.5 });
    const csv = generarCsv([{ ruta, obra }]);
    expect(csv.startsWith('\uFEFF"Código de vía";')).toBe(true);
    expect(csv).toContain('"\'=SUMA(1) ""puente"""');
    expect(csv).toContain('"1234,50"');
  });
});
