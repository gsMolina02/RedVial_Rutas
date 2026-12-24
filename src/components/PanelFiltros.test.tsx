import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { opcionesDeFiltro } from '../lib/opcionesFiltro';
import { useFiltrosStore } from '../store/filtrosStore';
import { crearObra, crearRuta } from '../test/fabricas';
import { FILTROS_INICIALES } from '../types/filtros';
import { PanelFiltros } from './PanelFiltros';

const rutas = [
  crearRuta({ id: '1', provincia: 'NAPO', codigo_via: 'E20', obras: [crearObra({ anio: 2019 })] }),
  crearRuta({ id: '2', provincia: 'ORELLANA', codigo_via: null }),
];
const opciones = opcionesDeFiltro(rutas);

describe('PanelFiltros', () => {
  beforeEach(() => {
    useFiltrosStore.setState({ filtros: FILTROS_INICIALES });
  });

  it('genera las provincias desde los datos y permite seleccionar varias', async () => {
    const usuario = userEvent.setup();
    render(<PanelFiltros opciones={opciones} rutas={rutas} red={null} />);
    await usuario.click(screen.getByRole('checkbox', { name: /NAPO/ }));
    await usuario.click(screen.getByRole('checkbox', { name: /ORELLANA/ }));
    expect(useFiltrosStore.getState().filtros.provincias).toEqual(['NAPO', 'ORELLANA']);
  });

  it('ofrece "Sin código de vía" cuando hay tramos sin código', () => {
    render(<PanelFiltros opciones={opciones} rutas={rutas} red={null} />);
    const selector = screen.getByLabelText('Código de vía');
    expect(selector).toHaveDisplayValue('Todas las vías');
    expect(screen.getByRole('option', { name: 'Sin código de vía' })).toBeInTheDocument();
  });

  it('elige SIN_CODIGO y lo limpia con "Limpiar filtros"', async () => {
    const usuario = userEvent.setup();
    render(<PanelFiltros opciones={opciones} rutas={rutas} red={null} />);
    await usuario.click(screen.getByRole('radio', { name: 'Sin código' }));
    expect(useFiltrosStore.getState().filtros.codigoContrato).toBe('sin');
    await usuario.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(useFiltrosStore.getState().filtros).toEqual(FILTROS_INICIALES);
  });

  it('al elegir un código de vía muestra su ficha y limita los años disponibles', async () => {
    const usuario = userEvent.setup();
    render(<PanelFiltros opciones={opciones} rutas={rutas} red={null} />);
    await usuario.selectOptions(screen.getByLabelText('Código de vía'), 'E20');
    expect(screen.getByLabelText('Datos de la vía E20')).toHaveTextContent('Años de las obras2019');
    const anios = screen.getByLabelText('Año de la obra');
    expect(Array.from((anios as HTMLSelectElement).options).map((o) => o.text)).toEqual([
      'Todos',
      '2019',
    ]);
  });
});
