import type { EstadoCruce, EstadoRuta, EvaluacionVial, Obra, Ruta, Trazado } from '../types/rutas';
import { enlaceSeguro } from './enlaces';
import {
  SIN_INFORMACION,
  formatearKm,
  formatearMonto,
  formatearNumero,
  textoOSinInfo,
} from './formato';
import { ETIQUETA_ESTADO, estadoRuta } from './ruta';
import { COLORES } from './tokens';

/*
 * Ficha de una ruta construida con nodos DOM y textContent (nunca innerHTML),
 * de modo que ningún texto de rutas.json se interpreta como HTML.
 * Se usa en las ventanas de Leaflet y en el panel de detalle de la lista.
 */

function crear<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function listaDatos(pares: Array<[string, string | Node]>): HTMLDListElement {
  const lista = crear('dl', 'ficha-datos');
  for (const [termino, valor] of pares) {
    const definicion = crear('dd');
    if (typeof valor === 'string') definicion.textContent = valor;
    else definicion.append(valor);
    lista.append(crear('dt', undefined, termino), definicion);
  }
  return lista;
}

/** Enlace de respaldo: solo https, en pestaña nueva y sin acceso a window.opener. */
function nodoEnlace(link: string | null): string | Node {
  if (!link) return 'Sin enlace';
  const url = enlaceSeguro(link);
  if (!url) return 'Enlace no aceptado (solo se admiten enlaces https)';
  const enlace = crear('a', undefined, 'Abrir enlace de respaldo');
  enlace.href = url;
  enlace.target = '_blank';
  enlace.rel = 'noopener noreferrer';
  enlace.title = url;
  enlace.append(crear('span', 'sr-only', ' (se abre en una pestaña nueva)'));
  return enlace;
}

/** Estado de la vía con su muestra de color, para no depender solo del color. */
function nodoEstado(estado: EstadoRuta): HTMLElement {
  const contenedor = crear('span', 'ficha-estado');
  const muestra = crear('span', 'ficha-estado-muestra');
  muestra.setAttribute('aria-hidden', 'true');
  muestra.style.backgroundColor = COLORES.estado[estado];
  contenedor.append(muestra, document.createTextNode(ETIQUETA_ESTADO[estado]));
  return contenedor;
}

function nodoEvaluacion(evaluacion: EvaluacionVial): HTMLLIElement {
  const elemento = crear('li', 'ficha-obra');
  elemento.append(crear('p', 'ficha-obra-nombre', evaluacion.segmento));
  const pares: Array<[string, string | Node]> = [['Estado', nodoEstado(evaluacion.estado)]];
  if (evaluacion.codigo_via) pares.push(['Código de vía', evaluacion.codigo_via]);
  pares.push(['Longitud', formatearKm(evaluacion.longitud_km)]);
  if (evaluacion.clasificacion) pares.push(['Clasificación', evaluacion.clasificacion]);
  if (evaluacion.tipo_calzada) pares.push(['Calzada', evaluacion.tipo_calzada]);
  if (evaluacion.carriles !== null) pares.push(['Carriles', String(evaluacion.carriles)]);
  if (evaluacion.ancho_m !== null)
    pares.push(['Ancho de calzada', `${formatearNumero(evaluacion.ancho_m, 1)} m`]);
  if (evaluacion.codigo_obra) pares.push(['Código de obra', evaluacion.codigo_obra]);
  elemento.append(listaDatos(pares));
  return elemento;
}

function describirTrazado(trazado: Trazado | null): string {
  if (!trazado) return 'Sin ubicación';
  if (trazado.fuente === 'pendiente') return 'Trazado por calles en proceso';
  if (trazado.fuente === 'aproximado') return 'Trazado aproximado (sin OSRM)';
  if (trazado.fuente === 'osm') return 'Recorrido de OpenStreetMap';
  return `Por calles (OSRM): ${formatearKm(trazado.distanciaOsrmKm)}`;
}

function avisoRevision(ruta: Ruta, trazado: Trazado): HTMLElement | null {
  if (!trazado.revisar || trazado.distanciaOsrmKm === null || ruta.longitud_km === null)
    return null;
  const diferencia =
    (Math.abs(trazado.distanciaOsrmKm - ruta.longitud_km) / ruta.longitud_km) * 100;
  const aviso = crear('div', 'ficha-aviso');
  aviso.append(
    crear('strong', undefined, 'Revisar trazado. '),
    document.createTextNode(
      `OSRM: ${formatearKm(trazado.distanciaOsrmKm)}; longitud oficial: ${formatearKm(ruta.longitud_km)} ` +
        `(diferencia de ${formatearNumero(diferencia, 0)} %). OSRM no conoce los códigos de vía y pudo elegir otra carretera.`,
    ),
  );
  return aviso;
}

/** Explicación del nivel de coincidencia entre la obra y el tramo. */
const TEXTO_CRUCE: Record<EstadoCruce, string> = {
  VERIFICADO: 'Verificada: asociación revisada manualmente',
  ALTA: 'Alta: el proceso menciona el código de vía y es de esta provincia',
  MEDIA: 'Media',
  REVISAR: 'Revisar: coincidencia solo por el nombre de la vía',
  SIN_CODIGO: 'Sin código de contrato',
};

const TEXTO_FUENTE: Record<NonNullable<Obra['fuente']>, string> = {
  SERCOP: 'Contrato del SERCOP',
  CATALOGO: 'Catálogo de obras',
};

function textoFuente(obra: Obra): string {
  if (!obra.fuente) return SIN_INFORMACION;
  // Obra del catálogo unida a un contrato del SERCOP (mismo código de contrato).
  if (obra.fuente === 'CATALOGO' && obra.estado_cruce !== null) {
    return 'Catálogo de obras y contrato del SERCOP';
  }
  return TEXTO_FUENTE[obra.fuente];
}

