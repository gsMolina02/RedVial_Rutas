import type { ViaReferencia } from '../types/redReferencia';
import { formatearNumero } from './formato';

/**
 * Ventana de una vía de la red de referencia, armada con nodos DOM y textContent.
 * Incluye un botón que filtra los tramos del MIT por ese código de vía.
 */
export function crearFichaVia(
  via: ViaReferencia,
  tramosConCodigo: number,
  alFiltrar: () => void,
): HTMLElement {
  const ficha = document.createElement('article');
  ficha.className = 'ficha';

  const titulo = document.createElement('h3');
  titulo.className = 'ficha-titulo';
  titulo.textContent = `Vía ${via.codigo}`;

  const origen = document.createElement('p');
  origen.className = 'ficha-vacia';
  origen.textContent = 'Red vial estatal según OpenStreetMap.';

  const datos = document.createElement('dl');
  datos.className = 'ficha-datos';
  const pares: Array<[string, string]> = [
    ['Longitud aproximada', `${formatearNumero(via.longitudKm, 1)} km`],
    ['Tramos con obras cargados', String(tramosConCodigo)],
  ];
  for (const [termino, valor] of pares) {
    const dt = document.createElement('dt');
    dt.textContent = termino;
    const dd = document.createElement('dd');
    dd.textContent = valor;
    datos.append(dt, dd);
  }

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton mt-3';
  boton.textContent = `Ver solo la vía ${via.codigo}`;
  boton.addEventListener('click', alFiltrar);

  ficha.append(titulo, origen, datos, boton);
  return ficha;
}
