/**
 * Formato numérico ecuatoriano: miles con punto y decimales con coma.
 * Se implementa a mano para no depender de los datos de configuración regional del navegador.
 */

export const SIN_INFORMACION = 'Sin información';

export function formatearNumero(valor: number, decimales = 0): string {
  const absoluto = Math.abs(valor).toFixed(decimales);
  const [entera, fraccion] = absoluto.split('.');
  const conMiles = entera.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const signo = valor < 0 && Number(absoluto) !== 0 ? '-' : '';
  return `${signo}${conMiles}${fraccion ? `,${fraccion}` : ''}`;
}

export function formatearKm(km: number | null | undefined): string {
  return km == null ? SIN_INFORMACION : `${formatearNumero(km, 2)} km`;
}

export function formatearMonto(monto: number | null | undefined): string {
  return monto == null ? SIN_INFORMACION : `USD ${formatearNumero(monto, 2)}`;
}

/** Devuelve el texto o "Sin información" si está vacío o ausente. */
export function textoOSinInfo(texto: string | null | undefined): string {
  const limpio = texto?.trim();
  return limpio ? limpio : SIN_INFORMACION;
}

/** Convierte "AAAA-MM-DD" a "DD/MM/AAAA"; cualquier otro texto se muestra tal cual. */
export function formatearFecha(fecha: string | null): string {
  if (!fecha) return SIN_INFORMACION;
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha.trim());
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : fecha;
}
