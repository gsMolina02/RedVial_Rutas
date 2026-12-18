import { validarDatos, type ResultadoValidacion } from './validarDatos';

/**
 * Descarga y valida rutas.json. Nunca lanza: cualquier problema (red, HTTP, JSON
 * mal formado o datos inválidos) se devuelve como lista de errores para mostrar en pantalla.
 */
export async function cargarDatos(
  url: string,
  pedir: (url: string, opciones: RequestInit) => Promise<Response> = (u, o) => fetch(u, o),
): Promise<ResultadoValidacion> {
  let respuesta: Response;
  try {
    respuesta = await pedir(url, { cache: 'no-cache' });
  } catch {
    return {
      ok: false,
      errores: [`No se pudo descargar ${url}. Compruebe la conexión o que el archivo exista.`],
    };
  }
  if (!respuesta.ok) {
    return { ok: false, errores: [`El servidor respondió ${respuesta.status} al pedir ${url}.`] };
  }
  let crudo: unknown;
  try {
    crudo = await respuesta.json();
  } catch {
    return { ok: false, errores: [`${url} no contiene JSON válido.`] };
  }
  return validarDatos(crudo);
}
