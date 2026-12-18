/** Bloques discretos que anticipan la disposición mientras se descarga rutas.json. */
export function EsqueletoCarga() {
  const bloque = 'rounded-sm bg-hundido motion-safe:animate-pulse';
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy="true">
      <p className="sr-only" role="status">
        Cargando datos de rutas
      </p>
      <div className="flex h-14 gap-6 border-b border-borde bg-superficie px-4 py-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`${bloque} w-24`} />
        ))}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-80 space-y-4 border-r border-borde bg-superficie p-4 lg:block">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`${bloque} h-8`} />
          ))}
        </div>
        <div className="flex flex-1 flex-col">
          <div className={`${bloque} m-4 flex-1`} />
          <div className="h-56 space-y-2 border-t border-borde bg-superficie p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`${bloque} h-6`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
