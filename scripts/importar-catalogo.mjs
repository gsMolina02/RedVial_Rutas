// Publica el catálogo de obras para todos los usuarios: lee la primera hoja de un Excel (.xlsx)
// y la guarda en public/catalogo-obras.json. La página valida las filas al cargarlas y muestra
// los errores en "Catálogo de obras", con las mismas reglas que la importación en el navegador.
//
// Uso:   npm run datos:catalogo -- ruta/al/catalogo.xlsx
// Quitar el catálogo publicado: npm run datos:catalogo -- --quitar

import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { readSheet } from 'read-excel-file/node';

const SALIDA = 'public/catalogo-obras.json';
const argumento = process.argv[2];

if (!argumento) {
  process.stderr.write('Indique el archivo: npm run datos:catalogo -- ruta/al/catalogo.xlsx\n');
  process.exit(1);
}

if (argumento === '--quitar') {
  if (existsSync(SALIDA)) rmSync(SALIDA);
  process.stdout.write(`Catálogo publicado eliminado (${SALIDA}).\n`);
  process.exit(0);
}

if (!/\.xlsx$/i.test(argumento) || !existsSync(argumento)) {
  process.stderr.write(`No se encontró el Excel (.xlsx): ${argumento}\n`);
  process.exit(1);
}

const filas = (await readSheet(argumento)).map((fila) =>
  fila.map((celda) => {
    if (celda instanceof Date) return celda.toISOString().slice(0, 10);
    if (['string', 'number', 'boolean'].includes(typeof celda)) return celda;
    return null;
  }),
);

const conDatos = filas.filter((fila) => fila.some((celda) => celda !== null && celda !== ''));
writeFileSync(
  SALIDA,
  JSON.stringify({ archivo: basename(argumento), fecha: new Date().toISOString(), filas }),
);
process.stdout.write(
  `Guardado ${SALIDA}: ${conDatos.length - 1} filas de datos de "${basename(argumento)}". ` +
    'Abra la página y revise "Catálogo de obras" para ver errores y avisos.\n',
);
