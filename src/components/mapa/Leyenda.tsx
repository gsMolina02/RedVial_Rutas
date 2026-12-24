import { useMemo, useState, type ReactNode } from 'react';
import { formatearNumero } from '../../lib/formato';
import {
  ESTADOS_RUTA,
  ETIQUETA_ESTADO,
  estadoRuta,
  obrasUbicadas,
  tieneUbicacion,
} from '../../lib/ruta';
import { COLORES } from '../../lib/tokens';
import { useVistaStore } from '../../store/vistaStore';
import type { EstadoRuta, Ruta } from '../../types/rutas';

const ESTADOS = ESTADOS_RUTA;

/** Muestra de línea con el mismo borde blanco que en el mapa. */
function MuestraLinea({
  color,
  punteada = false,
  gruesa = false,
  fina = false,
}: {
  color: string;
  punteada?: boolean;
  gruesa?: boolean;
  fina?: boolean;
}) {
  const ancho = gruesa ? 6 : fina ? 2 : 4;
  return (
    <svg width="28" height="10" aria-hidden="true" className="shrink-0">
      <line
        x1="2"
        y1="5"
        x2="26"
        y2="5"
        stroke={COLORES.superficie}
        strokeWidth={ancho + 3}
        strokeLinecap="round"
      />
      <line
        x1="2"
        y1="5"
        x2="26"
        y2="5"
        stroke={color}
        strokeWidth={ancho}
        strokeLinecap="round"
        strokeDasharray={punteada ? (fina ? '2 4' : '5 4') : undefined}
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

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <li>
      <p className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-tinta-tenue">
        {titulo}
      </p>
      <ul className="space-y-1">{children}</ul>
    </li>
  );
}

