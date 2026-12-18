import { z } from 'zod';
import type { RedReferencia } from '../types/redReferencia';

/* Capa opcional de referencia (public/red-vial-osm.json), generada con "npm run datos:red-osm". */

const par = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);

const esquemaRed = z.object({
  fuente: z.string(),
  licencia: z.string(),
  descargado: z.string(),
  vias: z.array(
    z.object({
      codigo: z.string().min(1),
      nombres: z.array(z.string()).default([]),
      longitud_km: z.number().nonnegative(),
      lineas: z.array(z.array(par).min(2)),
    }),
  ),
});

export type ResultadoRed = { ok: true; red: RedReferencia } | { ok: false; mensaje: string };

/** Valida el archivo de la red de referencia y lo convierte al tipo de dominio. */
export function validarRedReferencia(crudo: unknown): ResultadoRed {
  const resultado = esquemaRed.safeParse(crudo);
  if (!resultado.success) {
    return {
      ok: false,
      mensaje: 'El archivo de la red vial de referencia no tiene el formato esperado.',
    };
  }
  const { fuente, licencia, descargado, vias } = resultado.data;
  return {
    ok: true,
    red: {
      fuente,
      licencia,
      descargado,
      vias: vias.map((via) => ({
        codigo: via.codigo,
        nombres: via.nombres,
        longitudKm: via.longitud_km,
        lineas: via.lineas.map((linea) => linea.map(([lat, lng]) => ({ lat, lng }))),
      })),
    },
  };
}

/** Descarga la red de referencia. Si falla, la página sigue funcionando sin esta capa. */
export async function cargarRedReferencia(url: string): Promise<ResultadoRed> {
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
      return { ok: false, mensaje: 'No se encontró el archivo de la red vial de referencia.' };
    }
    return validarRedReferencia(await respuesta.json());
  } catch {
    return { ok: false, mensaje: 'No se pudo cargar la red vial de referencia.' };
  }
}
