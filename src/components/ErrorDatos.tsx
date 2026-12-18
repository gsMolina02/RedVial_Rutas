interface Props {
  errores: string[];
}

/** Lista en pantalla de los problemas encontrados al cargar o validar rutas.json. */
export function ErrorDatos({ errores }: Props) {
  const cantidad = errores.length;
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div role="alert" className="border-l-4 border-error-borde bg-error-fondo px-4 py-3">
          <h2 className="text-lg font-semibold text-error-texto">
            No se pudieron cargar los datos
          </h2>
          <p className="mt-1 text-error-texto">
            Se {cantidad === 1 ? 'encontró 1 problema' : `encontraron ${cantidad} problemas`} en
            rutas.json. Corrija el archivo y recargue la página.
          </p>
        </div>
        <ol className="mt-4 list-decimal space-y-1 pl-6 text-sm">
          {errores.map((error, indice) => (
            <li key={indice} className="break-words">
              {error}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
