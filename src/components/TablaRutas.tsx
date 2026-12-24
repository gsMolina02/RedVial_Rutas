import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingFn,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { descargarCsv, generarCsv, obrasParaExportar } from '../lib/exportarObras';
import { SIN_INFORMACION, formatearNumero, textoOSinInfo } from '../lib/formato';
import { estadoRuta, tieneUbicacion } from '../lib/ruta';
import { sugerirFiltrosAQuitar } from '../lib/sugerencias';
import { useFiltrosStore } from '../store/filtrosStore';
import { useVistaStore } from '../store/vistaStore';
import type { EstadoRuta, Ruta, Trazado } from '../types/rutas';
import { EtiquetaEstado, Marca } from './Etiquetas';

interface FilaRuta {
  ruta: Ruta;
  estado: EstadoRuta;
  ubicada: boolean;
  revisar: boolean;
}

const FILAS_POR_PAGINA = 50;
const COLUMNAS_NUMERICAS = new Set(['longitud', 'obras']);
const ORDEN_ESTADO: Record<EstadoRuta, number> = {
  deteriorada: 0,
  precaucion: 1,
  bueno: 2,
  'sin-verificar': 3,
};

const compararTexto: SortingFn<FilaRuta> = (a, b, columna) =>
  String(a.getValue(columna)).localeCompare(String(b.getValue(columna)), 'es', {
    numeric: true,
    sensitivity: 'base',
  });

const ayudante = createColumnHelper<FilaRuta>();

const columnas = [
  ayudante.accessor((f) => f.ruta.nombre ?? undefined, {
    id: 'nombre',
    header: 'Tramo',
    sortingFn: compararTexto,
    sortUndefined: 'last',
    cell: ({ row }) => <CeldaTramo fila={row.original} />,
  }),
  ayudante.accessor((f) => f.ruta.provincia ?? undefined, {
    id: 'provincia',
    header: 'Provincia',
    sortingFn: compararTexto,
    sortUndefined: 'last',
    cell: ({ getValue }) => textoOSinInfo(getValue()),
  }),
  ayudante.accessor((f) => f.ruta.codigo_via ?? undefined, {
    id: 'codigo_via',
    header: 'Código de vía',
    sortingFn: compararTexto,
    sortUndefined: 'last',
    cell: ({ getValue }) => textoOSinInfo(getValue()),
  }),
  ayudante.accessor((f) => f.ruta.longitud_km ?? undefined, {
    id: 'longitud',
    header: 'Longitud (km)',
    sortUndefined: 'last',
    cell: ({ getValue }) => {
      const valor = getValue();
      return valor === undefined ? SIN_INFORMACION : formatearNumero(valor, 2);
    },
  }),
  ayudante.accessor((f) => f.ruta.obras.length, { id: 'obras', header: 'Obras' }),
  ayudante.accessor('estado', {
    header: 'Estado de la vía',
    sortingFn: (a, b) => ORDEN_ESTADO[a.original.estado] - ORDEN_ESTADO[b.original.estado],
    cell: ({ row }) => {
      const segmentos = row.original.ruta.evaluaciones.length;
      return (
        <span className="inline-flex items-center gap-1.5">
          <EtiquetaEstado estado={row.original.estado} />
          {segmentos > 1 && (
            <span
              className="cursor-help whitespace-nowrap text-xs text-tinta-tenue"
              title="El tramo tiene varios segmentos evaluados; se muestra el más desfavorable. El detalle está en la ficha."
            >
              ({segmentos} segmentos)
            </span>
          )}
        </span>
      );
    },
  }),
];

/** Nombre del tramo como botón: es el destino del foco con teclado; Enter activa el clic de la fila. */
function CeldaTramo({ fila }: { fila: FilaRuta }) {
  const seleccionada = useVistaStore((s) => s.seleccion?.id === fila.ruta.id);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <button
        type="button"
        data-fila
        aria-current={seleccionada ? 'true' : undefined}
        className="text-left font-medium text-acento underline-offset-2 hover:underline"
      >
        {textoOSinInfo(fila.ruta.nombre)}
      </button>
      {!fila.ubicada && <Marca tipo="sin-ubicacion" />}
      {fila.revisar && <Marca tipo="revisar" />}
    </div>
  );
}

