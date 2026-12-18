import { useState } from 'react';
import { useVistaStore } from '../../store/vistaStore';
import { ETIQUETA_ESTADO } from '../../lib/ruta';
import { COLORES } from '../../lib/tokens';
import type { EstadoRuta } from '../../types/rutas';

const ESTADOS: EstadoRuta[] = ['con-codigo', 'sin-codigo', 'sin-obras'];

/** Muestra de línea con el mismo borde blanco que en el mapa. */
function MuestraLinea({ color, punteada = false }: { color: string; punteada?: boolean }) {
  return (
    <svg width="28" height="10" aria-hidden="true" className="shrink-0">
      <line
        x1="2"
        y1="5"
        x2="26"
        y2="5"
        stroke={COLORES.superficie}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <line
        x1="2"
        y1="5"
        x2="26"
        y2="5"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={punteada ? '5 4' : undefined}
      />
    </svg>
  );
}

function MuestraCirculo({ relleno }: { relleno: boolean }) {
  return (
    <svg width="12" height="12" aria-hidden="true" className="shrink-0">
      <circle
        cx="6"
        cy="6"
        r="4.5"
        stroke={COLORES.tinta.suave}
        strokeWidth="1.5"
        fill={relleno ? COLORES.tinta.suave : COLORES.superficie}
      />
    </svg>
  );
}

/** Leyenda plegable sobre el mapa; empieza plegada en pantallas pequeñas para no tapar el mapa. */
export function Leyenda({ hayRed }: { hayRed: boolean }) {
  const mostrarRed = useVistaStore((s) => s.mostrarRed);
  const mapaBase = useVistaStore((s) => s.mapaBase);
  const [abiertaAlInicio] = useState(() => window.matchMedia('(min-width: 640px)').matches);
  return (
    <details
      open={abiertaAlInicio}
      className="absolute bottom-6 left-3 z-10 max-w-[16rem] border border-borde bg-superficie text-sm"
    >
      <summary className="cursor-pointer px-3 py-1.5 font-semibold">Leyenda</summary>
      <ul className="space-y-1 border-t border-borde px-3 py-2">
        {ESTADOS.map((estado) => (
          <li key={estado} className="flex items-center gap-2">
            <MuestraLinea color={COLORES.estado[estado]} />
            {ETIQUETA_ESTADO[estado]}
          </li>
        ))}
        {hayRed && mostrarRed && (
          <li className="flex items-center gap-2">
            <svg width="28" height="10" aria-hidden="true" className="shrink-0">
              {mapaBase === 'satelite' && (
                <line
                  x1="2"
                  y1="5"
                  x2="26"
                  y2="5"
                  stroke={COLORES.referencia.borde}
                  strokeOpacity="0.55"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              )}
              <line
                x1="2"
                y1="5"
                x2="26"
                y2="5"
                stroke={COLORES.referencia[mapaBase]}
                strokeOpacity={mapaBase === 'satelite' ? 0.9 : 0.6}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            Red vial estatal (OpenStreetMap)
          </li>
        )}
        <li className="flex items-center gap-2">
          <MuestraLinea color={COLORES.tinta.suave} punteada />
          Trazado aproximado (sin OSRM)
        </li>
        <li className="flex items-center gap-2">
          <MuestraCirculo relleno />
          Origen
          <MuestraCirculo relleno={false} />
          Destino
        </li>
      </ul>
    </details>
  );
}
