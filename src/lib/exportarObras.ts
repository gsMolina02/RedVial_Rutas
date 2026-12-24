import type { Filtros } from '../types/filtros';
import type { Obra, Ruta } from '../types/rutas';
import { hayFiltroDeObra, obraCumple } from './aplicarFiltros';

export interface FilaObra {
  ruta: Ruta;
  obra: Obra;
}

/**
 * Obras de los tramos visibles. Si hay filtros de obra (año, tipo, código, enlace),
 * solo se incluyen las obras que los cumplen, igual que en la ficha del tramo.
 */
export function obrasParaExportar(rutas: Ruta[], filtros: Filtros): FilaObra[] {
  const filtrar = hayFiltroDeObra(filtros);
  return rutas.flatMap((ruta) =>
    ruta.obras
      .filter((obra) => !filtrar || obraCumple(obra, filtros))
      .map((obra) => ({ ruta, obra })),
  );
}

const ENCABEZADOS = [
  'Código de vía',
  'Provincia',
  'Tramo',
  'Longitud del tramo (km)',
  'Obra',
  'Año',
  'Tipo',
  'Monto (USD)',
  'Contratista',
  'Código de contrato',
  'Coincidencia',
  'Enlace',
];

/** Número con coma decimal y sin separador de miles, como lo lee Excel en español. */
function numero(valor: number | null, decimales: number): string {
  return valor === null ? '' : valor.toFixed(decimales).replace('.', ',');
}

/**
 * Celda CSV segura: entre comillas, con comillas internas duplicadas y con un apóstrofo
 * delante si empieza con = + - @ (evita que Excel la interprete como fórmula).
 */
function celda(valor: string | null): string {
  let texto = (valor ?? '').replace(/\s+/g, ' ').trim();
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

/** CSV separado por punto y coma, con BOM para que Excel reconozca las tildes. */
export function generarCsv(filas: FilaObra[]): string {
  const lineas = [ENCABEZADOS.map(celda).join(';')];
  for (const { ruta, obra } of filas) {
    lineas.push(
      [
        ruta.codigo_via,
        ruta.provincia,
        ruta.nombre,
        numero(ruta.longitud_km, 2),
        obra.nombre,
        obra.anio === null ? '' : String(obra.anio),
        obra.tipo,
        numero(obra.monto_contrato, 2),
        obra.contratista,
        obra.codigo_contrato,
        obra.estado_cruce,
        obra.link,
      ]
        .map(celda)
        .join(';'),
    );
  }
  return `\uFEFF${lineas.join('\r\n')}\r\n`;
}

/** Descarga el CSV en el navegador; no se envía nada a ningún servidor. */
export function descargarCsv(contenido: string, nombreArchivo: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
