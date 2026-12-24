/**
 * Tokens de color compartidos por Tailwind (tailwind.config.ts) y por el código que
 * dibuja en el mapa, para que la leyenda, la tabla y las líneas usen exactamente los mismos valores.
 *
 * Colores del estado de la vía: azul (bueno), ámbar (con precaución), granate (deteriorada) y
 * gris (sin verificar). Simulados con protanopía, deuteranopía y tritanopía siguen separados
 * (diferencia CIELAB mayor que 20) y todos superan 4,5:1 sobre blanco (WCAG AA).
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
    bueno: '#0067A5',
    precaucion: '#A66500',
    deteriorada: '#7A1E1E',
    'sin-verificar': '#6B7280',
  },
  // Red vial de referencia: azul petróleo sobre el mapa de calles; amarillo claro sobre el satélite,
  // donde los tonos oscuros se pierden entre la vegetación y el relieve.
  referencia: { calles: '#0E5A6B', satelite: '#FFD84D', borde: '#1A1E23' },
  aviso: { fondo: '#FCF2E3', borde: '#C77A1E', texto: '#6E3A00' },
  error: { fondo: '#FBECEC', borde: '#B42323', texto: '#8A1414' },
} as const;
