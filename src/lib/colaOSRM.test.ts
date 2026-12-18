import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ColaOSRM, TareaOmitida } from './colaOSRM';

describe('ColaOSRM', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ejecuta las tareas en orden con al menos 1 segundo entre inicios', async () => {
    const cola = new ColaOSRM(1000);
    const inicios: number[] = [];
    const tarea = (valor: number) => () => {
      inicios.push(Date.now());
      return Promise.resolve(valor);
    };
    const resultados = Promise.all([
      cola.encolar(tarea(1)),
      cola.encolar(tarea(2)),
      cola.encolar(tarea(3)),
    ]);
    await vi.runAllTimersAsync();
    await expect(resultados).resolves.toEqual([1, 2, 3]);
    expect(inicios).toEqual([0, 1000, 2000]);
  });

  it('no ejecuta dos tareas a la vez', async () => {
    const cola = new ColaOSRM(0);
    let enCurso = 0;
    let maximo = 0;
    const tarea = () => async () => {
      enCurso += 1;
      maximo = Math.max(maximo, enCurso);
      await new Promise((resolver) => setTimeout(resolver, 500));
      enCurso -= 1;
    };
    const todas = Promise.all([
      cola.encolar(tarea()),
      cola.encolar(tarea()),
      cola.encolar(tarea()),
    ]);
    await vi.runAllTimersAsync();
    await todas;
    expect(maximo).toBe(1);
  });

  it('un fallo no detiene las tareas siguientes', async () => {
    const cola = new ColaOSRM(1000);
    const fallida = cola.encolar(() => Promise.reject(new Error('falla')));
    const siguiente = cola.encolar(() => Promise.resolve('ok'));
    fallida.catch(() => undefined);
    await vi.runAllTimersAsync();
    await expect(fallida).rejects.toThrow('falla');
    await expect(siguiente).resolves.toBe('ok');
  });

  it('omite una tarea sin esperar el intervalo cuando omitir() es verdadero', async () => {
    const cola = new ColaOSRM(1000);
    const tarea = vi.fn(() => Promise.resolve(1));
    await cola.encolar(tarea);
    const omitida = cola.encolar(tarea, () => true);
    await expect(omitida).rejects.toBeInstanceOf(TareaOmitida);
    expect(tarea).toHaveBeenCalledTimes(1);
    expect(Date.now()).toBe(0);
  });
});
