import type { ProgresoTrazado } from '../../hooks/useTrazados';
import { formatearNumero } from '../../lib/formato';

/** Progreso de la cola de OSRM; al terminar solo queda el aviso de trazados aproximados, si los hay. */
export function ProgresoOSRM({ progreso }: { progreso: ProgresoTrazado }) {
  const { total, completados, aproximados } = progreso;
  if (total === 0) return null;
  const terminado = completados >= total;
  if (terminado && aproximados === 0) return null;

  return (
    <div className="absolute bottom-6 right-3 z-10 w-48 border border-borde bg-superficie px-3 py-2 text-sm sm:bottom-auto sm:left-14 sm:right-auto sm:top-3 sm:w-60">
      {terminado ? (
        <p>
          {formatearNumero(aproximados)} {aproximados === 1 ? 'ruta con' : 'rutas con'} trazado
          aproximado (sin OSRM).
        </p>
      ) : (
        <>
          <p id="texto-progreso" className="tabular-nums">
            Dibujando recorridos: {formatearNumero(completados)} de {formatearNumero(total)}
          </p>
          <div
            role="progressbar"
            aria-labelledby="texto-progreso"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completados}
            className="mt-1.5 h-1 w-full bg-hundido"
          >
            <div
              className="h-full bg-acento transition-[width]"
              style={{ width: `${(completados / total) * 100}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-tinta-tenue">Puede seguir usando la página.</p>
        </>
      )}
    </div>
  );
}
