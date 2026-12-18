import type { Coordenada } from '../types/rutas';

/** Distancia perpendicular de P al segmento AB en grados (plano lng/lat). */
function distanciaPerpendicular(p: Coordenada, a: Coordenada, b: Coordenada): number {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const largo2 = dx * dx + dy * dy;
  if (largo2 === 0) return Math.hypot(p.lng - a.lng, p.lat - a.lat);
  const t = Math.max(0, Math.min(1, ((p.lng - a.lng) * dx + (p.lat - a.lat) * dy) / largo2));
  return Math.hypot(p.lng - (a.lng + t * dx), p.lat - (a.lat + t * dy));
}

/**
 * Simplificación Ramer-Douglas-Peucker (iterativa). Reduce el tamaño de las geometrías
 * de OSRM antes de guardarlas en localStorage, cuyo espacio es limitado (unos 5 MB).
 */
export function simplificarLinea(puntos: Coordenada[], tolerancia: number): Coordenada[] {
  if (puntos.length <= 2) return puntos.slice();
  const conservar = new Uint8Array(puntos.length);
  conservar[0] = 1;
  conservar[puntos.length - 1] = 1;
  const pendientes: Array<[number, number]> = [[0, puntos.length - 1]];

  while (pendientes.length > 0) {
    const tramo = pendientes.pop();
    if (!tramo) break;
    const [inicio, fin] = tramo;
    let maximo = 0;
    let indice = -1;
    for (let i = inicio + 1; i < fin; i += 1) {
      const distancia = distanciaPerpendicular(puntos[i], puntos[inicio], puntos[fin]);
      if (distancia > maximo) {
        maximo = distancia;
        indice = i;
      }
    }
    if (indice !== -1 && maximo > tolerancia) {
      conservar[indice] = 1;
      pendientes.push([inicio, indice], [indice, fin]);
    }
  }
  return puntos.filter((_, i) => conservar[i] === 1);
}
