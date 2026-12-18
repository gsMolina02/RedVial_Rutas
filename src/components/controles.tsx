import type { ChangeEvent } from 'react';

/* Controles de formulario pequeños y tipados que usa el panel de filtros. */

interface PropsSeleccion {
  id: string;
  etiqueta: string;
  valor: string;
  opciones: Array<{ valor: string; texto: string }>;
  onCambiar: (valor: string) => void;
}

export function CampoSeleccion({ id, etiqueta, valor, opciones, onCambiar }: PropsSeleccion) {
  return (
    <div>
      <label htmlFor={id} className="etiqueta">
        {etiqueta}
      </label>
      <select id={id} className="campo" value={valor} onChange={(e) => onCambiar(e.target.value)}>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.texto}
          </option>
        ))}
      </select>
    </div>
  );
}

interface PropsGrupo<T extends string> {
  nombre: string;
  leyenda: string;
  valor: T;
  opciones: ReadonlyArray<readonly [T, string]>;
  onCambiar: (valor: T) => void;
}

/** Grupo de botones de opción con aspecto segmentado; se navega con flechas como cualquier radio. */
export function GrupoOpciones<T extends string>({
  nombre,
  leyenda,
  valor,
  opciones,
  onCambiar,
}: PropsGrupo<T>) {
  return (
    <fieldset>
      <legend className="etiqueta">{leyenda}</legend>
      <div className="flex">
        {opciones.map(([clave, texto], indice) => (
          <label key={clave} className={`relative flex-1 ${indice > 0 ? '-ml-px' : ''}`}>
            <input
              type="radio"
              name={nombre}
              value={clave}
              checked={valor === clave}
              onChange={() => onCambiar(clave)}
              className="peer sr-only"
            />
            <span className="block cursor-pointer border border-borde-fuerte bg-superficie px-2 py-1 text-center text-sm text-tinta-suave transition-colors hover:bg-hundido peer-checked:relative peer-checked:border-acento peer-checked:bg-acento peer-checked:text-white peer-focus-visible:relative peer-focus-visible:z-10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento">
              {texto}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface PropsRango {
  minimo: number | null;
  maximo: number | null;
  sugerenciaMaximo: number;
  onCambiarMinimo: (valor: number | null) => void;
  onCambiarMaximo: (valor: number | null) => void;
}

/** Convierte el texto de un campo numérico en número no negativo o null. */
function leerNumero(evento: ChangeEvent<HTMLInputElement>): number | null {
  const texto = evento.target.value.trim();
  if (texto === '') return null;
  const numero = Number(texto);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

export function RangoLongitud({
  minimo,
  maximo,
  sugerenciaMaximo,
  onCambiarMinimo,
  onCambiarMaximo,
}: PropsRango) {
  return (
    <fieldset>
      <legend className="etiqueta">Longitud (km)</legend>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filtro-km-min" className="mb-0.5 block text-xs text-tinta-tenue">
            Desde
          </label>
          <input
            id="filtro-km-min"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="campo tabular-nums"
            placeholder="0"
            value={minimo ?? ''}
            onChange={(e) => onCambiarMinimo(leerNumero(e))}
          />
        </div>
        <div>
          <label htmlFor="filtro-km-max" className="mb-0.5 block text-xs text-tinta-tenue">
            Hasta
          </label>
          <input
            id="filtro-km-max"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="campo tabular-nums"
            placeholder={String(Math.ceil(sugerenciaMaximo))}
            value={maximo ?? ''}
            onChange={(e) => onCambiarMaximo(leerNumero(e))}
          />
        </div>
      </div>
    </fieldset>
  );
}

interface PropsProvincias {
  provincias: Array<{ nombre: string; cantidad: number }>;
  seleccionadas: string[];
  onAlternar: (provincia: string) => void;
}

/** Selección múltiple de provincias con casillas. */
export function FiltroProvincias({ provincias, seleccionadas, onAlternar }: PropsProvincias) {
  return (
    <fieldset>
      <legend className="etiqueta">
        Provincia
        {seleccionadas.length > 0 && (
          <span className="font-normal text-tinta-tenue">
            {' '}
            ({seleccionadas.length} seleccionadas)
          </span>
        )}
      </legend>
      <ul className="max-h-48 overflow-y-auto border border-borde-fuerte bg-superficie py-1">
        {provincias.map(({ nombre, cantidad }) => {
          const id = `provincia-${nombre}`;
          return (
            <li key={nombre}>
              <label
                htmlFor={id}
                className="flex cursor-pointer items-center gap-2 px-2 py-1 hover:bg-hundido"
              >
                <input
                  id={id}
                  type="checkbox"
                  className="h-4 w-4 accent-acento"
                  checked={seleccionadas.includes(nombre)}
                  onChange={() => onAlternar(nombre)}
                />
                <span className={`flex-1 text-sm ${cantidad === 0 ? 'text-tinta-tenue' : ''}`}>
                  {nombre}
                </span>
                <span className="text-xs tabular-nums text-tinta-tenue">{cantidad}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
