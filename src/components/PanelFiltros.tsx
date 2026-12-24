import { ChevronRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatearNumero } from '../lib/formato';
import { opcionesDeObra, opcionesSincronizadas, type OpcionesFiltro } from '../lib/opcionesFiltro';
import { resumirVia } from '../lib/resumenVia';
import { useFiltrosStore } from '../store/filtrosStore';
import { useVistaStore } from '../store/vistaStore';
import { CODIGO_VIA_AUSENTE, type OpcionTriple } from '../types/filtros';
import type { RedReferencia } from '../types/redReferencia';
import { TIPOS_OBRA, type Ruta } from '../types/rutas';
import { ID_BOTON_FILTROS } from './BarraSuperior';
import { CampoSeleccion, FiltroProvincias, GrupoOpciones, RangoLongitud } from './controles';
import { FichaViaSeleccionada } from './FichaViaSeleccionada';

interface Props {
  opciones: OpcionesFiltro;
  /** Todos los tramos de rutas.json, para calcular opciones dependientes y la ficha de la vía. */
  rutas: Ruta[];
  red: RedReferencia | null;
}

const OPCIONES_OBRAS = [
  ['todos', 'Todas'],
  ['con', 'Con obras registradas'],
  ['sin', 'Sin obras registradas'],
] as const satisfies ReadonlyArray<readonly [OpcionTriple, string]>;

const OPCIONES_CODIGO = [
  ['todos', 'Todos'],
  ['con', 'Con código'],
  ['sin', 'Sin código'],
] as const satisfies ReadonlyArray<readonly [OpcionTriple, string]>;

const OPCIONES_ENLACE = [
  ['todos', 'Todos'],
  ['con', 'Con enlace'],
  ['sin', 'Sin enlace'],
] as const satisfies ReadonlyArray<readonly [OpcionTriple, string]>;

