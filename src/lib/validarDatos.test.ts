import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validarDatos } from './validarDatos';

const ejemplo: unknown = JSON.parse(readFileSync('src/test/rutas-ejemplo.json', 'utf8'));

function rutaCruda(cambios: Record<string, unknown> = {}) {
  return {
    id: 'r1',
    provincia: 'A',
    nombre: 'X - Y',
    codigo_via: null,
    longitud_km: 5,
    origen: { nombre: 'X', lat: -1, lng: -78 },
    destino: { nombre: 'Y', lat: -1.1, lng: -78.1 },
    obras: [],
    ...cambios,
  };
}

function errores(crudo: unknown): string[] {
  const resultado = validarDatos(crudo);
  return resultado.ok ? [] : resultado.errores;
}

describe('validarDatos', () => {
  it('acepta un rutas.json de ejemplo y normaliza los campos opcionales', () => {
    const resultado = validarDatos(ejemplo);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.datos.rutas).toHaveLength(3);
    const tercera = resultado.datos.rutas[2];
    expect(tercera.codigo_via).toBeNull();
    expect(tercera.puntos_intermedios).toEqual([]);
  });

  it('informa una latitud fuera de rango con la ruta y el campo', () => {
    const lista = errores({ rutas: [rutaCruda({ origen: { nombre: 'X', lat: 95, lng: -78 } })] });
    expect(lista).toHaveLength(1);
    expect(lista[0]).toBe('Ruta 1 (id "r1") / origen / lat: la latitud debe estar entre -90 y 90');
  });

  it('informa una longitud geográfica fuera de rango en un punto intermedio', () => {
    const lista = errores({ rutas: [rutaCruda({ puntos_intermedios: [{ lat: 0, lng: 200 }] })] });
    expect(lista[0]).toContain('punto intermedio 1 / lng');
  });

  it('detecta ids duplicados', () => {
    const lista = errores({ rutas: [rutaCruda(), rutaCruda()] });
    expect(lista).toEqual(['Ruta 2: el id "r1" ya se usa en la ruta 1']);
  });

  it('rechaza longitud negativa, año no numérico, monto no numérico y tipo no permitido', () => {
    const lista = errores({
      rutas: [
        rutaCruda({
          longitud_km: -3,
          obras: [{ anio: '2018', monto_contrato: 'mil', tipo: 'TUNEL' }],
        }),
      ],
    });
    expect(lista).toHaveLength(4);
    expect(lista.join('\n')).toContain('longitud_km: la longitud no puede ser negativa');
    expect(lista.join('\n')).toContain(
      'obra 1 / anio: se esperaba un número y se recibió un texto',
    );
    expect(lista.join('\n')).toContain('obra 1 / monto_contrato: se esperaba un número');
    expect(lista.join('\n')).toContain('valor "TUNEL" no permitido');
  });

  it('exige lat y lng juntas', () => {
    const lista = errores({ rutas: [rutaCruda({ destino: { nombre: 'Y', lat: -1 } })] });
    expect(lista[0]).toContain('lat y lng deben venir juntas');
  });

  it('informa cuando el archivo no tiene la lista de rutas', () => {
    expect(errores({})).toEqual(['rutas: falta este campo obligatorio']);
    expect(errores([])[0]).toBe('Archivo: se esperaba un objeto y se recibió una lista');
  });

  it('acepta rutas sin origen ni destino (sin ubicación)', () => {
    const resultado = validarDatos({ rutas: [rutaCruda({ origen: undefined, destino: null })] });
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.datos.rutas[0].origen).toBeNull();
  });
});
