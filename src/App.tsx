import { BarraSuperior } from './components/BarraSuperior';
import { ErrorDatos } from './components/ErrorDatos';
import { EsqueletoCarga } from './components/EsqueletoCarga';
import { VisorRutas } from './components/VisorRutas';
import { useDatos } from './hooks/useDatos';

/** Raíz de la aplicación: decide entre carga, error y visor según el estado de rutas.json. */
export function App() {
  const carga = useDatos();
  return (
    <div className="flex h-dvh flex-col">
      <BarraSuperior mostrarBotonFiltros={carga.tipo === 'listo'} />
      {carga.tipo === 'cargando' && <EsqueletoCarga />}
      {carga.tipo === 'error' && <ErrorDatos errores={carga.errores} />}
      {carga.tipo === 'listo' && <VisorRutas datos={carga.datos} />}
    </div>
  );
}
