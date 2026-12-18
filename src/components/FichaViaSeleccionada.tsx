import { formatearKm, formatearNumero } from '../lib/formato';
import type { ResumenVia } from '../lib/resumenVia';

/** Lista breve o "Ninguno" cuando no hay valores. */
const listar = (valores: Array<string | number>): string =>
  valores.length > 0 ? valores.join(', ') : 'Ninguno';

/** Ficha que aparece al elegir un código de vía: nombre, longitudes y obras de esa vía. */
export function FichaViaSeleccionada({ resumen }: { resumen: ResumenVia }) {
  const filas: Array<[string, string]> = [
    ['Nombre', resumen.nombres.length > 0 ? resumen.nombres.join(' / ') : 'Sin información'],
    [
      'Longitud total',
      resumen.longitudOsmKm === null
        ? 'Sin información'
        : `${formatearNumero(resumen.longitudOsmKm, 1)} km aprox.`,
    ],
    ['Tramos con datos', formatearNumero(resumen.tramos)],
    ['Longitud oficial de esos tramos', formatearKm(resumen.longitudOficialKm)],
    ['Obras', formatearNumero(resumen.obras)],
    ['Años de las obras', listar(resumen.anios)],
    ['Tipos de obra', listar(resumen.tipos)],
  ];

  return (
    <section
      aria-label={`Datos de la vía ${resumen.codigo}`}
      aria-live="polite"
      className="mt-2 border-l-2 border-acento bg-acento-claro px-3 py-2 text-sm"
    >
      <p className="font-semibold text-acento-oscuro">Vía {resumen.codigo}</p>
      <dl className="mt-1 space-y-1.5">
        {filas.map(([termino, valor]) => (
          <div key={termino}>
            <dt className="text-xs text-tinta-suave">{termino}</dt>
            <dd className="break-words tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      {resumen.tramos === 0 && (
        <p className="mt-2 text-xs text-tinta-suave">
          Esta vía se ve en el mapa, pero rutas.json no tiene tramos con obras para este código.
        </p>
      )}
      <p className="mt-2 text-xs text-tinta-tenue">
        Nombre y longitud total: OpenStreetMap. Tramos y obras: rutas.json.
      </p>
    </section>
  );
}
