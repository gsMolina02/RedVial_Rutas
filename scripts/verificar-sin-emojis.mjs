// Verifica que ningún archivo del proyecto contenga emojis.
// Se ejecuta como parte de "npm run lint".
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const RAICES = [
  'src',
  'public',
  'scripts',
  'index.html',
  'README.md',
  'vite.config.ts',
  'tailwind.config.ts',
  'eslint.config.js',
  'package.json',
];
const EXTENSIONES = new Set(['.ts', '.tsx', '.js', '.mjs', '.json', '.css', '.html', '.md']);
// Emoji_Presentation cubre los emojis que se muestran como imagen; FE0F fuerza la variante emoji.
const PATRON_EMOJI = /[\p{Emoji_Presentation}\u{FE0F}]/u;

function listarArchivos(ruta) {
  const info = statSync(ruta, { throwIfNoEntry: false });
  if (!info) return [];
  if (info.isFile()) return EXTENSIONES.has(extname(ruta)) ? [ruta] : [];
  return readdirSync(ruta).flatMap((nombre) => listarArchivos(join(ruta, nombre)));
}

const hallazgos = [];
for (const archivo of RAICES.flatMap(listarArchivos)) {
  readFileSync(archivo, 'utf8')
    .split('\n')
    .forEach((linea, indice) => {
      if (PATRON_EMOJI.test(linea)) hallazgos.push(`${archivo}:${indice + 1}`);
    });
}

if (hallazgos.length > 0) {
  process.stderr.write(`Se encontraron emojis en:\n${hallazgos.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('Sin emojis en el proyecto.\n');
