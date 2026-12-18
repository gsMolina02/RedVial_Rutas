import type { Filtros } from '../types/filtros';
import type { Ruta } from '../types/rutas';
import { aplicarFiltros } from './aplicarFiltros';
import { describirFiltrosActivos, type FiltroActivo } from './filtrosActivos';

export interface SugerenciaFiltro {
  filtro: FiltroActivo;
  /** Cuántas rutas se verían al quitar solo este filtro. */
  resultados: number;
}

/**
 * Cuando ninguna ruta coincide, indica qué filtros conviene quitar: para cada filtro activo,
 * cuántas rutas aparecerían sin él. Solo devuelve los que mostrarían al menos una ruta.
 */
export function sugerirFiltrosAQuitar(rutas: Ruta[], filtros: Filtros): SugerenciaFiltro[] {
  return describirFiltrosActivos(filtros)
    .map((filtro) => ({ filtro, resultados: aplicarFiltros(rutas, filtro.quitar(filtros)).length }))
    .filter((sugerencia) => sugerencia.resultados > 0)
    .sort((a, b) => b.resultados - a.resultados);
}