/** Flechas arriba y abajo mueven el foco entre las filas. */
function moverFoco(evento: KeyboardEvent<HTMLTableSectionElement>) {
  if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
  const botones = Array.from(
    evento.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-fila]'),
  );
  const actual = botones.findIndex((boton) => boton === document.activeElement);
  if (actual === -1) return;
  evento.preventDefault();
  const siguiente = evento.key === 'ArrowDown' ? actual + 1 : actual - 1;
  botones[Math.max(0, Math.min(botones.length - 1, siguiente))].focus();
}

function IconoOrden({ sentido }: { sentido: false | 'asc' | 'desc' }) {
  if (sentido === 'asc') return <ArrowUp size={14} aria-hidden="true" />;
  if (sentido === 'desc') return <ArrowDown size={14} aria-hidden="true" />;
  return <ArrowUpDown size={14} aria-hidden="true" className="text-tinta-tenue" />;
}

interface Props {
  rutas: Ruta[];
  /** Todos los tramos de rutas.json, para sugerir qué filtro quitar cuando no hay resultados. */
  todasLasRutas: Ruta[];
  totalRutas: number;
  /** No hay filtros: se invita a elegir uno en lugar de decir que nada coincide. */
  sinFiltros?: boolean;
  trazados: Record<string, Trazado>;
}

