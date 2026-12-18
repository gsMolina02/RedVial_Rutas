import { LocateFixed, Navigation } from 'lucide-react';
import { useState } from 'react';
import { pedirCamino } from '../../lib/comoLlegar';
import { formatearKm, formatearNumero, textoOSinInfo } from '../../lib/formato';
import { buscarRutaCercana } from '../../lib/rutaCercana';
import { useVistaStore } from '../../store/vistaStore';
import type { Ruta, Trazado } from '../../types/rutas';

interface Props {
  rutas: Ruta[];
  trazados: Record<string, Trazado>;
}

type Estado = { tipo: 'inactivo' } | { tipo: 'buscando' } | { tipo: 'error'; mensaje: string };

/** Pasos del cálculo del camino por carretera, que requiere confirmación del usuario. */
type EstadoCamino =
  | { tipo: 'inactivo' }
  | { tipo: 'confirmando' }
  | { tipo: 'calculando' }
  | { tipo: 'error'; mensaje: string };

/** Duración legible: "unos 25 min" o "unas 2 h 10 min". */
function formatearDuracion(minutos: number): string {
  const total = Math.max(1, Math.round(minutos));
  if (total < 60) return `unos ${formatearNumero(total)} min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return `unas ${formatearNumero(horas)} h${resto > 0 ? ` ${formatearNumero(resto)} min` : ''}`;
}

const MENSAJES_ERROR: Record<number, string> = {
  1: 'Permiso de ubicación denegado. Para usar esta función, permita el acceso a la ubicación en la configuración del navegador y vuelva a intentarlo.',
  2: 'No se pudo determinar la ubicación del dispositivo.',
  3: 'La solicitud de ubicación tardó demasiado. Vuelva a intentarlo.',
};

/**
 * Busca la ruta visible más cercana a la ubicación del navegador. La posición se usa
 * solo en este dispositivo; únicamente si el usuario confirma "Cómo llegar" se envía
 * al servidor público de OSRM para calcular el camino por carretera.
 */
export function BotonRutaCercana({ rutas, trazados }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'inactivo' });
  const cercana = useVistaStore((s) => s.cercana);
  const fijarCercana = useVistaStore((s) => s.fijarCercana);
  const seleccionar = useVistaStore((s) => s.seleccionar);
  const camino = useVistaStore((s) => s.camino);
  const fijarCamino = useVistaStore((s) => s.fijarCamino);
  const [estadoCamino, setEstadoCamino] = useState<EstadoCamino>({ tipo: 'inactivo' });

  async function calcularCamino() {
    if (!cercana) return;
    setEstadoCamino({ tipo: 'calculando' });
    try {
      fijarCamino(await pedirCamino(cercana.posicion, cercana.punto));
      setEstadoCamino({ tipo: 'inactivo' });
    } catch {
      setEstadoCamino({
        tipo: 'error',
        mensaje: navigator.onLine
          ? 'No se pudo calcular el camino. El servicio OSRM no respondió o no encontró una vía. Vuelva a intentarlo en unos minutos.'
          : 'Sin conexión: no se puede calcular el camino.',
      });
    }
  }

  function quitar() {
    fijarCercana(null);
    setEstadoCamino({ tipo: 'inactivo' });
  }
  const rutaCercana = cercana ? rutas.find((r) => r.id === cercana.rutaId) : undefined;

  function buscar() {
    if (!window.isSecureContext) {
      setEstado({
        tipo: 'error',
        mensaje: 'La geolocalización solo funciona en HTTPS o en localhost.',
      });
      return;
    }
    if (!('geolocation' in navigator)) {
      setEstado({ tipo: 'error', mensaje: 'Este navegador no ofrece geolocalización.' });
      return;
    }
    setEstado({ tipo: 'buscando' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const posicion = { lat: coords.latitude, lng: coords.longitude };
        const resultado = buscarRutaCercana(posicion, rutas, trazados);
        if (!resultado) {
          fijarCercana(null);
          setEstado({
            tipo: 'error',
            mensaje: 'No hay rutas visibles con ubicación para comparar.',
          });
          return;
        }
        fijarCercana({ ...resultado, posicion });
        setEstado({ tipo: 'inactivo' });
        setEstadoCamino({ tipo: 'inactivo' });
      },
      (error) => {
        setEstado({
          tipo: 'error',
          mensaje: MENSAJES_ERROR[error.code] ?? 'No se pudo obtener la ubicación.',
        });
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    );
  }

  return (
    <div className="flex w-full flex-col items-end gap-2">
      <button
        type="button"
        className="boton"
        onClick={buscar}
        disabled={estado.tipo === 'buscando'}
      >
        <LocateFixed size={16} aria-hidden="true" />
        {estado.tipo === 'buscando' ? 'Obteniendo ubicación' : 'Ruta más cercana'}
      </button>
      <div role="status" className="w-full">
        {estado.tipo === 'error' && (
          <p className="border-l-2 border-error-borde bg-superficie px-3 py-2 text-sm text-error-texto">
            {estado.mensaje}
          </p>
        )}
        {estado.tipo !== 'error' && cercana && rutaCercana && (
          <div className="border border-borde bg-superficie px-3 py-2 text-sm">
            <p className="text-xs text-tinta-tenue">Ruta visible más cercana</p>
            <p className="font-semibold">{textoOSinInfo(rutaCercana.nombre)}</p>
            <p className="tabular-nums">A {formatearKm(cercana.distanciaKm)} en línea recta</p>
            {camino && (
              <p className="mt-1 tabular-nums">
                Por carretera: {formatearKm(camino.distanciaKm)}
                {camino.duracionMin !== null &&
                  `, ${formatearDuracion(camino.duracionMin)} en auto`}
                <span className="block text-xs text-tinta-tenue">
                  Línea negra con borde blanco en el mapa.
                </span>
              </p>
            )}
            {estadoCamino.tipo === 'confirmando' && (
              <div className="mt-2 border-l-2 border-acento bg-acento-claro px-2 py-1.5 text-xs">
                <p>
                  Para calcular el camino se enviará su ubicación al servicio público OSRM
                  (router.project-osrm.org). No se guarda en esta página.
                </p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className="boton" onClick={() => void calcularCamino()}>
                    Enviar y calcular
                  </button>
                  <button
                    type="button"
                    className="boton"
                    onClick={() => setEstadoCamino({ tipo: 'inactivo' })}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
            {estadoCamino.tipo === 'error' && (
              <p className="mt-2 text-xs text-error-texto">{estadoCamino.mensaje}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {!camino && estadoCamino.tipo !== 'confirmando' && (
                <button
                  type="button"
                  className="boton"
                  disabled={estadoCamino.tipo === 'calculando'}
                  onClick={() => setEstadoCamino({ tipo: 'confirmando' })}
                >
                  <Navigation size={14} aria-hidden="true" />
                  {estadoCamino.tipo === 'calculando' ? 'Calculando camino' : 'Cómo llegar'}
                </button>
              )}
              <button
                type="button"
                className="boton"
                onClick={() => seleccionar(cercana.rutaId, true)}
              >
                Ver ficha
              </button>
              <button type="button" className="boton" onClick={quitar}>
                Quitar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
