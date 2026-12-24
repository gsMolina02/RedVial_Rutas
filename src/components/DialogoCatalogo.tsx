import { Download, FileUp, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { descargarPlantilla, type ArchivoCatalogo } from '../lib/archivoCatalogo';
import { COLUMNAS_CATALOGO, type IntegracionCatalogo, type LecturaCatalogo } from '../lib/catalogo';
import { formatearFecha, formatearNumero } from '../lib/formato';
import { useCatalogoStore } from '../store/catalogoStore';
import { useVistaStore } from '../store/vistaStore';

interface Props {
  catalogo: ArchivoCatalogo | null;
  origen: 'local' | 'publicado' | null;
  lectura: LecturaCatalogo | null;
  integracion: IntegracionCatalogo;
}

const MAXIMO_MENSAJES = 30;

function ListaMensajes({
  titulo,
  mensajes,
  tono,
}: {
  titulo: string;
  mensajes: string[];
  tono: 'error' | 'aviso';
}) {
  if (mensajes.length === 0) return null;
  const clases =
    tono === 'error'
      ? 'border-error-borde bg-error-fondo text-error-texto'
      : 'border-aviso-borde bg-aviso-fondo text-aviso-texto';
  return (
    <div className={`border-l-2 px-3 py-2 text-sm ${clases}`}>
      <p className="font-semibold">
        {titulo} ({formatearNumero(mensajes.length)})
      </p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {mensajes.slice(0, MAXIMO_MENSAJES).map((mensaje) => (
          <li key={mensaje}>{mensaje}</li>
        ))}
      </ul>
      {mensajes.length > MAXIMO_MENSAJES && (
        <p className="mt-1">Y {formatearNumero(mensajes.length - MAXIMO_MENSAJES)} más.</p>
      )}
    </div>
  );
}

/** Ventana para importar el catálogo de obras desde Excel y ver el resultado de la validación. */
export function DialogoCatalogo({ catalogo, origen, lectura, integracion }: Props) {
  const abierto = useVistaStore((s) => s.catalogoAbierto);
  const cerrar = useVistaStore((s) => s.cerrarCatalogo);
  const importar = useCatalogoStore((s) => s.importar);
  const quitarLocal = useCatalogoStore((s) => s.quitarLocal);
  const importando = useCatalogoStore((s) => s.importando);
  const error = useCatalogoStore((s) => s.error);
  const noGuardado = useCatalogoStore((s) => s.noGuardado);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const [errorPlantilla, setErrorPlantilla] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const anterior = document.activeElement as HTMLElement | null;
    botonCerrar.current?.focus();
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', alPulsar);
    return () => {
      document.removeEventListener('keydown', alPulsar);
      anterior?.focus();
    };
  }, [abierto, cerrar]);

  if (!abierto) return null;

  function alElegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';
    if (archivo) void importar(archivo);
  }

  function plantilla() {
    setErrorPlantilla(null);
    descargarPlantilla().catch(() => setErrorPlantilla('No se pudo generar la plantilla.'));
  }

  const conUbicacion = new Set(
    lectura?.obras
      .filter((obra) => obra.coordenada !== null)
      .map((obra) => obra.codigo_obra ?? `fila-${obra.fila}`),
  ).size;
  const filasConError = lectura?.errores.filter((e) => e.startsWith('Fila ')).length ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-tinta/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-catalogo"
        className="w-full max-w-3xl border border-borde bg-superficie"
      >
        <div className="flex items-center gap-2 border-b border-borde px-4 py-3">
          <h2 id="titulo-catalogo" className="flex-1 text-md font-semibold">
            Catálogo de obras
          </h2>
          <button
            ref={botonCerrar}
            type="button"
            className="boton px-2"
            onClick={cerrar}
            aria-label="Cerrar catálogo de obras"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 px-4 py-4 text-sm">
          <p>
            Cargue un catálogo de obras viales en Excel para mostrarlas en sus tramos, con su código
            de obra, zona, ubicación y el estado de la vía, que da el color de cada tramo. No hace
            falta modificar el código de la página. Cada obra se une al tramo de su código de vía y
            provincia; si tiene el mismo código de contrato que un contrato del SERCOP, se muestran
            como una sola obra.
          </p>

          <section aria-labelledby="titulo-catalogo-uso" className="space-y-2">
            <h3 id="titulo-catalogo-uso" className="titulo-seccion">
              Catálogo en uso
            </h3>
            {!catalogo && (
              <p className="text-tinta-suave">
                No hay un catálogo cargado. Las obras que se ven provienen de los contratos del
                SERCOP.
              </p>
            )}
            {catalogo && (
              <p>
                <span className="font-semibold">{catalogo.archivo}</span>
                {origen === 'local'
                  ? `, importado en este navegador el ${formatearFecha(catalogo.fecha.slice(0, 10))}. Solo se ve en este navegador.`
                  : `, publicado con la página (${formatearFecha(catalogo.fecha.slice(0, 10))}).`}
              </p>
            )}
            {lectura && (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                {(
                  [
                    ['Filas con datos', lectura.filasLeidas],
                    ['Filas con errores', filasConError],
                    ['Obras de la red estatal', lectura.obrasDistintas],
                    [
                      'Filas fuera de la red estatal',
                      lectura.excluidas.noAplica + lectura.excluidas.otraRed,
                    ],
                    ['Obras unidas a un tramo', integracion.integradas],
                    ['De ellas, con provincia deducida', integracion.deducidas],
                    ['Obras en la vía, sin provincia', integracion.enVia],
                    ['Obras sin tramo en el visor', integracion.sinTramo.length],
                    ['Tramos con estado de la vía', integracion.tramosEvaluados],
                    ['Unidas a un contrato del SERCOP', integracion.fusionadas],
                    ['Con ubicación en el mapa', conUbicacion],
                  ] as const
                ).map(([etiqueta, valor]) => (
                  <div key={etiqueta}>
                    <dt className="text-xs text-tinta-tenue">{etiqueta}</dt>
                    <dd className="font-semibold tabular-nums">{formatearNumero(valor)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="boton" onClick={plantilla}>
              <Download size={16} aria-hidden="true" />
              Descargar plantilla
            </button>
            <label
              className={`boton cursor-pointer ${importando ? 'pointer-events-none opacity-60' : ''}`}
            >
              <FileUp size={16} aria-hidden="true" />
              {importando ? 'Importando...' : 'Importar Excel'}
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={alElegirArchivo}
                disabled={importando}
              />
            </label>
            {origen === 'local' && (
              <button type="button" className="boton" onClick={quitarLocal}>
                <Trash2 size={16} aria-hidden="true" />
                Quitar catálogo importado
              </button>
            )}
          </div>

          <div role="status" className="space-y-2">
            {error && (
              <ListaMensajes titulo="No se pudo importar" mensajes={[error]} tono="error" />
            )}
            {errorPlantilla && (
              <ListaMensajes titulo="Plantilla" mensajes={[errorPlantilla]} tono="error" />
            )}
            {noGuardado && (
              <ListaMensajes
                titulo="Aviso"
                mensajes={[
                  'El catálogo es demasiado grande para guardarlo en el navegador: se usará hasta que cierre la página.',
                ]}
                tono="aviso"
              />
            )}
            {lectura && <ListaMensajes titulo="Errores" mensajes={lectura.errores} tono="error" />}
            <ListaMensajes titulo="Obras sin tramo" mensajes={integracion.sinTramo} tono="aviso" />
            {lectura && <ListaMensajes titulo="Avisos" mensajes={lectura.avisos} tono="aviso" />}
          </div>

          <section aria-labelledby="titulo-catalogo-columnas" className="space-y-2">
            <h3 id="titulo-catalogo-columnas" className="titulo-seccion">
              Columnas de la plantilla
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs text-tinta-tenue">
                    <th className="py-1 pr-3 font-semibold">Columna</th>
                    <th className="py-1 pr-3 font-semibold">Obligatoria</th>
                    <th className="py-1 font-semibold">Contenido</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMNAS_CATALOGO.map((columna) => (
                    <tr key={columna.clave} className="border-b border-borde align-top">
                      <td className="py-1 pr-3 font-semibold">{columna.titulo}</td>
                      <td className="py-1 pr-3">{columna.obligatoria ? 'Sí' : 'No'}</td>
                      <td className="py-1">{columna.ayuda}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="titulo-catalogo-publicar" className="space-y-1">
            <h3 id="titulo-catalogo-publicar" className="titulo-seccion">
              Publicar el catálogo para todos
            </h3>
            <p className="text-tinta-suave">
              El catálogo importado aquí solo se ve en este navegador y el archivo no se envía a
              ningún servidor. Para que lo vean todos los usuarios, la persona que administra la
              página ejecuta{' '}
              <code className="bg-hundido px-1">npm run datos:catalogo -- archivo.xlsx</code> y
              publica la nueva versión.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