function Fila({ muestra, children }: { muestra: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className="flex w-7 shrink-0 justify-center">{muestra}</span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

const DESCRIPCION_ESTADO: Record<EstadoRuta, string> = {
  bueno: 'la vía está en buen estado según el catálogo de obras',
  precaucion: 'el catálogo indica circular con precaución',
  deteriorada: 'el catálogo indica estado regular: vía deteriorada',
  'sin-verificar': 'el catálogo no informa el estado de este tramo',
};

/**
 * Leyenda plegable sobre el mapa. Muestra solo lo que aparece en el mapa en ese momento,
 * con la cantidad de tramos de cada estado. Empieza plegada en pantallas pequeñas.
 */
export function Leyenda({ rutas, hayRed }: { rutas: Ruta[]; hayRed: boolean }) {
  const mostrarRed = useVistaStore((s) => s.mostrarRed);
  const mapaBase = useVistaStore((s) => s.mapaBase);
  const haySeleccion = useVistaStore((s) => s.seleccion !== null);
  const hayCercana = useVistaStore((s) => s.cercana !== null);
  const hayCamino = useVistaStore((s) => s.camino !== null);
  const [abiertaAlInicio] = useState(() => window.matchMedia('(min-width: 640px)').matches);

  const resumen = useMemo(() => {
    const conteo: Record<EstadoRuta, number> = {
      bueno: 0,
      precaucion: 0,
      deteriorada: 0,
      'sin-verificar': 0,
    };
    let sinRecorrido = false;
    for (const ruta of rutas) {
      if (!tieneUbicacion(ruta)) continue;
      conteo[estadoRuta(ruta)] += 1;
      if (!ruta.geometria) sinRecorrido = true;
    }
    const obras = obrasUbicadas(rutas);
    return {
      conteo,
      sinRecorrido,
      puentes: obras.filter(({ obra }) => obra.tipo === 'PUENTE').length,
      otrasObras: obras.filter(({ obra }) => obra.tipo !== 'PUENTE').length,
    };
  }, [rutas]);

  const hayTramos = ESTADOS.some((estado) => resumen.conteo[estado] > 0);
  const hayObras = resumen.puentes + resumen.otrasObras > 0;
  const hayReferencia = hayRed && mostrarRed;

  return (
    <details
      open={abiertaAlInicio}
      className="absolute bottom-6 left-3 z-10 max-h-[60%] max-w-[18rem] overflow-y-auto border border-borde bg-superficie text-sm"
    >
      <summary className="cursor-pointer px-3 py-1.5 font-semibold">Leyenda</summary>
      <ul className="space-y-2 border-t border-borde px-3 py-2">
        <Seccion titulo="Estado de la vía (color de la línea)">
          {ESTADOS.map((estado) => (
            <Fila
              key={estado}
              muestra={
                <MuestraLinea
                  color={COLORES.estado[estado]}
                  gruesa={estado === 'deteriorada'}
                  fina={estado === 'sin-verificar'}
                />
              }
            >
              <span title={DESCRIPCION_ESTADO[estado]}>{ETIQUETA_ESTADO[estado]}</span>
              {hayTramos && (
                <span className="ml-1 tabular-nums text-tinta-tenue">
                  {formatearNumero(resumen.conteo[estado])}
                </span>
              )}
            </Fila>
          ))}
          {!hayTramos && (
            <li className="text-xs text-tinta-tenue">Elija un filtro para ver los tramos.</li>
          )}
          {hayTramos && (
            <li className="text-xs text-tinta-tenue">
              Fuente: catálogo de obras. Con varios segmentos evaluados se muestra el más
              desfavorable.
            </li>
          )}
          {haySeleccion && hayTramos && (
            <Fila muestra={<MuestraLinea color={COLORES.tinta.suave} gruesa />}>
              Tramo seleccionado (línea más gruesa)
            </Fila>
          )}
          {resumen.sinRecorrido && (
            <Fila muestra={<MuestraLinea color={COLORES.tinta.suave} punteada />}>
              Trazado aproximado (sin recorrido exacto)
            </Fila>
          )}
          {resumen.sinRecorrido && (
            <Fila muestra={<MuestraCirculo relleno />}>
              Origen <MuestraCirculo relleno={false} /> Destino
            </Fila>
          )}
        </Seccion>

        {hayObras && (
          <Seccion titulo="Obras con ubicación">
            {resumen.puentes > 0 && (
              <Fila muestra={<span className="marcador-obra marcador-puente block h-3.5 w-3.5" />}>
                Puente{' '}
                <span className="tabular-nums text-tinta-tenue">
                  {formatearNumero(resumen.puentes)}
                </span>
              </Fila>
            )}
            {resumen.otrasObras > 0 && (
              <Fila muestra={<span className="marcador-obra block h-3.5 w-3.5" />}>
                Otra obra{' '}
                <span className="tabular-nums text-tinta-tenue">
                  {formatearNumero(resumen.otrasObras)}
                </span>
              </Fila>
            )}
          </Seccion>
        )}

        {(hayReferencia || hayCercana) && (
          <Seccion titulo="Referencia">
            {hayReferencia && (
              <Fila
                muestra={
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
                }
              >
                Red vial estatal completa (OpenStreetMap)
              </Fila>
            )}
            {hayCercana && (
              <Fila
                muestra={
                  <svg width="14" height="14" aria-hidden="true">
                    <circle
                      cx="7"
                      cy="7"
                      r="5.5"
                      fill={COLORES.acento.DEFAULT}
                      stroke={COLORES.superficie}
                      strokeWidth="2"
                    />
                  </svg>
                }
              >
                Su ubicación
              </Fila>
            )}
            {hayCamino && (
              <Fila muestra={<MuestraLinea color={COLORES.tinta.DEFAULT} />}>
                Camino en auto hasta la ruta
              </Fila>
            )}
            {hayCercana && !hayCamino && (
              <Fila muestra={<MuestraLinea color={COLORES.tinta.DEFAULT} punteada fina />}>
                Distancia en línea recta
              </Fila>
            )}
          </Seccion>
        )}
      </ul>
    </details>
  );
}
