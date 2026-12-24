import type { TipoObra } from './rutas';

/** Opción de tres estados usada en los filtros de obras, código y enlace. */
export type OpcionTriple = 'todos' | 'con' | 'sin';

export interface Filtros {
  provincias: string[];
  /** '' = todos; CODIGO_VIA_AUSENTE = tramos sin código de vía; otro valor = código exacto. */
  codigoVia: string;
  /** Id de la zona administrativa ('1' a '9') o null para todas. */
  zona: string | null;
  /** Texto buscado en el nombre o el código de la obra. */
  obra: string;
  texto: string;
  longitudMin: number | null;
  longitudMax: number | null;
  obras: OpcionTriple;
  codigoContrato: OpcionTriple;
  enlace: OpcionTriple;
  anio: number | null;
  tipo: TipoObra | null;
  /** Si es true, se muestran todos los tramos aunque no haya otro filtro. */
  mostrarTodos: boolean;
}

/** Valor del filtro de código de vía para los tramos que no tienen código. */
export const CODIGO_VIA_AUSENTE = 'sin-codigo';

export const FILTROS_INICIALES: Filtros = {
  provincias: [],
  codigoVia: '',
  zona: null,
  obra: '',
  texto: '',
  longitudMin: null,
  longitudMax: null,
  obras: 'todos',
  codigoContrato: 'todos',
  enlace: 'todos',
  anio: null,
  tipo: null,
  mostrarTodos: false,
};
