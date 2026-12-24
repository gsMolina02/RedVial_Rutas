import { latLngBounds, type LatLngBounds, type Polyline as LineaLeaflet } from 'leaflet';
import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet';
import { MAPAS_BASE } from '../../lib/mapasBase';
import { lineasDeRuta, tieneUbicacion } from '../../lib/ruta';
import { COLORES } from '../../lib/tokens';
import { useFiltrosStore } from '../../store/filtrosStore';
import { useVistaStore } from '../../store/vistaStore';
import type { RedReferencia } from '../../types/redReferencia';
import type { Coordenada, Ruta, Trazado } from '../../types/rutas';
import { CapaObras } from './CapaObras';
import { CapaRedReferencia } from './CapaRedReferencia';
import { CapaRuta } from './CapaRuta';

/** Vista inicial: Ecuador continental. */
const CENTRO_ECUADOR: [number, number] = [-1.45, -78.4];
const ZOOM_INICIAL = 7;

const PREFIJO_ATRIBUCION =
  '<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>';

const ESTILO_LINEA_CERCANA = { color: COLORES.tinta.DEFAULT, weight: 2, dashArray: '2 6' };
// Camino por carretera: borde claro y línea oscura para leerse sobre calles y satélite.
const ESTILO_CAMINO_BORDE = { color: COLORES.superficie, weight: 9, opacity: 0.95 };
const ESTILO_CAMINO = { color: COLORES.tinta.DEFAULT, weight: 5 };
const ESTILO_POSICION = {
  color: COLORES.superficie,
  weight: 2,
  fillColor: COLORES.acento.DEFAULT,
  fillOpacity: 1,
};

const SIN_LINEAS: Coordenada[][] = [];

type Registro = MutableRefObject<Map<string, LineaLeaflet>>;

/** El contenedor del mapa está oculto (por ejemplo, en móvil con la lista a la vista). */
function mapaOculto(contenedor: HTMLElement): boolean {
  return contenedor.clientWidth === 0 || contenedor.clientHeight === 0;
}

/** Etiqueta accesible del contenedor y prefijo de atribución sin imágenes. */
function ConfiguracionMapa() {
  const mapa = useMap();
  useEffect(() => {
    const contenedor = mapa.getContainer();
    contenedor.setAttribute(
      'aria-label',
      'Mapa de rutas. La lista de resultados permite recorrer las mismas rutas con el teclado.',
    );
    contenedor.setAttribute('aria-roledescription', 'mapa');
    mapa.attributionControl.setPrefix(PREFIJO_ATRIBUCION);
  }, [mapa]);
  return null;
}

function calcularLimites(rutas: Ruta[], lineasExtra: Coordenada[][]): LatLngBounds | null {
  const puntos = [
    ...rutas.flatMap((ruta) => (lineasDeRuta(ruta) ?? []).flat()),
    ...lineasExtra.flat(),
  ];
  if (puntos.length === 0) return null;
  return latLngBounds(puntos.map((p): [number, number] => [p.lat, p.lng]));
}

/**
 * Ajusta la vista (fitBounds) a las rutas visibles, y a la vía elegida en el filtro
 * "Código de vía" si está en la red de referencia, cada vez que cambian los filtros.
 * Si el mapa está oculto, el ajuste se aplica cuando vuelve a tener tamaño.
 */
function AjusteVista({ rutas, lineasExtra }: { rutas: Ruta[]; lineasExtra: Coordenada[][] }) {
  const mapa = useMap();
  const limites = useMemo(() => calcularLimites(rutas, lineasExtra), [rutas, lineasExtra]);

  useEffect(() => {
    const contenedor = mapa.getContainer();
    const ajustar = () => {
      mapa.invalidateSize({ animate: false });
      if (limites) mapa.fitBounds(limites, { padding: [32, 32], maxZoom: 12, animate: false });
      else mapa.setView(CENTRO_ECUADOR, ZOOM_INICIAL, { animate: false });
    };
    let pendiente = mapaOculto(contenedor);
    if (!pendiente) ajustar();

    const observador = new ResizeObserver(() => {
      if (mapaOculto(contenedor)) return;
      if (pendiente) {
        pendiente = false;
        ajustar();
      } else {
        mapa.invalidateSize({ animate: false });
      }
    });
    observador.observe(contenedor);
    return () => observador.disconnect();
  }, [mapa, limites]);
  return null;
}

