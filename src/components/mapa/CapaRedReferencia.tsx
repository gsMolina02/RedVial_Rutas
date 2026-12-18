import type { Polyline as LineaLeaflet } from 'leaflet';
import { memo, useEffect, useMemo, useRef } from 'react';
import { Polyline, useMap } from 'react-leaflet';
import { estiloBordeRedReferencia, estiloRedReferencia } from '../../lib/estilos';
import { crearFichaVia } from '../../lib/fichaVia';
import type { IdMapaBase } from '../../lib/mapasBase';
import { useFiltrosStore } from '../../store/filtrosStore';
import { useVistaStore } from '../../store/vistaStore';
import type { RedReferencia, ViaReferencia } from '../../types/redReferencia';
import type { Ruta } from '../../types/rutas';

const ATRIBUCION_RED =
  'Red vial: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">&copy; OpenStreetMap contributors</a>';

interface PropsVia {
  mapaBase: IdMapaBase;
  via: ViaReferencia;
  resaltada: boolean;
  atenuada: boolean;
  tramosConCodigo: number;
}

function crearEtiqueta(codigo: string): HTMLElement {
  const etiqueta = document.createElement('div');
  const nombre = document.createElement('strong');
  nombre.textContent = `Vía ${codigo}`;
  const ayuda = document.createElement('div');
  ayuda.textContent = 'Red vial estatal (OpenStreetMap)';
  ayuda.style.opacity = '0.75';
  etiqueta.append(nombre, ayuda);
  return etiqueta;
}

/** Una vía de la red de referencia. Siempre queda debajo de los tramos con obras. */
const CapaVia = memo(function CapaVia({
  via,
  mapaBase,
  resaltada,
  atenuada,
  tramosConCodigo,
}: PropsVia) {
  const linea = useRef<LineaLeaflet>(null);
  const actualizar = useFiltrosStore((s) => s.actualizar);
  const posiciones = useMemo(
    () => via.lineas.map((tramo) => tramo.map((p): [number, number] => [p.lat, p.lng])),
    [via],
  );
  const borde = useRef<LineaLeaflet>(null);
  const estilo = useMemo(
    () => estiloRedReferencia(mapaBase, resaltada, atenuada),
    [mapaBase, resaltada, atenuada],
  );
  const estiloBorde = useMemo(
    () => estiloBordeRedReferencia(resaltada, atenuada),
    [resaltada, atenuada],
  );
  const conBorde = mapaBase === 'satelite';

  useEffect(() => {
    const capa = linea.current;
    if (!capa) return;
    // La red queda bajo los tramos con obras; su borde, debajo de la propia línea.
    capa.bringToBack();
    borde.current?.bringToBack();
    capa.bindTooltip(() => crearEtiqueta(via.codigo), {
      sticky: true,
      direction: 'top',
      opacity: 1,
    });
    capa.bindPopup(
      () =>
        crearFichaVia(via, tramosConCodigo, () => {
          actualizar('codigoVia', via.codigo);
          capa.closePopup();
        }),
      { maxWidth: 320 },
    );
    return () => {
      capa.unbindTooltip();
      capa.unbindPopup();
    };
  }, [via, tramosConCodigo, actualizar]);

  // Al pasar a satélite se agrega el borde: debe quedar debajo de la línea.
  useEffect(() => {
    borde.current?.bringToBack();
  }, [conBorde]);

  useEffect(() => {
    if (resaltada) linea.current?.bringToFront();
    else linea.current?.bringToBack();
  }, [resaltada]);

  return (
    <>
      {conBorde && (
        <Polyline
          ref={borde}
          positions={posiciones}
          pathOptions={estiloBorde}
          interactive={false}
        />
      )}
      <Polyline ref={linea} positions={posiciones} pathOptions={estilo} />
    </>
  );
});

/** Añade la atribución de OpenStreetMap mientras la capa está visible (también sobre el satélite). */
function AtribucionRed() {
  const mapa = useMap();
  useEffect(() => {
    mapa.attributionControl.addAttribution(ATRIBUCION_RED);
    return () => {
      mapa.attributionControl.removeAttribution(ATRIBUCION_RED);
    };
  }, [mapa]);
  return null;
}

interface Props {
  red: RedReferencia;
  /** Todos los tramos cargados de rutas.json, para contar cuántos tienen cada código. */
  rutas: Ruta[];
}

/** Red vial estatal completa según OpenStreetMap, como contexto bajo los tramos con obras. */
export function CapaRedReferencia({ red, rutas }: Props) {
  const codigoFiltrado = useFiltrosStore((s) => s.filtros.codigoVia.toUpperCase());
  const mapaBase = useVistaStore((s) => s.mapaBase);
  const tramosPorCodigo = useMemo(() => {
    const conteo = new Map<string, number>();
    for (const ruta of rutas) {
      const codigo = ruta.codigo_via?.toUpperCase();
      if (codigo) conteo.set(codigo, (conteo.get(codigo) ?? 0) + 1);
    }
    return conteo;
  }, [rutas]);
  const hayFiltroDeVia = red.vias.some((via) => via.codigo === codigoFiltrado);

  return (
    <>
      <AtribucionRed />
      {red.vias.map((via) => (
        <CapaVia
          key={via.codigo}
          via={via}
          mapaBase={mapaBase}
          resaltada={via.codigo === codigoFiltrado}
          atenuada={hayFiltroDeVia && via.codigo !== codigoFiltrado}
          tramosConCodigo={tramosPorCodigo.get(via.codigo) ?? 0}
        />
      ))}
    </>
  );
}
