import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useRedReferencia } from '../hooks/useRedReferencia';
import { useTrazados } from '../hooks/useTrazados';
import { aplicarFiltros, recortarObras } from '../lib/aplicarFiltros';
import { integrarCatalogo, leerCatalogo } from '../lib/catalogo';
import { hayFiltrosActivos } from '../lib/filtrosActivos';
import { opcionesDeFiltro } from '../lib/opcionesFiltro';
import { calcularResumen } from '../lib/resumen';
import { catalogoEnUso, useCatalogoStore } from '../store/catalogoStore';
import { useFiltrosStore } from '../store/filtrosStore';
import { useVistaStore } from '../store/vistaStore';
import type { DatosRutas, Ruta } from '../types/rutas';
import { AvisoSinConexion } from './AvisoSinConexion';
import { Bienvenida } from './Bienvenida';
import { DialogoCatalogo } from './DialogoCatalogo';
import { FiltrosActivos } from './FiltrosActivos';
import { DetalleRuta } from './DetalleRuta';
import { BotonRutaCercana } from './mapa/BotonRutaCercana';
import { Leyenda } from './mapa/Leyenda';
import { MapaRutas } from './mapa/MapaRutas';
import { ProgresoOSRM } from './mapa/ProgresoOSRM';
import { SelectorMapaBase } from './mapa/SelectorMapaBase';
import { PanelFiltros } from './PanelFiltros';
import { Resumen } from './Resumen';
import { SelectorVistaMovil } from './SelectorVistaMovil';
import { SeparadorRedimensionable } from './SeparadorRedimensionable';
import { TablaRutas } from './TablaRutas';

const SIN_RUTAS: Ruta[] = [];

/** Disposición principal: filtros a la izquierda, mapa al centro y resultados abajo. */
export function VisorRutas({ datos }: { datos: DatosRutas }) {
  const filtros = useFiltrosStore((s) => s.filtros);
  const vistaMovil = useVistaStore((s) => s.vistaMovil);
  const [altoResultados, setAltoResultados] = useState(300);

  // Catálogo de obras: el importado en este navegador o el publicado con la página.
  const cargarPublicado = useCatalogoStore((s) => s.cargarPublicado);
  const publicado = useCatalogoStore((s) => s.publicado);
  const local = useCatalogoStore((s) => s.local);
  useEffect(() => {
    void cargarPublicado(`${import.meta.env.BASE_URL}catalogo-obras.json`);
  }, [cargarPublicado]);
  const { catalogo, origen } = catalogoEnUso({ publicado, local });
  const lectura = useMemo(() => (catalogo ? leerCatalogo(catalogo.filas) : null), [catalogo]);
  const integracion = useMemo(
    () => integrarCatalogo(datos.rutas, lectura?.obras ?? []),
    [datos.rutas, lectura],
  );
  const rutas = integracion.rutas;

  // Sin filtros no se muestra nada: los tramos aparecen cuando el usuario elige qué ver.
  const sinFiltros = !hayFiltrosActivos(filtros);
  const visibles = useMemo(
    () => (sinFiltros ? SIN_RUTAS : recortarObras(aplicarFiltros(rutas, filtros), filtros)),
    [sinFiltros, rutas, filtros],
  );
  const red = useRedReferencia();
  const opciones = useMemo(
    () =>
      opcionesDeFiltro(
        rutas,
        red?.vias.map((via) => via.codigo),
      ),
    [rutas, red],
  );
  const resumen = useMemo(() => calcularResumen(visibles, rutas.length), [visibles, rutas.length]);
  const { trazados, progreso } = useTrazados(visibles);

  return (
    <>
      <Resumen resumen={resumen} actualizado={datos.actualizado} fuente={datos.fuente} />
      <AvisoSinConexion />
      <Bienvenida />
      <DialogoCatalogo
        catalogo={catalogo}
        origen={origen}
        lectura={lectura}
        integracion={integracion}
      />
      <div className="flex min-h-0 flex-1">
        <PanelFiltros opciones={opciones} rutas={rutas} red={red} />
        <main className="flex min-w-0 flex-1 flex-col">
          <SelectorVistaMovil />
          <FiltrosActivos />
          <section
            aria-label="Mapa"
            className={`relative min-h-0 flex-1 ${vistaMovil === 'lista' ? 'hidden lg:block' : ''}`}
          >
            <MapaRutas rutas={visibles} todasLasRutas={rutas} trazados={trazados} red={red} />
            <ProgresoOSRM progreso={progreso} />
            <div className="absolute right-3 top-3 z-10 flex max-w-xs flex-col items-end gap-2">
              <SelectorMapaBase hayRed={red !== null} />
              <BotonRutaCercana rutas={visibles} trazados={trazados} />
            </div>
            <Leyenda rutas={visibles} hayRed={red !== null} />
          </section>
          <SeparadorRedimensionable alto={altoResultados} onCambiar={setAltoResultados} />
          <section
            aria-labelledby="titulo-resultados"
            style={{ '--alto-resultados': `${altoResultados}px` } as CSSProperties}
            className={`min-h-0 flex-1 flex-col bg-superficie lg:h-[var(--alto-resultados)] lg:flex-none lg:flex-row ${
              vistaMovil === 'mapa' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <TablaRutas
              rutas={visibles}
              todasLasRutas={rutas}
              totalRutas={rutas.length}
              sinFiltros={sinFiltros}
              trazados={trazados}
            />
            <DetalleRuta rutas={visibles} trazados={trazados} />
          </section>
        </main>
      </div>
    </>
  );
}
