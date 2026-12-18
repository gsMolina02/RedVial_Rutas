import type { KeyboardEvent, PointerEvent } from 'react';

export const ALTO_MINIMO = 160;
export const ALTO_MAXIMO = 640;
const PASO_TECLADO = 24;

interface Props {
  alto: number;
  onCambiar: (alto: number) => void;
}

const acotar = (valor: number): number => Math.max(ALTO_MINIMO, Math.min(ALTO_MAXIMO, valor));

/** Separador entre el mapa y la tabla. Se arrastra con el puntero o se ajusta con las flechas. */
export function SeparadorRedimensionable({ alto, onCambiar }: Props) {
  function alPresionar(evento: PointerEvent<HTMLDivElement>) {
    const inicioY = evento.clientY;
    const altoInicial = alto;
    const objetivo = evento.currentTarget;
    objetivo.setPointerCapture(evento.pointerId);
    const alMover = (e: globalThis.PointerEvent) =>
      onCambiar(acotar(altoInicial + inicioY - e.clientY));
    const alSoltar = () => {
      objetivo.removeEventListener('pointermove', alMover);
      objetivo.removeEventListener('pointerup', alSoltar);
    };
    objetivo.addEventListener('pointermove', alMover);
    objetivo.addEventListener('pointerup', alSoltar);
  }

  function alPulsar(evento: KeyboardEvent<HTMLDivElement>) {
    const cambios: Record<string, number> = {
      ArrowUp: alto + PASO_TECLADO,
      ArrowDown: alto - PASO_TECLADO,
      Home: ALTO_MAXIMO,
      End: ALTO_MINIMO,
    };
    if (!(evento.key in cambios)) return;
    evento.preventDefault();
    onCambiar(acotar(cambios[evento.key]));
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Alto del panel de resultados"
      aria-valuemin={ALTO_MINIMO}
      aria-valuemax={ALTO_MAXIMO}
      aria-valuenow={alto}
      tabIndex={0}
      onPointerDown={alPresionar}
      onKeyDown={alPulsar}
      className="hidden h-2 shrink-0 cursor-row-resize touch-none items-center justify-center border-t border-borde bg-superficie hover:bg-hundido lg:flex"
    >
      <span aria-hidden="true" className="h-0.5 w-10 bg-borde-fuerte" />
    </div>
  );
}