/** Al elegir una ruta en la lista, ajusta el mapa a ella y abre su ventana. */
function EnfoqueSeleccion({ registro }: { registro: Registro }) {
  const mapa = useMap();
  const seleccion = useVistaStore((s) => s.seleccion);
  useEffect(() => {
    if (!seleccion?.enfocarMapa || mapaOculto(mapa.getContainer())) return;
    const capa = registro.current.get(seleccion.id);
    if (!capa) return;
    mapa.invalidateSize({ animate: false });
    mapa.fitBounds(capa.getBounds(), { padding: [48, 48], maxZoom: 14, animate: false });
    capa.openPopup();
  }, [mapa, registro, seleccion]);
  return null;
}

/**
 * Posición del usuario y línea recta hasta el punto más próximo de la ruta más cercana,
 * o el camino por carretera si el usuario lo pidió.
 */
function CapaUbicacion() {
  const mapa = useMap();
  const cercana = useVistaStore((s) => s.cercana);
  const camino = useVistaStore((s) => s.camino);
  useEffect(() => {
    if (!camino || mapaOculto(mapa.getContainer())) return;
    const limites = latLngBounds(camino.linea.map((p) => [p.lat, p.lng] as [number, number]));
    mapa.fitBounds(limites.pad(0.15), { maxZoom: 15, animate: false });
  }, [mapa, camino]);
  useEffect(() => {
    if (!cercana || mapaOculto(mapa.getContainer())) return;
    const limites = latLngBounds([
      [cercana.posicion.lat, cercana.posicion.lng],
      [cercana.punto.lat, cercana.punto.lng],
    ]);
    mapa.fitBounds(limites.pad(0.4), { maxZoom: 15, animate: false });
  }, [mapa, cercana]);

  if (!cercana) return null;
  const posicion: [number, number] = [cercana.posicion.lat, cercana.posicion.lng];
  return (
    <>
      {camino ? (
        <>
          <Polyline
            positions={camino.linea.map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={ESTILO_CAMINO_BORDE}
            interactive={false}
          />
          <Polyline
            positions={camino.linea.map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={ESTILO_CAMINO}
            interactive={false}
          />
        </>
      ) : (
        <Polyline
          positions={[posicion, [cercana.punto.lat, cercana.punto.lng]]}
          pathOptions={ESTILO_LINEA_CERCANA}
          interactive={false}
        />
      )}
      <CircleMarker
        center={posicion}
        radius={7}
        pathOptions={ESTILO_POSICION}
        interactive={false}
      />
    </>
  );
}

interface Props {
  rutas: Ruta[];
  /** Todos los tramos de rutas.json (no solo los visibles). */
  todasLasRutas: Ruta[];
  trazados: Record<string, Trazado>;
  red: RedReferencia | null;
}

/** Mapa de las rutas visibles. Usa canvas para dibujar cientos de líneas con fluidez. */
export function MapaRutas({ rutas, todasLasRutas, trazados, red }: Props) {
  const registro = useRef(new Map<string, LineaLeaflet>());
  const registrar = useCallback((id: string, capa: LineaLeaflet | null) => {
    if (capa) registro.current.set(id, capa);
    else registro.current.delete(id);
  }, []);
  const idSeleccionada = useVistaStore((s) => s.seleccion?.id);
  const idCercana = useVistaStore((s) => s.cercana?.rutaId);
  const ubicadas = useMemo(() => rutas.filter(tieneUbicacion), [rutas]);
  const mapaBase = MAPAS_BASE[useVistaStore((s) => s.mapaBase)];
  const mostrarRed = useVistaStore((s) => s.mostrarRed);
  const codigoVia = useFiltrosStore((s) => s.filtros.codigoVia.toUpperCase());
  const lineasVia = useMemo(
    () => red?.vias.find((via) => via.codigo === codigoVia)?.lineas ?? SIN_LINEAS,
    [red, codigoVia],
  );

  return (
    <MapContainer
      center={CENTRO_ECUADOR}
      zoom={ZOOM_INICIAL}
      preferCanvas
      className="isolate h-full w-full bg-hundido"
    >
      {mapaBase.capas.map((capa) => (
        <TileLayer
          key={capa.url}
          url={capa.url}
          attribution={capa.atribucion}
          maxNativeZoom={capa.maxNativeZoom}
          maxZoom={19}
        />
      ))}
      <ConfiguracionMapa />
      <AjusteVista rutas={ubicadas} lineasExtra={lineasVia} />
      {red && mostrarRed && <CapaRedReferencia red={red} rutas={todasLasRutas} />}
      {ubicadas.map((ruta) => (
        <CapaRuta
          key={ruta.id}
          ruta={ruta}
          trazado={trazados[ruta.id]}
          resaltada={ruta.id === idSeleccionada || ruta.id === idCercana}
          registrar={registrar}
        />
      ))}
      <EnfoqueSeleccion registro={registro} />
      <CapaObras rutas={rutas} />
      <CapaUbicacion />
    </MapContainer>
  );
}
