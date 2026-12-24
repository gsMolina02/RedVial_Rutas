import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { estadoRuta } from './ruta';
import {
  integrarCatalogo,
  leerCatalogo,
  leerEstadoVial,
  leerVias,
  normalizarCodigoVia,
} from './catalogo';

/* Datos ficticios de prueba: no corresponden a obras reales. */
const ENCABEZADOS = [
  'Código de obra',
  'Nombre de obra',
  'Tramo',
  'Código de vía',
  'Longitud (km)',
  'Provincia',
  'Zona',
  'Tipo de obra',
  'Año',
  'Latitud',
  'Longitud geográfica',
  'Código de contrato',
  'Enlace',
];

describe('normalizarCodigoVia', () => {
  it('acepta variantes de escritura y rechaza textos que no son códigos', () => {
    expect(normalizarCodigoVia('e-30')).toBe('E30');
    expect(normalizarCodigoVia('E 45A')).toBe('E45A');
    expect(normalizarCodigoVia('Vía 30')).toBeNull();
  });
});

describe('leerCatalogo', () => {
  it('convierte filas válidas y normaliza provincia, zona, tipo y números', () => {
    const lectura = leerCatalogo([
      ENCABEZADOS,
      [
        'OB-1',
        'Puente de prueba',
        'Tramo A',
        'e-30',
        '1,5',
        'tungurahua',
        '3',
        'Puente',
        2024,
        -1.4,
        -78.4,
        null,
        'https://example.com/obra',
      ],
    ]);
    expect(lectura.errores).toEqual([]);
    expect(lectura.obras[0]).toMatchObject({
      fila: 2,
      codigo_obra: 'OB-1',
      vias: ['E30'],
      provincia: 'TUNGURAHUA',
      zona: 'Zona 3',
      tipo: 'PUENTE',
      longitud_km: 1.5,
      anio: 2024,
      coordenada: { lat: -1.4, lng: -78.4 },
      link: 'https://example.com/obra',
    });
  });

  it('omite las filas con errores, explica el motivo y conserva las válidas', () => {
    const lectura = leerCatalogo([
      ENCABEZADOS,
      [null, 'Obra válida', null, 'E35', null, 'AZUAY'],
      [null, null, null, 'X1', null, 'NARNIA'],
      [null, 'Ubicación incompleta', null, 'E35', null, 'AZUAY', null, null, null, -2.9, null],
    ]);
    expect(lectura.obras.map((o) => o.nombre)).toEqual(['Obra válida']);
    expect(lectura.errores[0]).toContain('Fila 3');
    expect(lectura.errores[0]).toContain('falta el nombre de obra');
    expect(lectura.errores[0]).toContain('"X1" no es válido');
    expect(lectura.errores[0]).toContain('"NARNIA" no existe');
    expect(lectura.errores[1]).toContain('deben venir juntas');
  });

  it('acepta un código de obra repetido como tramos de la misma obra y avisa si cambia el nombre', () => {
    const lectura = leerCatalogo([
      ENCABEZADOS,
      ['OB-1', 'Obra 1', 'Tramo A', 'E35', null, 'AZUAY', 'Zona 6'],
      ['OB-1', 'Obra 1', 'Tramo B', 'E35', null, 'AZUAY'],
      ['OB-1', 'Otra obra', null, 'E35', null, 'AZUAY'],
      ['OB-2', 'Obra 3', null, 'E35', null, 'AZUAY', 'Zona 1'],
    ]);
    expect(lectura.obras).toHaveLength(4);
    expect(lectura.obrasDistintas).toBe(2);
    expect(lectura.errores).toEqual([]);
    expect(lectura.avisos[0]).toContain('ya se usa en la fila 2 con otro nombre');
    expect(lectura.avisos[1]).toContain('no pertenece a la Zona 1');
  });

  it('informa si faltan columnas obligatorias', () => {
    const lectura = leerCatalogo([
      ['Nombre de obra', 'Tramo'],
      ['Obra', 'Tramo A'],
    ]);
    expect(lectura.obras).toEqual([]);
    expect(lectura.errores[0]).toContain('"Código de vía"');
  });

  it('ignora la fila de ayuda de la plantilla', () => {
    const lectura = leerCatalogo([
      ENCABEZADOS,
      ENCABEZADOS.map((t) => `Ayuda de ${t} (Borre esta fila.)`),
      [null, 'Obra', null, 'E35', null, 'AZUAY'],
    ]);
    expect(lectura.errores).toEqual([]);
    expect(lectura.obras).toHaveLength(1);
  });
});

