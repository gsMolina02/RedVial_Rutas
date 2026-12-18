import { COLORES } from '../lib/tokens';

/** Símbolo genérico de carretera del visor (no es un logotipo oficial). */
export function LogoVisor() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="6" fill={COLORES.acento.DEFAULT} />
      <path d="M12.5 5h7l5.5 22h-18z" fill={COLORES.superficie} />
      <path
        d="M16 7v3.5M16 13.5v4M16 20.5v4.5"
        stroke={COLORES.acento.DEFAULT}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
