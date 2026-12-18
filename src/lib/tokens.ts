/**
 * Tokens de color compartidos por Tailwind (tailwind.config.ts) y por el código que
 * dibuja en el mapa, para que la leyenda, la tabla y las líneas usen exactamente los mismos valores.
 *
 * Colores de estado: azul, ocre y gris. Se distinguen con deuteranopía, protanopía y
 * tritanopía por tono y luminosidad, y todos superan 4,5:1 sobre blanco (WCAG AA).
 * Las claves coinciden con el tipo EstadoRuta.
 */
export const COLORES = {
  fondo: '#F5F6F7',
  superficie: '#FFFFFF',
  hundido: '#EDEFF1',
  borde: { DEFAULT: '#D6DADF', fuerte: '#878F98' },
  tinta: { DEFAULT: '#1A1E23', suave: '#434B54', tenue: '#5F6872' },
  acento: { DEFAULT: '#0E5A6B', oscuro: '#0A4552', claro: '#E2EEF0' },
  estado: {
    'con-codigo': '#0067A5',
    'sin-codigo': '#A64B00',
    'sin-obras': '#59616A',
  },
  // Red vial de referencia: azul petróleo sobre el mapa de calles; amarillo claro sobre el satélite,
  // donde los tonos oscuros se pierden entre la vegetación y el relieve.
  referencia: { calles: '#0E5A6B', satelite: '#FFD84D', borde: '#1A1E23' },
  aviso: { fondo: '#FCF2E3', borde: '#C77A1E', texto: '#6E3A00' },
  error: { fondo: '#FBECEC', borde: '#B42323', texto: '#8A1414' },
} as const;
