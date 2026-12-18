/**
 * Solo se aceptan enlaces que empiezan por https:// y que el navegador puede interpretar como URL.
 * Devuelve la URL normalizada o null.
 */
export function enlaceSeguro(enlace: string | null | undefined): string | null {
  const texto = enlace?.trim();
  if (!texto || !texto.startsWith('https://')) return null;
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}
