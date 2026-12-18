import { enlaceSeguro } from '../lib/enlaces';
import { formatearFecha, formatearKm, formatearNumero, textoOSinInfo } from '../lib/formato';
import type { ResumenRutas } from '../lib/resumen';

interface Props {
  resumen: ResumenRutas;
  actualizado: string | null;
  fuente: string | null;
}

/** Fuente de los datos: enlace si es una URL https, texto en otro caso. */
function Fuente({ fuente }: { fuente: string | null }) {
  const url = fuente && !/\s/.test(fuente) ? enlaceSeguro(fuente) : null;
  if (!url) return <span title={fuente ?? undefined}>{textoOSinInfo(fuente)}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-acento underline underline-offset-2"
    >
      {url}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}

/** Franja de cifras sobre las rutas visibles, más la fecha y la fuente de los datos. */
export function Resumen({ resumen, actualizado, fuente }: Props) {
  const cifras: Array<[string, string]> = [
    ['Rutas', `${formatearNumero(resumen.visibles)} de ${formatearNumero(resumen.totalRutas)}`],
    ['Con ubicación', formatearNumero(resumen.conUbicacion)],
    ['Longitud visible', formatearKm(resumen.longitudKm)],
    ['Obras', formatearNumero(resumen.obras)],
    ['Obras con código', formatearNumero(resumen.obrasConCodigo)],
    ['Obras con enlace', formatearNumero(resumen.obrasConEnlace)],
  ];
  return (
    <section
      aria-label="Resumen de las rutas visibles"
      className="flex shrink-0 items-stretch overflow-x-auto border-b border-borde bg-superficie"
    >
      <dl className="flex shrink-0">
        {cifras.map(([termino, valor]) => (
          <div key={termino} className="border-r border-borde px-4 py-1.5">
            <dt className="whitespace-nowrap text-xs text-tinta-tenue">{termino}</dt>
            <dd className="whitespace-nowrap font-semibold tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="ml-auto max-w-md shrink-0 self-center truncate px-4 text-xs text-tinta-tenue">
        Actualizado: <span className="tabular-nums">{formatearFecha(actualizado)}</span>. Fuente:{' '}
        <Fuente fuente={fuente} />
      </p>
    </section>
  );
}