describe('integrarCatalogo', () => {
  const ruta = crearRuta({
    id: 'e35-azuay',
    codigo_via: 'E35',
    provincia: 'AZUAY',
    obras: [crearObra({ codigo_contrato: 'CONT-1', monto_contrato: 500 })],
  });

  it('une las obras a su tramo y evita duplicar las que tienen el mismo contrato', () => {
    const { obras } = leerCatalogo([
      ENCABEZADOS,
      [
        'OB-1',
        'Obra con contrato',
        null,
        'E35',
        null,
        'Azuay',
        null,
        null,
        null,
        null,
        null,
        'CONT-1',
      ],
      ['OB-2', 'Obra sin contrato', null, 'E35', null, 'Azuay'],
      ['OB-3', 'Obra sin tramo', null, 'E99', null, 'Azuay'],
    ]);
    const resultado = integrarCatalogo([ruta], obras);
    const integrada = resultado.rutas[0]!;
    expect(resultado.integradas).toBe(2);
    expect(resultado.fusionadas).toBe(1);
    expect(resultado.sinTramo[0]).toContain('vía E99');
    expect(integrada.obras).toHaveLength(2);
    const fusionada = integrada.obras.find((o) => o.codigo_obra === 'OB-1');
    expect(fusionada).toMatchObject({
      nombre: 'Obra con contrato',
      monto_contrato: 500,
      fuente: 'CATALOGO',
    });
    const nueva = integrada.obras.find((o) => o.codigo_obra === 'OB-2');
    expect(nueva).toMatchObject({ fuente: 'CATALOGO', codigo_contrato: null });
  });
});

