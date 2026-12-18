import type { LeafletMouseEvent, Polyline as LineaLeaflet } from 'leaflet';
import { memo, useEffect, useMemo, useRef } from 'react';
import { CircleMarker, Polyline } from 'react-leaflet';
import { estiloBorde, estiloExtremo, estiloLinea } from '../../lib/estilos';
import { crearFichaRuta } from '../../lib/fichaRuta';
import { textoOSinInfo } from '../../lib/formato';
import { estadoRuta, puntosDeRuta } from '../../lib/ruta';
import { trazadoInicial } from '../../lib/trazarRuta';
import { useVistaStore } from '../../store/vistaStore';
import type { Ruta, Trazado } from '../../types/rutas';

/** Respaldo para el tipo; CapaRuta solo se usa con rutas que tienen ubicación. */
const SIN_TRAZADO: Trazado = {
  fuente: 'pendiente',
  lineas: [],
  distanciaOsrmKm: null,
  revisar: false,
};

export type RegistrarCapa = (id: string, capa: LineaLeaflet | null) => void;

interface Props {
  ruta: Ruta;
  /** Trazado de OSRM o aproximado; undefined mientras está en cola. */
  trazado: Trazado | undefined;
  resaltada: boolean;
  registrar: RegistrarCapa;
}

/** Contenido de la etiqueta flotante, armado con textContent. */
function crearEtiquetaFlotante(ruta: Ruta): HTMLElement {
  const contenedor = document.createElement('div');
  const nombre = document.createElement('strong');
  nombre.textContent = textoOSinInfo(ruta.nombre);
  const ayuda = document.createElement('div');
  ayuda.textContent = 'Clic para ver obras y contratos';
  ayuda.style.opacity = '0.75';
  contenedor.append(nombre, ayuda);
  return contenedor;
}

/** Línea de una ruta (con borde blanco), círculos de origen y destino y ventana con su ficha. */
function CapaRutaBase({ ruta, trazado, resaltada, registrar }: Props) {
  const linea = useRef<LineaLeaflet>(null);
  const seleccionar = useVistaStore((s) => s.seleccionar);
  const estado = estadoRuta(ruta);

  const puntos = useMemo(() => puntosDeRuta(ruta) ?? [], [ruta]);
  const inicial = useMemo(() => trazadoInicial(ruta), [ruta]);
  const vigente = trazado ?? inicial ?? SIN_TRAZADO;
  const posiciones = useMemo(
    () => vigente.lineas.map((l) => l.map((c): [number, number] => [c.lat, c.lng])),
    [vigente],
  );
  const estilo = useMemo(
    () => estiloLinea(estado, vigente.fuente, resaltada),
    [estado, vigente.fuente, resaltada],
  );
  const borde = useMemo(() => estiloBorde(estado, resaltada), [estado, resaltada]);
  const manejadores = useMemo(
    () => ({ click: () => seleccionar(ruta.id, false) }),
    [seleccionar, ruta.id],
  );
  const manejadoresExtremo = useMemo(
    () => ({
      click: (evento: LeafletMouseEvent) => linea.current?.openPopup(evento.latlng),
    }),
    [],
  );

  // La ventana se arma al abrirse, con los datos más recientes.
  const actual = useRef({ ruta, trazado: vigente });
  useEffect(() => {
    actual.current = { ruta, trazado: vigente };
  }, [ruta, vigente]);

  useEffect(() => {
    const capa = linea.current;
    if (!capa) return;
    capa.bindPopup(() => crearFichaRuta(actual.current.ruta, actual.current.trazado), {
      maxWidth: 380,
      autoPanPadding: [24, 24],
    });
    capa.bindTooltip(() => crearEtiquetaFlotante(actual.current.ruta), {
      sticky: true,
      direction: 'top',
      offset: [0, -8],
      opacity: 1,
    });
    registrar(ruta.id, capa);
    return () => {
      capa.unbindPopup();
      capa.unbindTooltip();
      registrar(ruta.id, null);
    };
  }, [ruta.id, registrar]);

  useEffect(() => {
    if (resaltada) linea.current?.bringToFront();
  }, [resaltada]);

  const origen = puntos[0];
  const destino = puntos[puntos.length - 1];

  return (
    <>
      <Polyline positions={posiciones} pathOptions={borde} interactive={false} />
      <Polyline
        ref={linea}
        positions={posiciones}
        pathOptions={estilo}
        eventHandlers={manejadores}
      />
      {origen && destino && (
        <>
          <CircleMarker
            center={[origen.lat, origen.lng]}
            radius={5}
            pathOptions={estiloExtremo(estado, true)}
            eventHandlers={manejadoresExtremo}
          />
          <CircleMarker
            center={[destino.lat, destino.lng]}
            radius={5}
            pathOptions={estiloExtremo(estado, false)}
            eventHandlers={manejadoresExtremo}
          />
        </>
      )}
    </>
  );
}

export const CapaRuta = memo(CapaRutaBase);
