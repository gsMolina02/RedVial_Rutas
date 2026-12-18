/** Error con el que se rechazan las tareas descartadas sin ejecutarse. */
export class TareaOmitida extends Error {
  constructor() {
    super('Tarea omitida');
    this.name = 'TareaOmitida';
  }
}

export interface Reloj {
  ahora(): number;
  esperar(ms: number): Promise<void>;
}

const relojDelSistema: Reloj = {
  ahora: () => Date.now(),
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
};

/**
 * Cola secuencial de peticiones a OSRM: ejecuta una tarea a la vez y deja al menos
 * intervaloMs entre el inicio de una petición y el de la siguiente (1 petición por segundo).
 */
export class ColaOSRM {
  private readonly intervaloMs: number;
  private readonly reloj: Reloj;
  private ultimoInicio = Number.NEGATIVE_INFINITY;
  private cadena: Promise<unknown> = Promise.resolve();

  constructor(intervaloMs = 1000, reloj: Reloj = relojDelSistema) {
    this.intervaloMs = intervaloMs;
    this.reloj = reloj;
  }

  /**
   * Agrega una tarea a la cola. Si omitir() devuelve true cuando le llega el turno,
   * la tarea se rechaza con TareaOmitida sin esperar ni consumir el intervalo.
   */
  encolar<T>(tarea: () => Promise<T>, omitir: () => boolean = () => false): Promise<T> {
    const resultado = this.cadena.then(async () => {
      if (omitir()) throw new TareaOmitida();
      const espera = this.ultimoInicio + this.intervaloMs - this.reloj.ahora();
      if (espera > 0) await this.reloj.esperar(espera);
      this.ultimoInicio = this.reloj.ahora();
      return tarea();
    });
    // Un fallo no debe detener las tareas siguientes.
    this.cadena = resultado.catch(() => undefined);
    return resultado;
  }
}
