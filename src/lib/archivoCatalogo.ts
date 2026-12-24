import { COLUMNAS_CATALOGO, FIN_FILA_AYUDA } from './catalogo';

/** Fila tal como se guarda: solo valores simples (las fechas se guardan como texto). */
export type FilaSimple = Array<string | number | boolean | null>;

/** Catálogo en bruto con el nombre del archivo de origen. Las filas se validan al usarlas. */
export interface ArchivoCatalogo {
  archivo: string;
  fecha: string;
  filas: FilaSimple[];
}

/** Tamaño máximo del Excel que se acepta en el navegador. */
export const TAMANO_MAXIMO_MB = 10;

const CLAVE_LOCAL = 'red-vial:catalogo-importado';

function simplificar(filas: unknown[][]): FilaSimple[] {
  return filas.map((fila) =>
    fila.map((celda) => {
      if (celda instanceof Date) return celda.toISOString().slice(0, 10);
      if (typeof celda === 'string' || typeof celda === 'number' || typeof celda === 'boolean') {
        return celda;
      }
      return null;
    }),
  );
}

function esArchivoCatalogo(valor: unknown): valor is ArchivoCatalogo {
  const v = valor as Partial<ArchivoCatalogo> | null;
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.archivo === 'string' &&
    typeof v.fecha === 'string' &&
    Array.isArray(v.filas) &&
    v.filas.every((fila) => Array.isArray(fila))
  );
}

/** Lee la primera hoja de un archivo .xlsx en el navegador. El archivo no sale del dispositivo. */
export async function leerExcel(archivo: File): Promise<ArchivoCatalogo> {
  if (!/\.xlsx$/i.test(archivo.name)) {
    throw new Error('El archivo debe ser un Excel con extensión .xlsx.');
  }
  if (archivo.size > TAMANO_MAXIMO_MB * 1024 * 1024) {
    throw new Error(`El archivo supera ${TAMANO_MAXIMO_MB} MB.`);
  }
  const { readSheet } = await import('read-excel-file/browser');
  let filas: unknown[][];
  try {
    filas = await readSheet(archivo);
  } catch {
    throw new Error('No se pudo leer el archivo. Verifique que sea un Excel (.xlsx) válido.');
  }
  return { archivo: archivo.name, fecha: new Date().toISOString(), filas: simplificar(filas) };
}

/** Catálogo publicado con la página (public/catalogo-obras.json), si existe. */
export async function cargarCatalogoPublicado(url: string): Promise<ArchivoCatalogo | null> {
  try {
    const respuesta = await fetch(url, { cache: 'no-cache' });
    if (!respuesta.ok) return null;
    const json: unknown = await respuesta.json();
    return esArchivoCatalogo(json) ? json : null;
  } catch {
    // Sin archivo publicado (o el servidor devuelve otra cosa): la página funciona sin catálogo.
    return null;
  }
}

export function guardarCatalogoLocal(catalogo: ArchivoCatalogo): boolean {
  try {
    window.localStorage.setItem(CLAVE_LOCAL, JSON.stringify(catalogo));
    return true;
  } catch {
    return false;
  }
}

export function leerCatalogoLocal(): ArchivoCatalogo | null {
  try {
    const texto = window.localStorage.getItem(CLAVE_LOCAL);
    if (!texto) return null;
    const json: unknown = JSON.parse(texto);
    return esArchivoCatalogo(json) ? json : null;
  } catch {
    return null;
  }
}

export function borrarCatalogoLocal(): void {
  try {
    window.localStorage.removeItem(CLAVE_LOCAL);
  } catch {
    // Sin acceso a localStorage no hay nada que borrar.
  }
}

/** Descarga la plantilla de Excel con los encabezados del catálogo (sin datos). */
export async function descargarPlantilla(): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const encabezados = COLUMNAS_CATALOGO.map((columna) => ({
    value: columna.titulo,
    fontWeight: 'bold' as const,
  }));
  const ayudas = COLUMNAS_CATALOGO.map((columna) => ({
    value: `${columna.obligatoria ? 'Obligatoria. ' : ''}${columna.ayuda} ${FIN_FILA_AYUDA}`,
    fontStyle: 'italic' as const,
    wrap: true,
  }));
  await writeXlsxFile([encabezados, ayudas], {
    columns: COLUMNAS_CATALOGO.map(() => ({ width: 24 })),
    sheet: 'Catálogo',
  }).toFile('plantilla-catalogo-obras.xlsx');
}