/** Panel de filtros: lateral fijo en escritorio, cajón deslizable en móvil. */
export function PanelFiltros({ opciones, rutas, red }: Props) {
  const filtros = useFiltrosStore((s) => s.filtros);
  const actualizar = useFiltrosStore((s) => s.actualizar);
  const alternarProvincia = useFiltrosStore((s) => s.alternarProvincia);
  const limpiar = useFiltrosStore((s) => s.limpiar);
  const abierto = useVistaStore((s) => s.panelFiltrosAbierto);
  const cerrar = useVistaStore((s) => s.cerrarPanelFiltros);
  const botonCerrar = useRef<HTMLButtonElement>(null);

  // Filtros secundarios: plegados salvo que alguno esté en uso (por ejemplo, al llegar desde un enlace).
  const secundariosActivos =
    filtros.texto !== '' ||
    filtros.provincias.length > 0 ||
    filtros.longitudMin !== null ||
    filtros.longitudMax !== null ||
    filtros.obras !== 'todos' ||
    filtros.codigoContrato !== 'todos' ||
    filtros.enlace !== 'todos' ||
    filtros.anio !== null ||
    filtros.tipo !== null;
  const [masFiltrosAbierto, setMasFiltrosAbierto] = useState(secundariosActivos);
  useEffect(() => {
    if (secundariosActivos) setMasFiltrosAbierto(true);
  }, [secundariosActivos]);

  // En móvil: foco al abrir, Escape para cerrar y foco de vuelta al botón que lo abrió.
  useEffect(() => {
    if (!abierto) return;
    botonCerrar.current?.focus();
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', alPulsar);
    return () => {
      document.removeEventListener('keydown', alPulsar);
      document.getElementById(ID_BOTON_FILTROS)?.focus();
    };
  }, [abierto, cerrar]);

  // Nombre principal de cada vía, para mostrar "E35 - Panamericana Sur" en la lista.
  const nombresVia = useMemo(
    () =>
      new Map(
        (red?.vias ?? []).flatMap((via) => (via.nombres[0] ? [[via.codigo, via.nombres[0]]] : [])),
      ),
    [red],
  );
  // Al elegir una vía: su ficha, y años y tipos limitados a lo que existe con los filtros actuales.
  const resumenVia = useMemo(
    () =>
      filtros.codigoVia !== '' && filtros.codigoVia !== CODIGO_VIA_AUSENTE
        ? resumirVia(filtros.codigoVia, rutas, red)
        : null,
    [filtros.codigoVia, rutas, red],
  );
  const opcionesObra = useMemo(() => opcionesDeObra(rutas, filtros), [rutas, filtros]);
  // Listas sincronizadas: cada opción cuenta los tramos que quedarían con los demás filtros.
  const sincronizadas = useMemo(
    () =>
      opcionesSincronizadas(
        rutas,
        filtros,
        (red?.vias ?? []).map((via) => via.codigo),
      ),
    [rutas, filtros, red],
  );

  const cantidad = (n: number) => (n === 1 ? '1 tramo' : `${formatearNumero(n)} tramos`);
  const opcionesVia = [
    { valor: '', texto: 'Todas las vías' },
    ...(opciones.hayTramosSinCodigoVia
      ? [{ valor: CODIGO_VIA_AUSENTE, texto: 'Sin código de vía' }]
      : []),
    ...sincronizadas.codigosVia.map(({ codigo, cantidad: n }) => ({
      valor: codigo,
      texto: `${nombresVia.has(codigo) ? `${codigo} - ${nombresVia.get(codigo)}` : codigo}${
        n > 0 ? ` (${cantidad(n)})` : ''
      }`,
    })),
  ];
  const opcionesZona = [
    { valor: '', texto: 'Todas las zonas' },
    ...sincronizadas.zonas.map((zona) => ({
      valor: zona.id,
      texto: `${zona.nombre} (${cantidad(zona.cantidad)})`,
    })),
  ];
  const notaZona = filtros.zona
    ? sincronizadas.zonas.find((zona) => zona.id === filtros.zona)?.nota
    : null;

  return (
    <>
      {abierto && (
        <div
          className="fixed inset-0 z-30 bg-tinta/40 lg:hidden"
          aria-hidden="true"
          onClick={cerrar}
        />
      )}
      <aside
        id="panel-filtros"
        aria-label="Filtros"
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(22rem,88vw)] flex-col border-r border-borde bg-superficie transition-transform lg:visible lg:static lg:z-auto lg:w-80 lg:shrink-0 lg:translate-x-0 ${
          abierto ? 'translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-borde px-4">
          <h2 className="flex-1 font-semibold">Filtros</h2>
          <button type="button" className="boton" onClick={limpiar}>
            Limpiar filtros
          </button>
          <button
            ref={botonCerrar}
            type="button"
            className="boton px-2 lg:hidden"
            onClick={cerrar}
            aria-label="Cerrar filtros"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4">
          <section aria-label="Vía" className="space-y-3">
            <div>
              <CampoSeleccion
                id="filtro-via"
                etiqueta="Código de vía"
                valor={filtros.codigoVia}
                opciones={opcionesVia}
                onCambiar={(valor) => actualizar('codigoVia', valor)}
              />
              <p className="mt-1 text-xs text-tinta-tenue">
                Elija una vía para ver sus tramos, obras y contratos. Las listas solo muestran
                opciones con resultados según los demás filtros.
              </p>
            </div>
            {resumenVia && <FichaViaSeleccionada resumen={resumenVia} />}
            <div>
              <label htmlFor="filtro-obra" className="etiqueta">
                Nombre de obra
              </label>
              <div className="relative">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-tinta-tenue"
                />
                <input
                  id="filtro-obra"
                  type="text"
                  className="campo px-8"
                  placeholder="Ej.: puente, bacheo, Pelileo"
                  value={filtros.obra}
                  onChange={(e) => actualizar('obra', e.target.value)}
                  aria-describedby="ayuda-obra"
                />
                {filtros.obra !== '' && (
                  <button
                    type="button"
                    onClick={() => actualizar('obra', '')}
                    aria-label="Borrar nombre de obra"
                    className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-tinta-tenue hover:bg-hundido hover:text-tinta"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p id="ayuda-obra" className="mt-1 text-xs text-tinta-tenue">
                Busca en el nombre y el código de la obra. No necesita datos del contrato.
              </p>
            </div>
            <div>
              <CampoSeleccion
                id="filtro-zona"
                etiqueta="Zona administrativa"
                valor={filtros.zona ?? ''}
                opciones={opcionesZona}
                onCambiar={(valor) => actualizar('zona', valor === '' ? null : valor)}
              />
              <p className="mt-1 text-xs text-tinta-tenue">
                {notaZona
                  ? `${notaZona}. Los tramos se agrupan por provincia.`
                  : 'Zonas de planificación, como las subsecretarías zonales del MTOP/MIT.'}
              </p>
            </div>
          </section>

          <details
            open={masFiltrosAbierto}
            onToggle={(e) => setMasFiltrosAbierto(e.currentTarget.open)}
            className="group border-t border-borde pt-4"
          >
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-tinta hover:text-acento [&::-webkit-details-marker]:hidden">
              <ChevronRight
                size={16}
                aria-hidden="true"
                className="transition-transform group-open:rotate-90"
              />
              Más filtros (opcional)
            </summary>
            <div className="mt-4 space-y-6">
              <section aria-labelledby="titulo-tramo" className="space-y-4">
                <h3 id="titulo-tramo" className="titulo-seccion">
                  Tramo
                </h3>
                <div>
                  <label htmlFor="filtro-texto" className="etiqueta">
                    Buscar
                  </label>
                  <div className="relative">
                    <Search
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-tinta-tenue"
                    />
                    <input
                      id="filtro-texto"
                      type="text"
                      className="campo px-8"
                      placeholder="Ej.: Tiguino, E45A, constructora"
                      value={filtros.texto}
                      onChange={(e) => actualizar('texto', e.target.value)}
                      aria-describedby="ayuda-texto"
                    />
                    {filtros.texto !== '' && (
                      <button
                        type="button"
                        onClick={() => actualizar('texto', '')}
                        aria-label="Borrar búsqueda"
                        className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-tinta-tenue hover:bg-hundido hover:text-tinta"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p id="ayuda-texto" className="mt-1 text-xs text-tinta-tenue">
                    Busca en el nombre del tramo, el contratista y el código de contrato.
                  </p>
                </div>
                <FiltroProvincias
                  provincias={sincronizadas.provincias}
                  seleccionadas={filtros.provincias}
                  onAlternar={alternarProvincia}
                />
                <RangoLongitud
                  minimo={filtros.longitudMin}
                  maximo={filtros.longitudMax}
                  sugerenciaMaximo={opciones.longitudMaximaKm}
                  onCambiarMinimo={(valor) => actualizar('longitudMin', valor)}
                  onCambiarMaximo={(valor) => actualizar('longitudMax', valor)}
                />
              </section>

              <section aria-labelledby="titulo-obras" className="space-y-4">
                <div>
                  <h3 id="titulo-obras" className="titulo-seccion">
                    Obras y contratos
                  </h3>
                  <p className="mt-1 text-xs text-tinta-tenue">
                    Puentes, mantenimiento y rehabilitación registrados en cada tramo. Año, tipo,
                    código y enlace deben cumplirse en una misma obra.
                  </p>
                </div>
                <GrupoOpciones
                  nombre="filtro-obras"
                  leyenda="Obras"
                  valor={filtros.obras}
                  opciones={OPCIONES_OBRAS}
                  onCambiar={(valor) => actualizar('obras', valor)}
                />
                <GrupoOpciones
                  nombre="filtro-codigo"
                  leyenda="Código de contrato (SERCOP)"
                  valor={filtros.codigoContrato}
                  opciones={OPCIONES_CODIGO}
                  onCambiar={(valor) => actualizar('codigoContrato', valor)}
                />
                <GrupoOpciones
                  nombre="filtro-enlace"
                  leyenda="Enlace de respaldo"
                  valor={filtros.enlace}
                  opciones={OPCIONES_ENLACE}
                  onCambiar={(valor) => actualizar('enlace', valor)}
                />
                <CampoSeleccion
                  id="filtro-anio"
                  etiqueta="Año de la obra"
                  valor={filtros.anio === null ? '' : String(filtros.anio)}
                  opciones={[
                    { valor: '', texto: 'Todos' },
                    ...opcionesObra.anios.map((anio) => ({
                      valor: String(anio),
                      texto: String(anio),
                    })),
                  ]}
                  onCambiar={(valor) => actualizar('anio', valor === '' ? null : Number(valor))}
                />
                <CampoSeleccion
                  id="filtro-tipo"
                  etiqueta="Tipo de obra"
                  valor={filtros.tipo ?? ''}
                  opciones={[
                    { valor: '', texto: 'Todos' },
                    ...opcionesObra.tipos.map((tipo) => ({ valor: tipo, texto: tipo })),
                  ]}
                  onCambiar={(valor) =>
                    actualizar('tipo', TIPOS_OBRA.find((tipo) => tipo === valor) ?? null)
                  }
                />
              </section>
            </div>
          </details>
        </div>
      </aside>
    </>
  );
}
