/**
 * Preferencias pequeñas del usuario en localStorage (mapa base, guía vista).
 * Todo acceso va en try/catch: si el almacenamiento no está disponible, se usa el valor por defecto.
 */
const PREFIJO = 'red-vial:preferencia:';

export function leerPreferencia(clave: string): string | null {
  try {
    return window.localStorage.getItem(PREFIJO + clave);
  } catch {
    return null;
  }
}

export function guardarPreferencia(clave: string, valor: string): void {
  try {
    window.localStorage.setItem(PREFIJO + clave, valor);
  } catch {
    // Sin almacenamiento: la preferencia dura solo esta visita.
  }
}
