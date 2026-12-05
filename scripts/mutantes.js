// Paso 4 del flujo: bugs sembrados (mutation testing a nivel de flujo).
//
// Corre cada archivo de prueba contra la tienda sin bugs y luego con cada bug
// sembrado. Una prueba que sigue en verde con un bug no protege ese flujo.
//
// Uso:
//   node scripts/mutantes.js                         -> reporte de las pruebas de compra
//   node scripts/mutantes.js tests/qa-mejorada.spec.ts --min=100
//        -> falla (exit 1) si esa prueba no detecta al menos el 100 % de los bugs
//
// Cada corrida levanta su propia tienda en un puerto distinto, así que no
// interfiere con una tienda que ya tengas corriendo en el 3000.

const { spawnSync } = require('node:child_process');

const BUGS = ['stock', 'total'];
const args = process.argv.slice(2);
const minArg = args.find((a) => a.startsWith('--min='));
const MIN = minArg ? Number(minArg.split('=')[1]) : null;
let specs = args.filter((a) => !a.startsWith('--'));
// Por defecto, las dos pruebas del flujo de compra, que es lo que rompen los bugs sembrados.
if (!specs.length) specs = ['tests/ia-generada.spec.ts', 'tests/qa-mejorada.spec.ts'];

let port = 3100;
function correr(spec, bug) {
  const p = port++;
  const r = spawnSync('npx', ['playwright', 'test', spec, '--reporter=json'], {
    env: { ...process.env, BUG: bug, PORT: String(p), BASE_URL: `http://localhost:${p}` },
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  });
  let stats;
  try {
    stats = JSON.parse(r.stdout).stats;
  } catch {
    console.error(r.stdout, r.stderr);
    throw new Error(`No pude leer el resultado de ${spec} con BUG=${bug || 'ninguno'}`);
  }
  return { pasa: stats.unexpected === 0 && stats.expected > 0 };
}

const filas = [];
let fallo = false;
for (const spec of specs) {
  const base = correr(spec, '');
  if (!base.pasa) {
    console.log(`✘ ${spec} falla sin bugs: arréglala antes de medir cuántos bugs atrapa.`);
    fallo = true;
    continue;
  }
  const detectados = BUGS.filter((bug) => !correr(spec, bug).pasa);
  const score = Math.round((detectados.length / BUGS.length) * 100);
  filas.push({ spec, detectados, score });
  if (MIN !== null && score < MIN) fallo = true;
}

console.log('\nBugs sembrados: ' + BUGS.join(', ') + '\n');
for (const f of filas) {
  const marca = f.score === 100 ? '✓' : f.score === 0 ? '✘' : '~';
  const cuales = BUGS.map((b) => `${b}: ${f.detectados.includes(b) ? 'atrapado' : 'se escapa'}`).join(' · ');
  console.log(`${marca} ${f.spec.padEnd(36)} ${String(f.score).padStart(3)} %   ${cuales}`);
}
if (MIN !== null) console.log(`\nMínimo exigido: ${MIN} %`);
process.exitCode = fallo ? 1 : 0;
