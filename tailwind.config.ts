import type { Config } from 'tailwindcss';
import { COLORES } from './src/lib/tokens';

/**
 * Tokens de diseño. La paleta reemplaza por completo a la de Tailwind para que
 * solo se usen los colores definidos en src/lib/tokens.ts (compartidos con el mapa).
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      ...COLORES,
    },
    fontFamily: {
      sans: ['"IBM Plex Sans"', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
    },
    // Escala tipográfica: 12 / 13 / 14 / 16 / 18 / 22 px.
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1rem' }],
      sm: ['0.8125rem', { lineHeight: '1.25rem' }],
      base: ['0.875rem', { lineHeight: '1.375rem' }],
      md: ['1rem', { lineHeight: '1.5rem' }],
      lg: ['1.125rem', { lineHeight: '1.625rem' }],
      xl: ['1.375rem', { lineHeight: '1.875rem' }],
    },
    borderRadius: {
      none: '0',
      sm: '2px',
      DEFAULT: '4px',
      full: '9999px',
    },
    extend: {
      transitionDuration: {
        DEFAULT: '120ms',
      },
    },
  },
  plugins: [],
} satisfies Config;
