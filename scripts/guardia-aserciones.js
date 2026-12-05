// Regla: el healer (o cualquier agente) solo toca localizadores, nunca aserciones.
//
// Revisa el diff de las pruebas contra una rama base y falla si se quitó o cambió
// alguna línea con expect(...). Un humano puede aprobar el cambio a propósito
// con PERMITIR_CAMBIOS_ASERCIONES=1 (en CI, con una etiqueta en el PR).
//
// Uso:
//   node scripts/guardia-aserciones.js               -> compara contra origin/main
//   BASE=main node scripts/guardia-aserciones.js     -> compara contra otra rama

const { execFileSync } = require('node:child_process');

const base = process.env.BASE || 'origin/main';
const permitido = process.env.PERMITIR_CAMBIOS_ASERCIONES === '1';

let diff;
try {
  // Incluye lo que aún no tiene commit, para que sirva también como hook local.
  diff = execFileSync('git', ['diff', '--unified=0', base, '--', 'tests'], { encoding: 'utf8' });
} catch (err) {
  console.error(`No pude comparar contra ${base}: ${err.message}`);
  process.exit(2);
}

const tocadas = [];
let archivo = '';
for (const linea of diff.split('\n')) {
  if (linea.startsWith('--- a/')) archivo = linea.slice(6);
  else if (linea.startsWith('-') && !linea.startsWith('---') && /\bexpect\s*\(/.test(linea)) {
    tocadas.push(`${archivo}: ${linea.slice(1).trim()}`);
  }
}

if (!tocadas.length) {
  console.log(`✓ Ninguna aserción existente se quitó ni se cambió (base: ${base}).`);
  process.exit(0);
}

console.log(`Se quitaron o cambiaron ${tocadas.length} aserciones respecto de ${base}:`);
for (const t of tocadas) console.log(`  - ${t}`);

if (permitido) {
  console.log('\nPERMITIR_CAMBIOS_ASERCIONES=1: una persona aprobó el cambio.');
  process.exit(0);
}
console.error('\n✘ Un agente no debe cambiar qué verifica una prueba. Si el cambio es intencional,');
console.error('  que una persona lo revise y lo apruebe (PERMITIR_CAMBIOS_ASERCIONES=1 o la etiqueta "aserciones-revisadas").');
process.exit(2);
