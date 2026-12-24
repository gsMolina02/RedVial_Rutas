import { divIcon, layerGroup, marker } from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { crearFichaObra } from '../../lib/fichaRuta';
import { textoOSinInfo } from '../../lib/formato';
import { obrasUbicadas } from '../../lib/ruta';
import type { Obra, Ruta } from '../../types/rutas';

/** Etiqueta flotante del marcador, armada con textContent. */
function crearEtiqueta(obra: Obra): HTMLElement {
  const contenedor = document.createElement('div');
  const nombre = document.createElement('strong');
  nombre.textContent = textoOSinInfo(obra.nombre);
  const ayuda = document.createElement('div');
  ayuda.textContent =
    obra.tipo === 'PUENTE' ? 'Puente. Clic para ver la ficha' : 'Clic para ver la ficha';
  ayuda.style.opacity = '0.75';
  contenedor.append(nombre, ayuda);
  return contenedor;
}

/**
 * Marcadores de las obras que tienen coordenadas (por ejemplo, puentes del catálogo).
 * Los puentes se dibujan como cuadrados y las demás obras como círculos, para distinguirlos
 * por la forma y no solo por el color.
 */
export function CapaObras({ rutas }: { rutas: Ruta[] }) {
  const mapa = useMap();
  useEffect(() => {
    const grupo = layerGroup();
    for (const { obra, ruta } of obrasUbicadas(rutas)) {
      if (!obra.coordenada) continue;
      const esPuente = obra.tipo === 'PUENTE';
      const icono = divIcon({
        className: esPuente ? 'marcador-obra marcador-puente' : 'marcador-obra',
        iconSize: [14, 14],
        html: '',
      });
      const marcador = marker([obra.coordenada.lat, obra.coordenada.lng], {
        icon: icono,
        keyboard: true,
        alt: esPuente ? 'Puente' : 'Obra',
        riseOnHover: true,
      });
      marcador.bindTooltip(() => crearEtiqueta(obra), { direction: 'top', offset: [0, -8] });
      marcador.bindPopup(() => crearFichaObra(obra, ruta), { maxWidth: 380 });
      grupo.addLayer(marcador);
    }
    grupo.addTo(mapa);
    return () => {
      grupo.remove();
    };
  }, [mapa, rutas]);
  return null;
}
