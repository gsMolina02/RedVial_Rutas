import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFiltrosStore } from '../store/filtrosStore';
import { useVistaStore } from '../store/vistaStore';
import { FILTROS_INICIALES } from '../types/filtros';
import { crearObra, crearRuta } from '../test/fabricas';
import { TablaRutas } from './TablaRutas';

const rutas = [
  crearRuta({ id: 'b', nombre: 'BETA - GAMMA', longitud_km: 30 }),
  crearRuta({ id: 'a', nombre: 'ALFA - BETA', longitud_km: 12.5, obras: [crearObra()] }),
  crearRuta({ id: 'c', nombre: 'SIN COORDENADAS', origen: null, destino: null }),
];

describe('TablaRutas', () => {
  beforeEach(() => {
    useVistaStore.setState({ seleccion: null });
  });

  it('muestra el contador y la etiqueta "Sin ubicación"', () => {
    render(<TablaRutas rutas={rutas} todasLasRutas={rutas} totalRutas={10} trazados={{}} />);
    expect(screen.getByRole('status')).toHaveTextContent('3 de 10 rutas');
    const fila = screen.getByRole('button', { name: 'SIN COORDENADAS' }).closest('tr');
    expect(fila).not.toBeNull();
    expect(within(fila as HTMLElement).getByText('Sin ubicación')).toBeInTheDocument();
    expect(screen.getAllByText('Sin ubicación')).toHaveLength(1);
  });

  it('marca "Revisar trazado" según el trazado de OSRM', () => {
    render(
      <TablaRutas
        rutas={rutas}
        todasLasRutas={rutas}
        totalRutas={3}
        trazados={{ b: { fuente: 'osrm', lineas: [], distanciaOsrmKm: 60, revisar: true } }}
      />,
    );
    const fila = screen.getByRole('button', { name: 'BETA - GAMMA' }).closest('tr');
    expect(within(fila as HTMLElement).getByText('Revisar trazado')).toBeInTheDocument();
  });

  it('ordena por columna y lo anuncia con aria-sort', async () => {
    const usuario = userEvent.setup();
    render(<TablaRutas rutas={rutas} todasLasRutas={rutas} totalRutas={3} trazados={{}} />);
    await usuario.click(screen.getByRole('button', { name: /Tramo/ }));
    const nombres = screen.getAllByRole('button').filter((b) => b.hasAttribute('data-fila'));
    expect(nombres.map((b) => b.textContent)).toEqual([
      'ALFA - BETA',
      'BETA - GAMMA',
      'SIN COORDENADAS',
    ]);
    expect(screen.getByRole('columnheader', { name: /Tramo/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  it('selecciona una ruta al hacer clic y permite moverse con las flechas', async () => {
    const usuario = userEvent.setup();
    render(<TablaRutas rutas={rutas} todasLasRutas={rutas} totalRutas={3} trazados={{}} />);
    const primera = screen.getByRole('button', { name: 'BETA - GAMMA' });
    await usuario.click(primera);
    expect(useVistaStore.getState().seleccion).toEqual({ id: 'b', enfocarMapa: true });
    await usuario.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'ALFA - BETA' })).toHaveFocus();
  });

  it('muestra el estado vacío', () => {
    render(<TablaRutas rutas={[]} todasLasRutas={rutas} totalRutas={3} trazados={{}} />);
    expect(screen.getByText('Ninguna ruta coincide con los filtros.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpiar todos los filtros' })).toBeInTheDocument();
  });

  it('sin filtros invita a elegir uno y permite ver todos los tramos', async () => {
    const usuario = userEvent.setup();
    useFiltrosStore.setState({ filtros: FILTROS_INICIALES });
    render(<TablaRutas rutas={[]} todasLasRutas={rutas} totalRutas={3} sinFiltros trazados={{}} />);
    expect(screen.getByText('Elija un filtro para ver los tramos.')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Ver todos los tramos' }));
    expect(useFiltrosStore.getState().filtros.mostrarTodos).toBe(true);
  });
});
