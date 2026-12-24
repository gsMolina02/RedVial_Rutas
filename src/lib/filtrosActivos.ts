import { CODIGO_VIA_AUSENTE, FILTROS_INICIALES, type Filtros } from '../types/filtros';
import { formatearNumero } from './formato';
import { zonaPorId } from './zonas';

/** Un filtro aplicado, con su texto legible y el cambio que lo quita. */
export interface FiltroActivo {
  clave: string;
  texto: string;
  quitar: (filtros: Filtros) => Filtros;
}

const TEXTO_TRIPLE = {
  obras: { con: 'Con obras registradas', sin: 'Sin obras registradas' },
  codigoContrato: { con: 'Con código de contrato', sin: 'Sin código (SIN_CODIGO)' },
  enlace: { con: 'Con enlace de respaldo', sin: 'Sin enlace de respaldo' },
} as const;

function textoLongitud(minimo: number | null, maximo: number | null): string {
  if (minimo !== null && maximo !== null) {
    return `De ${formatearNumero(minimo, 1)} a ${formatearNumero(maximo, 1)} km`;
  }
  if (minimo !== null) return `Desde ${formatearNumero(minimo, 1)} km`;
  return `Hasta ${formatearNumero(maximo ?? 0, 1)} km`;
}

/** Lista de filtros aplicados en lenguaje sencillo, para mostrarlos como etiquetas que se pueden quitar. */
export function describirFiltrosActivos(f: Filtros): FiltroActivo[] {
  const activos: FiltroActivo[] = [];
  const restablecer =
    <K extends keyof Filtros>(...claves: K[]) =>
    (actual: Filtros): Filtros => {
      const copia = { ...actual };
      for (const clave of claves) copia[clave] = FILTROS_INICIALES[clave];
      return copia;
    };

  if (f.zona !== null) {
    activos.push({
      clave: 'zona',
      texto: zonaPorId(f.zona)?.nombre ?? `Zona ${f.zona}`,
      quitar: restablecer('zona'),
    });
  }
  if (f.obra.trim() !== '') {
    activos.push({
      clave: 'obra',
      texto: `Obra: "${f.obra.trim()}"`,
      quitar: restablecer('obra'),
    });
  }
  if (f.texto.trim() !== '') {
    activos.push({
      clave: 'texto',
      texto: `Búsqueda: "${f.texto.trim()}"`,
      quitar: restablecer('texto'),
    });
  }
  for (const provincia of f.provincias) {
    activos.push({
      clave: `provincia-${provincia}`,
      texto: provincia,
      quitar: (actual) => ({
        ...actual,
        provincias: actual.provincias.filter((p) => p !== provincia),
      }),
    });
  }
  if (f.codigoVia !== '') {
    activos.push({
      clave: 'codigoVia',
      texto: f.codigoVia === CODIGO_VIA_AUSENTE ? 'Sin código de vía' : `Vía ${f.codigoVia}`,
      quitar: restablecer('codigoVia'),
    });
  }
  if (f.longitudMin !== null || f.longitudMax !== null) {
    activos.push({
      clave: 'longitud',
      texto: textoLongitud(f.longitudMin, f.longitudMax),
      quitar: restablecer('longitudMin', 'longitudMax'),
    });
  }
  for (const clave of ['obras', 'codigoContrato', 'enlace'] as const) {
    const valor = f[clave];
    if (valor !== 'todos') {
      activos.push({ clave, texto: TEXTO_TRIPLE[clave][valor], quitar: restablecer(clave) });
    }
  }
  if (f.anio !== null) {
    activos.push({ clave: 'anio', texto: `Año ${f.anio}`, quitar: restablecer('anio') });
  }
  if (f.mostrarTodos) {
    activos.push({
      clave: 'mostrarTodos',
      texto: 'Todos los tramos',
      quitar: restablecer('mostrarTodos'),
    });
  }
  if (f.tipo !== null) {
    activos.push({ clave: 'tipo', texto: `Tipo ${f.tipo}`, quitar: restablecer('tipo') });
  }
  return activos;
}

/** Sin ningún filtro activo no se muestra ningún tramo: el usuario decide qué quiere ver. */
export function hayFiltrosActivos(filtros: Filtros): boolean {
  return describirFiltrosActivos(filtros).length > 0;
}
