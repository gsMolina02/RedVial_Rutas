import { useEnLinea } from '../hooks/useEnLinea';

/** Aviso visible cuando el navegador no tiene conexión. */
export function AvisoSinConexion() {
  const enLinea = useEnLinea();
  if (enLinea) return null;
  return (
    <p
      role="status"
      className="border-b border-aviso-borde bg-aviso-fondo px-4 py-1.5 text-sm text-aviso-texto"
    >
      Sin conexión. Los trazados que no estén en caché se dibujan de forma aproximada y el mapa base
      puede no cargar.
    </p>
  );
}
