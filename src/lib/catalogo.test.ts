import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { integrarCatalogo, leerCatalogo, normalizarCodigoVia } from './catalogo';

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
      codigo_via: 'E30',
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

  it('rechaza códigos de obra repetidos y avisa de zonas que no corresponden a la provincia', () => {
    const lectura = leerCatalogo([
      ENCABEZADOS,
      ['OB-1', 'Obra 1', null, 'E35', null, 'AZUAY', 'Zona 6'],
      ['OB-1', 'Obra 2', null, 'E35', null, 'AZUAY'],
      ['OB-2', 'Obra 3', null, 'E35', null, 'AZUAY', 'Zona 1'],
    ]);
    expect(lectura.obras).toHaveLength(2);
    expect(lectura.errores[0]).toContain('ya se usa en la fila 2');
    expect(lectura.avisos[0]).toContain('no pertenece a la Zona 1');
  });

  it('informa si faltan columnas obligatorias', () => {
    const lectura = leerCatalogo([
      ['Nombre de obra', 'Tramo'],
      ['Obra', 'Tramo A'],
    ]);
    expect(lectura.obras).toEqual([]);
    expect(lectura.errores[0]).toContain('"Código de vía"');
    expect(lectura.errores[0]).toContain('"Provincia"');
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
