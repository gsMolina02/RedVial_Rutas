import type { Coordenada } from '../types/rutas';

/** Radio medio de la Tierra (IUGG). */
const RADIO_TIERRA_KM = 6371.0088;

const enRadianes = (grados: number): number => (grados * Math.PI) / 180;

/** Distancia en línea recta sobre la esfera entre dos coordenadas, en km. */
export function haversineKm(a: Coordenada, b: Coordenada): number {
  const dLat = enRadianes(b.lat - a.lat);
  const dLng = enRadianes(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(enRadianes(a.lat)) * Math.cos(enRadianes(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Punto del segmento AB más próximo a P. Usa una proyección equirectangular local
 * centrada en P, suficiente a la escala de un tramo vial.
 */
export function puntoMasCercanoEnSegmento(p: Coordenada, a: Coordenada, b: Coordenada): Coordenada {
  const escala = Math.cos(enRadianes(p.lat));
  const ax = (a.lng - p.lng) * escala;
  const ay = a.lat - p.lat;
  const dx = (b.lng - a.lng) * escala;
  const dy = b.lat - a.lat;
  const largo2 = dx * dx + dy * dy;
  const t = largo2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / largo2));
  return { lat: a.lat + t * (b.lat - a.lat), lng: a.lng + t * (b.lng - a.lng) };
}

export interface PuntoMasProximo {
  distanciaKm: number;
  punto: Coordenada;
}

/** Distancia (haversine) desde P hasta el punto más próximo de una polilínea. */
export function distanciaAPolilinea(p: Coordenada, linea: Coordenada[]): PuntoMasProximo | null {
  if (linea.length === 0) return null;
  if (linea.length === 1) return { distanciaKm: haversineKm(p, linea[0]), punto: linea[0] };
  let mejor: PuntoMasProximo | null = null;
  for (let i = 1; i < linea.length; i += 1) {
    const punto = puntoMasCercanoEnSegmento(p, linea[i - 1], linea[i]);
    const distanciaKm = haversineKm(p, punto);
    if (mejor === null || distanciaKm < mejor.distanciaKm) mejor = { distanciaKm, punto };
  }
  return mejor;
}
