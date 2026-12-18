import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('muestra en pantalla los errores de un rutas.json con latitud inválida', async () => {
    const datos = {
      rutas: [
        {
          id: 'r1',
          nombre: 'A - B',
          longitud_km: 10,
          origen: { nombre: 'A', lat: -123, lng: -78 },
          destino: { nombre: 'B', lat: -1, lng: -78 },
          obras: [],
        },
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(datos), { status: 200 }))),
    );
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(
      screen.getByText('Ruta 1 (id "r1") / origen / lat: la latitud debe estar entre -90 y 90'),
    ).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('muestra un error claro si rutas.json no es JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{', { status: 200 }))),
    );
    render(<App />);
    expect(await screen.findByText(/no contiene JSON válido/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