/** Tabla de rutas visibles con orden por columna y paginación. */
export function TablaRutas({
  rutas,
  todasLasRutas,
  totalRutas,
  sinFiltros = false,
  trazados,
}: Props) {
  const actualizar = useFiltrosStore((s) => s.actualizar);
  const limpiar = useFiltrosStore((s) => s.limpiar);
  const filtros = useFiltrosStore((s) => s.filtros);
  const reemplazar = useFiltrosStore((s) => s.reemplazar);
  const sugerencias = useMemo(
    () => (rutas.length === 0 ? sugerirFiltrosAQuitar(todasLasRutas, filtros) : []),
    [rutas.length, todasLasRutas, filtros],
  );
  const [orden, setOrden] = useState<SortingState>([]);
  const obrasExportables = useMemo(
    () => (sinFiltros ? [] : obrasParaExportar(rutas, filtros)),
    [sinFiltros, rutas, filtros],
  );

  function exportar() {
    const fecha = new Date().toISOString().slice(0, 10);
    descargarCsv(generarCsv(obrasExportables), `obras-red-vial-${fecha}.csv`);
  }

  const filas = useMemo<FilaRuta[]>(
    () =>
      rutas.map((ruta) => ({
        ruta,
        estado: estadoRuta(ruta),
        ubicada: tieneUbicacion(ruta),
        revisar: trazados[ruta.id]?.revisar ?? false,
      })),
    [rutas, trazados],
  );

  const tabla = useReactTable({
    data: filas,
    columns: columnas,
    state: { sorting: orden },
    onSortingChange: setOrden,
    getRowId: (fila) => fila.ruta.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Los trazados llegan de a uno; la página solo vuelve al inicio cuando cambian los filtros.
    autoResetPageIndex: false,
    initialState: { pagination: { pageIndex: 0, pageSize: FILAS_POR_PAGINA } },
  });

  useEffect(() => {
    tabla.setPageIndex(0);
  }, [rutas, tabla]);

  const { pageIndex, pageSize } = tabla.getState().pagination;
  const desde = rutas.length === 0 ? 0 : pageIndex * pageSize + 1;
  const hasta = Math.min(rutas.length, (pageIndex + 1) * pageSize);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-borde px-4">
        <h2 id="titulo-resultados" className="font-semibold">
          Resultados
        </h2>
        <p role="status" className="text-sm tabular-nums text-tinta-suave">
          {formatearNumero(rutas.length)} de {formatearNumero(totalRutas)} rutas
        </p>
        <button
          type="button"
          className="boton ml-auto h-8"
          onClick={exportar}
          disabled={obrasExportables.length === 0}
          title="Descarga en un archivo CSV (se abre con Excel) las obras de los tramos filtrados"
        >
          <Download size={14} aria-hidden="true" />
          Exportar obras
          {obrasExportables.length > 0 && (
            <span className="tabular-nums text-tinta-tenue">
              ({formatearNumero(obrasExportables.length)})
            </span>
          )}
        </button>
      </div>

      {sinFiltros ? (
        <div className="flex flex-1 flex-col items-start gap-3 px-4 py-6">
          <div>
            <p className="font-medium">Elija un filtro para ver los tramos.</p>
            <p className="text-sm text-tinta-suave">
              Use el panel de filtros: provincia, código de vía, búsqueda u obras. Hay{' '}
              {formatearNumero(totalRutas)} {totalRutas === 1 ? 'tramo cargado' : 'tramos cargados'}
              .
            </p>
          </div>
          <button type="button" className="boton" onClick={() => actualizar('mostrarTodos', true)}>
            Ver todos los tramos
          </button>
        </div>
      ) : rutas.length === 0 ? (
        <div className="flex flex-1 flex-col items-start gap-3 px-4 py-6">
          <div>
            <p className="font-medium">Ninguna ruta coincide con los filtros.</p>
            <p className="text-sm text-tinta-suave">
              Los filtros se aplican a los {formatearNumero(totalRutas)} tramos cargados en
              rutas.json. Las vías de la red completa del mapa no tienen datos de obras.
            </p>
          </div>
          {sugerencias.length > 0 && (
            <div>
              <p className="text-sm font-medium">Puede probar quitando:</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {sugerencias.map(({ filtro, resultados }) => (
                  <li key={filtro.clave}>
                    <button
                      type="button"
                      className="boton"
                      onClick={() => reemplazar(filtro.quitar(filtros))}
                    >
                      Quitar "{filtro.texto}" (mostraría {formatearNumero(resultados)}{' '}
                      {resultados === 1 ? 'ruta' : 'rutas'})
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" className="boton" onClick={limpiar}>
            Limpiar todos los filtros
          </button>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full border-collapse text-sm" aria-labelledby="titulo-resultados">
              <thead className="sticky top-0 z-[1] bg-fondo">
                {tabla.getHeaderGroups().map((grupo) => (
                  <tr key={grupo.id}>
                    {grupo.headers.map((encabezado) => {
                      const sentido = encabezado.column.getIsSorted();
                      const numerica = COLUMNAS_NUMERICAS.has(encabezado.column.id);
                      return (
                        <th
                          key={encabezado.id}
                          scope="col"
                          aria-sort={
                            sentido === 'asc'
                              ? 'ascending'
                              : sentido === 'desc'
                                ? 'descending'
                                : 'none'
                          }
                          className={`border-b border-borde-fuerte px-3 py-1.5 font-semibold text-tinta-suave ${
                            numerica ? 'text-right' : 'text-left'
                          }`}
                        >
                          <button
                            type="button"
                            className={`inline-flex items-center gap-1 ${numerica ? 'flex-row-reverse' : ''}`}
                            onClick={encabezado.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              encabezado.column.columnDef.header,
                              encabezado.getContext(),
                            )}
                            <IconoOrden sentido={sentido} />
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody onKeyDown={moverFoco}>
                {tabla.getRowModel().rows.map((fila) => (
                  <FilaTabla key={fila.id} id={fila.id}>
                    {fila.getVisibleCells().map((celda) => (
                      <td
                        key={celda.id}
                        className={`border-b border-borde px-3 py-2 align-top ${
                          COLUMNAS_NUMERICAS.has(celda.column.id) ? 'text-right tabular-nums' : ''
                        }`}
                      >
                        {flexRender(celda.column.columnDef.cell, celda.getContext())}
                      </td>
                    ))}
                  </FilaTabla>
                ))}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Paginación de resultados"
            className="flex h-10 shrink-0 items-center justify-end gap-2 border-t border-borde px-4 text-sm"
          >
            <span className="mr-auto tabular-nums text-tinta-suave">
              {formatearNumero(desde)} a {formatearNumero(hasta)} de {formatearNumero(rutas.length)}
            </span>
            <button
              type="button"
              className="boton px-2"
              onClick={() => tabla.previousPage()}
              disabled={!tabla.getCanPreviousPage()}
              aria-label="Página anterior"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="tabular-nums">
              Página {pageIndex + 1} de {Math.max(1, tabla.getPageCount())}
            </span>
            <button
              type="button"
              className="boton px-2"
              onClick={() => tabla.nextPage()}
              disabled={!tabla.getCanNextPage()}
              aria-label="Página siguiente"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

/** Fila completa clicable, con fondo de acento cuando su ruta está seleccionada. */
function FilaTabla({ id, children }: { id: string; children: ReactNode }) {
  const seleccionada = useVistaStore((s) => s.seleccion?.id === id);
  const seleccionar = useVistaStore((s) => s.seleccionar);
  return (
    <tr
      onClick={() => seleccionar(id, true)}
      className={`cursor-pointer ${seleccionada ? 'bg-acento-claro' : 'hover:bg-hundido'}`}
    >
      {children}
    </tr>
  );
}
