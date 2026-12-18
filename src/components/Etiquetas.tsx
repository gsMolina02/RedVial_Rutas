import { ETIQUETA_ESTADO } from '../lib/ruta';
import { COLORES } from '../lib/tokens';
import type { EstadoRuta } from '../types/rutas';

/** Estado de la ruta: muestra de color más texto, para no depender solo del color. */
export function EtiquetaEstado({ estado }: { estado: EstadoRuta }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden="true"
        className="inline-block h-[3px] w-4"
        style={{ backgroundColor: COLORES.estado[estado] }}
      />
      {ETIQUETA_ESTADO[estado]}
    </span>
  );
}

type TipoMarca = 'sin-ubicacion' | 'revisar';

const CLASES_MARCA: Record<TipoMarca, string> = {
  'sin-ubicacion': 'border-borde-fuerte text-tinta-suave',
  revisar: 'border-aviso-borde bg-aviso-fondo text-aviso-texto',
};

const EXPLICACION_MARCA: Record<TipoMarca, string> = {
  'sin-ubicacion': 'Este tramo no tiene coordenadas, por eso no aparece en el mapa.',
  revisar:
    'El recorrido calculado difiere más de 25 % de la longitud oficial; puede seguir otra carretera.',
};

const TEXTO_MARCA: Record<TipoMarca, string> = {
  'sin-ubicacion': 'Sin ubicación',
  revisar: 'Revisar trazado',
};

/** Marca breve junto al nombre del tramo. */
export function Marca({ tipo }: { tipo: TipoMarca }) {
  return (
    <span
      title={EXPLICACION_MARCA[tipo]}
      className={`inline-block cursor-help whitespace-nowrap rounded-sm border px-1 text-xs leading-4 ${CLASES_MARCA[tipo]}`}
    >
      {TEXTO_MARCA[tipo]}
    </span>
  );
}