describe('formato del catálogo del MTOP/MIT', () => {
  /* Datos ficticios con los encabezados y valores que usa el catálogo del ministerio. */
  const CABECERA = [
    'CODIGO_OBRA',
    'NOMBRE_OBRA',
    'NOMBRE_TRAMO',
    'RED VIAL_ubicación',
    'Longitud',
    'ESTADO_VIAL',
    'AÑO_CONTRATO_HISTORICO',
    'TRAMO_OFICIAL_MIT',
    'RVE_MIT',
    'LONGITUD_MIT_KM',
    'PROVINCIA_MIT',
    'ZONA_MIT',
    'CLASIFICACION_VIAL',
    'TIPO_CALZADA',
    'NUMERO_CARRILES',
    'ANCHO_CALZADA',
  ];

  it('lee vías, estados y valores sin dato', () => {
    expect(leerVias('E35 / E50')).toEqual({ tipo: 'vias', vias: ['E35', 'E50'] });
    expect(leerVias('E582 / RED VIAL URBANA')).toEqual({ tipo: 'vias', vias: ['E582'] });
    expect(leerVias('SIN_DATO').tipo).toBe('sin-dato');
    expect(leerVias('NO_APLICA').tipo).toBe('no-aplica');
    expect(leerVias('RED VIAL LOCAL').tipo).toBe('otra-red');
    expect(leerEstadoVial('BUENO')).toBe('bueno');
    expect(leerEstadoVial('REGULAR')).toBe('deteriorada');
    expect(leerEstadoVial('CIRCULE CON PRECAUCIÓN')).toBe('precaucion');
    expect(leerEstadoVial('SIN_VERIFICAR')).toBeNull();
    expect(leerEstadoVial('EXCELENTE')).toBeUndefined();
  });

  it('usa la vía y la provincia del MIT, deja fuera lo que no es de la red estatal', () => {
    const lectura = leerCatalogo([
      CABECERA,
      [
        'OB-1',
        'VIA_PRUEBA_UNO',
        'A_B',
        'SIN_DATO',
        'SIN_DATO',
        'REGULAR',
        2020,
        'A - B',
        'E35',
        20.5,
        'ZAMORA',
        7,
        'ARTERIAL',
        'LASTRE',
        2,
        9,
      ],
      ['OB-2', 'AEROPUERTO_PRUEBA', 'AEROPUERTO_PRUEBA', 'NO_APLICA', 'NO_APLICA', 'NO_APLICA'],
      ['OB-3', 'CALLE_PRUEBA', 'CALLE', 'RED VIAL LOCAL', 3, 'SIN_VERIFICAR'],
    ]);
    expect(lectura.errores).toEqual([]);
    expect(lectura.excluidas).toEqual({ noAplica: 1, otraRed: 1 });
    expect(lectura.obras).toHaveLength(1);
    expect(lectura.obras[0]).toMatchObject({
      nombre: 'VIA PRUEBA UNO',
      vias: ['E35'],
      provincia: 'ZAMORA CHINCHIPE',
      zona: 'Zona 7',
      estado_vial: 'deteriorada',
      longitud_km: null,
      longitud_oficial_km: 20.5,
      tipo: 'VIA',
      carriles: 2,
      ancho_m: 9,
    });
  });

  it('da al tramo el estado más desfavorable y ubica las obras sin provincia', () => {
    const rutas = [
      crearRuta({ id: 'e35-loja', codigo_via: 'E35', provincia: 'LOJA' }),
      crearRuta({ id: 'e35-azuay', codigo_via: 'E35', provincia: 'AZUAY' }),
      crearRuta({ id: 'e69-loja', codigo_via: 'E69', provincia: 'LOJA' }),
    ];
    const { obras } = leerCatalogo([
      CABECERA,
      ['OB-1', 'OBRA_UNO', 'S1', 'E35', 10, 'BUENO', null, 'SEGMENTO 1', 'E35', 10, 'LOJA'],
      ['OB-1', 'OBRA_UNO', 'S2', 'E35', 5, 'REGULAR', null, 'SEGMENTO 2', 'E35', 5, 'LOJA'],
      ['OB-2', 'OBRA_DOS', 'S3', 'E69', 4, 'SIN_VERIFICAR'],
      ['OB-3', 'OBRA_TRES', 'S4', 'E35', 2, 'SIN_VERIFICAR'],
      ['OB-4', 'PUENTE_CUATRO', 'P', 'SIN_DATO', 'SIN_DATO', 'SIN_VERIFICAR'],
    ]);
    const resultado = integrarCatalogo(rutas, obras);
    const [loja, azuay, e69] = resultado.rutas;

    expect(loja!.evaluaciones.map((e) => [e.segmento, e.estado])).toEqual([
      ['SEGMENTO 1', 'bueno'],
      ['SEGMENTO 2', 'deteriorada'],
    ]);
    expect(estadoRuta(loja!)).toBe('deteriorada');
    expect(estadoRuta(azuay!)).toBe('sin-verificar');
    // Las dos filas de OB-1 son una sola obra con sus dos tramos.
    expect(loja!.obras).toHaveLength(1);
    expect(loja!.obras[0]).toMatchObject({ longitud_km: 15, estado_vial: 'deteriorada' });
    // E69 solo está en Loja: la provincia se deduce.
    expect(e69!.obras[0]?.descripcion).toContain('Provincia deducida');
    // E35 cruza Loja y Azuay: la obra sin provincia se muestra aparte en los dos tramos.
    expect(loja!.obras_via.map((o) => o.codigo_obra)).toEqual(['OB-3']);
    expect(azuay!.obras_via.map((o) => o.codigo_obra)).toEqual(['OB-3']);
    expect(resultado).toMatchObject({ integradas: 2, deducidas: 1, enVia: 1, tramosEvaluados: 1 });
    expect(resultado.sinTramo[0]).toContain('OB-4');
  });
});