function datosObra(obra: Obra): Array<[string, string | Node]> {
  const pares: Array<[string, string | Node]> = [];
  if (obra.codigo_obra || obra.fuente === 'CATALOGO') {
    pares.push(['Código de obra', textoOSinInfo(obra.codigo_obra)]);
  }
  pares.push(
    ['Fuente', textoFuente(obra)],
    ['Año', obra.anio === null ? SIN_INFORMACION : String(obra.anio)],
    ['Tipo', textoOSinInfo(obra.tipo)],
  );
  if (obra.fuente === 'CATALOGO' || obra.estado_vial) {
    pares.push(['Estado de la vía', nodoEstado(obra.estado_vial ?? 'sin-verificar')]);
  }
  if (obra.zona) pares.push(['Zona', obra.zona]);
  if (obra.longitud_km !== null) pares.push(['Longitud de la obra', formatearKm(obra.longitud_km)]);
  if (obra.coordenada) {
    pares.push([
      'Ubicación',
      `${formatearNumero(obra.coordenada.lat, 5)}, ${formatearNumero(obra.coordenada.lng, 5)}`,
    ]);
  }
  pares.push(
    ['Estado', textoOSinInfo(obra.estado_obra)],
    ['Monto', formatearMonto(obra.monto_contrato)],
    ['Contratista', textoOSinInfo(obra.contratista)],
    ['Código de contrato', textoOSinInfo(obra.codigo_contrato)],
  );
  if (obra.estado_cruce) pares.push(['Coincidencia', TEXTO_CRUCE[obra.estado_cruce]]);
  pares.push(['Respaldo', nodoEnlace(obra.link)]);
  return pares;
}

function nodoObra(obra: Obra): HTMLLIElement {
  const elemento = crear('li', 'ficha-obra');
  elemento.append(crear('p', 'ficha-obra-nombre', textoOSinInfo(obra.nombre)));
  if (obra.descripcion) elemento.append(crear('p', 'ficha-obra-descripcion', obra.descripcion));
  elemento.append(listaDatos(datosObra(obra)));
  return elemento;
}

/** Ficha de una obra con ubicación propia (marcador en el mapa), con el tramo al que pertenece. */
export function crearFichaObra(obra: Obra, ruta: Ruta): HTMLElement {
  const ficha = crear('article', 'ficha');
  ficha.append(
    crear('h3', 'ficha-titulo', textoOSinInfo(obra.nombre)),
    crear(
      'p',
      'ficha-obra-descripcion',
      `${textoOSinInfo(ruta.codigo_via)} · ${textoOSinInfo(ruta.nombre)} · ${textoOSinInfo(ruta.provincia)}`,
    ),
  );
  if (obra.descripcion) ficha.append(crear('p', 'ficha-obra-descripcion', obra.descripcion));
  ficha.append(listaDatos(datosObra(obra)));
  return ficha;
}

/** Ficha completa de la ruta. trazado = null indica que la ruta no tiene ubicación. */
export function crearFichaRuta(ruta: Ruta, trazado: Trazado | null): HTMLElement {
  const ficha = crear('article', 'ficha');
  ficha.append(
    crear('h3', 'ficha-titulo', textoOSinInfo(ruta.nombre)),
    listaDatos([
      ['Provincia', textoOSinInfo(ruta.provincia)],
      ['Código de vía', textoOSinInfo(ruta.codigo_via)],
      [
        ruta.longitudAproximada ? 'Longitud aproximada (OpenStreetMap)' : 'Longitud oficial',
        formatearKm(ruta.longitud_km),
      ],
      ['Estado de la vía', nodoEstado(estadoRuta(ruta))],
      ['Obras', String(ruta.obras.length)],
      ['Trazado', describirTrazado(trazado)],
    ]),
  );
  const aviso = trazado ? avisoRevision(ruta, trazado) : null;
  if (aviso) ficha.append(aviso);

  ficha.append(crear('h4', 'ficha-subtitulo', 'Estado de la vía por segmento'));
  if (ruta.evaluaciones.length === 0) {
    ficha.append(
      crear(
        'p',
        'ficha-vacia',
        'Sin verificar: el catálogo de obras no informa el estado de este tramo.',
      ),
    );
  } else {
    if (ruta.evaluaciones.length > 1) {
      ficha.append(
        crear(
          'p',
          'ficha-obra-descripcion',
          'El color del tramo muestra el estado más desfavorable de sus segmentos.',
        ),
      );
    }
    const lista = crear('ul', 'ficha-obras');
    lista.append(...ruta.evaluaciones.map(nodoEvaluacion));
    ficha.append(lista);
  }

  ficha.append(crear('h4', 'ficha-subtitulo', 'Obras y contratos'));
  if (ruta.obras.length === 0) {
    ficha.append(crear('p', 'ficha-vacia', 'Sin obras registradas para este tramo.'));
  } else {
    const lista = crear('ol', 'ficha-obras');
    lista.append(...ruta.obras.map(nodoObra));
    ficha.append(lista);
  }

  if (ruta.obras_via.length > 0) {
    const otras = crear('details', 'ficha-otras');
    otras.append(
      crear(
        'summary',
        'ficha-subtitulo',
        `Otras obras de la vía ${textoOSinInfo(ruta.codigo_via)} (${ruta.obras_via.length})`,
      ),
      crear(
        'p',
        'ficha-obra-descripcion',
        'El catálogo no indica su provincia y la vía cruza varias, por eso no se sabe en qué tramo están.',
      ),
    );
    const lista = crear('ol', 'ficha-obras');
    lista.append(...ruta.obras_via.map(nodoObra));
    otras.append(lista);
    ficha.append(otras);
  }
  return ficha;
}
