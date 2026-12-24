import { CODIGO_VIA_AUSENTE, type Filtros } from '../types/filtros';
import type { Ruta, TipoObra } from '../types/rutas';
import { aplicarFiltros, normalizarTexto } from './aplicarFiltros';
import { hayFiltrosActivos } from './filtrosActivos';
import { PROVINCIAS_ECUADOR } from './provincias';
import { ZONAS, provinciaEnZona } from './zonas';
import { TIPOS_OBRA } from '../types/rutas';

/** Valores disponibles en los controles de filtro, generados a partir de los datos. */
export interface OpcionesFiltro {
  provincias: Array<{ nombre: string; cantidad: number }>;
  codigosVia: string[];
  hayTramosSinCodigoVia: boolean;
  anios: number[];
  tipos: TipoObra[];
  longitudMaximaKm: number;
}

const compararEs = (a: string, b: string): number =>
  a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });

/**
 * codigosAdicionales: códigos de la red de referencia, para poder resaltar en el mapa
 * una vía completa aunque no tenga tramos con obras cargados.
 */
export function opcionesDeFiltro(rutas: Ruta[], codigosAdicionales: string[] = []): OpcionesFiltro {
  // Clave normalizada -> nombre mostrado y cantidad. Empieza con las 24 provincias en 0.
  const provincias = new Map<string, { nombre: string; cantidad: number }>(
    PROVINCIAS_ECUADOR.map((nombre) => [normalizarTexto(nombre), { nombre, cantidad: 0 }]),
  );
  const codigos = new Set<string>(codigosAdicionales);
  const anios = new Set<number>();
  const tipos = new Set<TipoObra>();
  let hayTramosSinCodigoVia = false;
  let longitudMaximaKm = 0;

  for (const ruta of rutas) {
    if (ruta.provincia) {
      const clave = normalizarTexto(ruta.provincia);
      const actual = provincias.get(clave) ?? { nombre: ruta.provincia, cantidad: 0 };
      provincias.set(clave, { ...actual, cantidad: actual.cantidad + 1 });
    }
    if (ruta.codigo_via) codigos.add(ruta.codigo_via);
    else hayTramosSinCodigoVia = true;
    if (ruta.longitud_km !== null) longitudMaximaKm = Math.max(longitudMaximaKm, ruta.longitud_km);
    for (const obra of ruta.obras) {
      if (obra.anio !== null) anios.add(obra.anio);
      if (obra.tipo !== null) tipos.add(obra.tipo);
    }
  }

  return {
    provincias: [...provincias.values()].sort((a, b) => compararEs(a.nombre, b.nombre)),
    codigosVia: [...codigos].sort(compararEs),
    hayTramosSinCodigoVia,
    anios: [...anios].sort((a, b) => b - a),
    tipos: TIPOS_OBRA.filter((tipo) => tipos.has(tipo)),
    longitudMaximaKm,
  };
}

/**
 * Años y tipos de obra disponibles con los demás filtros aplicados (por ejemplo, solo los
 * de la vía elegida). Así las listas ofrecen únicamente valores que producen resultados.
 * El valor ya elegido se conserva aunque no tenga resultados, para que se pueda ver y quitar.
 */
export function opcionesDeObra(
  rutas: Ruta[],
  filtros: Filtros,
): { anios: number[]; tipos: TipoObra[] } {
  const candidatas = aplicarFiltros(rutas, { ...filtros, anio: null, tipo: null });
  const anios = new Set<number>();
  const tipos = new Set<TipoObra>();
  for (const obra of candidatas.flatMap((ruta) => ruta.obras)) {
    if (obra.anio !== null) anios.add(obra.anio);
    if (obra.tipo !== null) tipos.add(obra.tipo);
  }
  if (filtros.anio !== null) anios.add(filtros.anio);
  if (filtros.tipo !== null) tipos.add(filtros.tipo);
  return {
    anios: [...anios].sort((a, b) => b - a),
    tipos: TIPOS_OBRA.filter((tipo) => tipos.has(tipo)),
  };
}

export interface OpcionesSincronizadas {
  /** Las 24 provincias con los tramos que quedarían al elegir cada una. */
  provincias: Array<{ nombre: string; cantidad: number }>;
  zonas: Array<{ id: string; nombre: string; nota: string | null; cantidad: number }>;
  codigosVia: Array<{ codigo: string; cantidad: number }>;
}

/**
 * Filtros sincronizados: cada lista muestra cuántos tramos quedarían con esa opción y con
 * todos los demás filtros aplicados. Así, al elegir una provincia o una zona, la lista de vías
 * muestra solo las vías que pasan por ahí, y al elegir una vía, las provincias por las que pasa.
 *
 * codigosRed: códigos de la red de referencia. Sin otros filtros se listan todos, para poder
 * resaltar en el mapa una vía completa aunque no tenga tramos cargados.
 */
export function opcionesSincronizadas(
  rutas: Ruta[],
  filtros: Filtros,
  codigosRed: string[] = [],
): OpcionesSincronizadas {
  const porProvincia = new Map<string, number>(
    PROVINCIAS_ECUADOR.map((nombre) => [normalizarTexto(nombre), 0]),
  );
  for (const ruta of aplicarFiltros(rutas, { ...filtros, provincias: [] })) {
    if (!ruta.provincia) continue;
    const clave = normalizarTexto(ruta.provincia);
    porProvincia.set(clave, (porProvincia.get(clave) ?? 0) + 1);
  }

  const sinZona = aplicarFiltros(rutas, { ...filtros, zona: null });
  const zonas = ZONAS.map((zona) => ({
    id: zona.id,
    nombre: zona.nombre,
    nota: zona.nota ?? null,
    cantidad: sinZona.filter((ruta) => provinciaEnZona(ruta.provincia, zona.id)).length,
  }));

  const sinVia = { ...filtros, codigoVia: '' };
  const porCodigo = new Map<string, number>();
  for (const ruta of aplicarFiltros(rutas, sinVia)) {
    if (ruta.codigo_via) porCodigo.set(ruta.codigo_via, (porCodigo.get(ruta.codigo_via) ?? 0) + 1);
  }
  const sinOtrosFiltros = !hayFiltrosActivos({ ...sinVia, mostrarTodos: false });
  if (sinOtrosFiltros) {
    for (const codigo of codigosRed) if (!porCodigo.has(codigo)) porCodigo.set(codigo, 0);
  }
  if (filtros.codigoVia !== '' && filtros.codigoVia !== CODIGO_VIA_AUSENTE) {
    if (!porCodigo.has(filtros.codigoVia)) porCodigo.set(filtros.codigoVia, 0);
  }

  return {
    provincias: PROVINCIAS_ECUADOR.map((nombre) => ({
      nombre,
      cantidad: porProvincia.get(normalizarTexto(nombre)) ?? 0,
    })).sort((a, b) => compararEs(a.nombre, b.nombre)),
    zonas,
    codigosVia: [...porCodigo]
      .map(([codigo, cantidad]) => ({ codigo, cantidad }))
      .sort((a, b) => compararEs(a.codigo, b.codigo)),
  };
}
