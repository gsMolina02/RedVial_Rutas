import { describe, expect, it } from 'vitest';
import { crearObra, crearRuta } from '../test/fabricas';
import { crearFichaRuta } from './fichaRuta';

describe('crearFichaRuta', () => {
  it('inserta los textos como texto, nunca como HTML', () => {
    const ruta = crearRuta({ nombre: '<img src=x onerror="alert(1)">' });
    const ficha = crearFichaRuta(ruta, null);
    expect(ficha.querySelector('img')).toBeNull();
    expect(ficha.textContent).toContain('<img src=x onerror="alert(1)">');
  });

  it('solo enlaza https, en pestaña nueva y con rel seguro', () => {
    const ruta = crearRuta({
      obras: [
        crearObra({ link: 'https://example.com/a' }),
        crearObra({ link: 'javascript:alert(1)' }),
      ],
    });
    const enlaces = crearFichaRuta(ruta, null).querySelectorAll('a');
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0].getAttribute('href')).toBe('https://example.com/a');
    expect(enlaces[0].target).toBe('_blank');
    expect(enlaces[0].rel).toBe('noopener noreferrer');
  });

  it('muestra "Sin información", "Sin ubicación" y el aviso de revisión', () => {
    const ruta = crearRuta({ provincia: null, longitud_km: 20 });
    expect(crearFichaRuta(ruta, null).textContent).toContain('Sin información');
    expect(crearFichaRuta(ruta, null).textContent).toContain('Sin ubicación');

    const conRevision = crearFichaRuta(ruta, {
      fuente: 'osrm',
      lineas: [],
      distanciaOsrmKm: 41,
      revisar: true,
    });
    expect(conRevision.textContent).toContain('Revisar trazado');
    expect(conRevision.textContent).toContain('41,00 km');
    expect(conRevision.textContent).toContain('20,00 km');
  });
});
