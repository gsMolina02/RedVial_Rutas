import { CODIGO_VIA_AUSENTE, type Filtros } from '../types/filtros';
import type { Obra, Ruta } from '../types/rutas';
import { obraTieneCodigo, obraTieneEnlace } from './ruta';

/** Minúsculas y sin tildes, para comparar textos sin importar la escritura. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** true si alguno de los filtros que se aplican a nivel de obra está activo. */
function hayFiltroDeObra(f: Filtros): boolean {
  return f.anio !== null || f.tipo !== null || f.codigoContrato !== 'todos' || f.enlace !== 'todos';
}

/** Los filtros de año, tipo, código y enlace deben cumplirse en una misma obra. */
function obraCumple(obra: Obra, f: Filtros): boolean {
  if (f.anio !== null && obra.anio !== f.anio) return false;
  if (f.tipo !== null && obra.tipo !== f.tipo) return false;
  if (f.codigoContrato !== 'todos' && obraTieneCodigo(obra) !== (f.codigoContrato === 'con')) {
    return false;
  }
  if (f.enlace !== 'todos' && obraTieneEnlace(obra) !== (f.enlace === 'con')) return false;
  return true;
}

function cumpleCodigoVia(ruta: Ruta, codigoVia: string): boolean {
  if (codigoVia === '') return true;
  if (codigoVia === CODIGO_VIA_AUSENTE) return ruta.codigo_via === null;
  return ruta.codigo_via?.toUpperCase() === codigoVia.toUpperCase();
}

function cumpleLongitud(ruta: Ruta, f: Filtros): boolean {
  if (f.longitudMin === null && f.longitudMax === null) return true;
  if (ruta.longitud_km === null) return false;
  if (f.longitudMin !== null && ruta.longitud_km < f.longitudMin) return false;
  if (f.longitudMax !== null && ruta.longitud_km > f.longitudMax) return false;
  return true;
}

/** Busca en el nombre del tramo y en el contratista y el código de contrato de sus obras. */
function cumpleTexto(ruta: Ruta, textoNormalizado: string): boolean {
  if (textoNormalizado === '') return true;
  const campos = [
    ruta.nombre,
    ...ruta.obras.flatMap((obra) => [obra.contratista, obra.codigo_contrato]),
  ];
  return campos.some(
    (campo) => campo !== null && normalizarTexto(campo).includes(textoNormalizado),
  );
}

function rutaCumple(ruta: Ruta, f: Filtros, textoNormalizado: string): boolean {
  // Provincias sin distinguir tildes ni mayúsculas: "BOLÍVAR" coincide con "Bolivar".
  if (
    f.provincias.length > 0 &&
    (ruta.provincia === null ||
      !f.provincias.some((p) => normalizarTexto(p) === normalizarTexto(ruta.provincia ?? '')))
  ) {
    return false;
  }
  if (!cumpleCodigoVia(ruta, f.codigoVia)) return false;
  if (!cumpleLongitud(ruta, f)) return false;
  if (f.obras === 'con' && ruta.obras.length === 0) return false;
  if (f.obras === 'sin' && ruta.obras.length > 0) return false;
  if (hayFiltroDeObra(f) && !ruta.obras.some((obra) => obraCumple(obra, f))) return false;
  return cumpleTexto(ruta, textoNormalizado);
}

/** Devuelve las rutas que cumplen todos los filtros a la vez. */
export function aplicarFiltros(rutas: Ruta[], filtros: Filtros): Ruta[] {
  const textoNormalizado = normalizarTexto(filtros.texto);
  return rutas.filter((ruta) => rutaCumple(ruta, filtros, textoNormalizado));
}
