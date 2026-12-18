import { describe, expect, it } from 'vitest';
import { formatearFecha, formatearKm, formatearMonto, formatearNumero } from './formato';

describe('formato ecuatoriano', () => {
  it('usa punto para miles y coma para decimales', () => {
    expect(formatearNumero(1234567.891, 2)).toBe('1.234.567,89');
    expect(formatearNumero(999)).toBe('999');
    expect(formatearNumero(-1500.5, 1)).toBe('-1.500,5');
    expect(formatearNumero(-0.001, 2)).toBe('0,00');
  });

  it('formatea km y montos en USD, o "Sin información" si faltan', () => {
    expect(formatearKm(20)).toBe('20,00 km');
    expect(formatearMonto(1250000)).toBe('USD 1.250.000,00');
    expect(formatearMonto(null)).toBe('Sin información');
  });

  it('muestra la fecha como DD/MM/AAAA', () => {
    expect(formatearFecha('2026-12-17')).toBe('17/12/2026');
    expect(formatearFecha(null)).toBe('Sin información');
  });
});
