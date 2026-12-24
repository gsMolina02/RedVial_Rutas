import { FILTROS_INICIALES, type Filtros, type OpcionTriple } from '../types/filtros';
import { TIPOS_OBRA, type TipoObra } from '../types/rutas';
import { zonaPorId } from './zonas';

/** Nombres cortos de los parámetros de la query string. */
const P = {
  provincia: 'prov',
  codigoVia: 'via',
  zona: 'zona',
  obra: 'obra',
  texto: 'q',
  longitudMin: 'kmMin',
  longitudMax: 'kmMax',
  obras: 'obras',
  codigoContrato: 'codigo',
  enlace: 'enlace',
  anio: 'anio',
  tipo: 'tipo',
  mostrarTodos: 'todos',
} as const;

function leerNumero(valor: string | null): number | null {
  if (valor === null || valor.trim() === '') return null;
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

function leerTriple(valor: string | null): OpcionTriple {
  return valor === 'con' || valor === 'sin' ? valor : 'todos';
}

function leerTipo(valor: string | null): TipoObra | null {
  return TIPOS_OBRA.find((tipo) => tipo === valor) ?? null;
}

/** Lee los filtros desde location.search; ignora valores no válidos. */
export function leerFiltrosDeUrl(busqueda: string): Filtros {
  const p = new URLSearchParams(busqueda);
  const anio = leerNumero(p.get(P.anio));
  return {
    provincias: [...new Set(p.getAll(P.provincia).filter((v) => v.trim() !== ''))],
    codigoVia: p.get(P.codigoVia) ?? FILTROS_INICIALES.codigoVia,
    zona: zonaPorId(p.get(P.zona) ?? '') ? p.get(P.zona) : null,
    obra: p.get(P.obra) ?? FILTROS_INICIALES.obra,
    texto: p.get(P.texto) ?? FILTROS_INICIALES.texto,
    longitudMin: leerNumero(p.get(P.longitudMin)),
    longitudMax: leerNumero(p.get(P.longitudMax)),
    obras: leerTriple(p.get(P.obras)),
    codigoContrato: leerTriple(p.get(P.codigoContrato)),
    enlace: leerTriple(p.get(P.enlace)),
    anio: anio !== null && Number.isInteger(anio) ? anio : null,
    tipo: leerTipo(p.get(P.tipo)),
    mostrarTodos: p.get(P.mostrarTodos) === '1',
  };
}

/** Escribe en la query string solo los filtros distintos del valor inicial. */
export function filtrosAQueryString(f: Filtros): string {
  const p = new URLSearchParams();
  f.provincias.forEach((provincia) => p.append(P.provincia, provincia));
  if (f.codigoVia !== '') p.set(P.codigoVia, f.codigoVia);
  if (f.zona !== null) p.set(P.zona, f.zona);
  if (f.obra.trim() !== '') p.set(P.obra, f.obra);
  if (f.texto.trim() !== '') p.set(P.texto, f.texto);
  if (f.longitudMin !== null) p.set(P.longitudMin, String(f.longitudMin));
  if (f.longitudMax !== null) p.set(P.longitudMax, String(f.longitudMax));
  if (f.obras !== 'todos') p.set(P.obras, f.obras);
  if (f.codigoContrato !== 'todos') p.set(P.codigoContrato, f.codigoContrato);
  if (f.enlace !== 'todos') p.set(P.enlace, f.enlace);
  if (f.anio !== null) p.set(P.anio, String(f.anio));
  if (f.tipo !== null) p.set(P.tipo, f.tipo);
  if (f.mostrarTodos) p.set(P.mostrarTodos, '1');
  return p.toString();
}
