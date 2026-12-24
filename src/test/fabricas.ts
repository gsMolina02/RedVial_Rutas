import type { Obra, Ruta } from '../types/rutas';

/* Fábricas de datos de prueba. Todos los valores son ficticios. */

export function crearObra(cambios: Partial<Obra> = {}): Obra {
  return {
    codigo_obra: null,
    nombre: 'Obra de prueba',
    descripcion: null,
    anio: 2020,
    tipo: 'CARRETERA',
    estado_obra: 'Terminado',
    monto_contrato: 1000,
    contratista: 'CONTRATISTA PRUEBA',
    codigo_contrato: 'COD-PRUEBA',
    estado_cruce: 'VERIFICADO',
    link: 'https://example.com/prueba',
    zona: null,
    longitud_km: null,
    coordenada: null,
    fuente: 'SERCOP',
    estado_vial: null,
    ...cambios,
  };
}

export function crearRuta(cambios: Partial<Ruta> = {}): Ruta {
  return {
    id: 'ruta-prueba',
    provincia: 'PROVINCIA A',
    nombre: 'ORIGEN - DESTINO',
    codigo_via: 'E00',
    longitud_km: 10,
    longitudAproximada: false,
    origen: { nombre: 'ORIGEN', coordenada: { lat: -0.2, lng: -78.5 } },
    destino: { nombre: 'DESTINO', coordenada: { lat: -0.3, lng: -78.6 } },
    puntos_intermedios: [],
    obras: [],
    geometria: null,
    evaluaciones: [],
    obras_via: [],
    ...cambios,
  };
}
