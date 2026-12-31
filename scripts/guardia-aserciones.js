// Regla: el healer (o cualquier agente) solo toca localizadores, nunca aserciones.
//
// Compara las pruebas actuales con las de la rama base y falla si:
//   - una sentencia expect(...) o un `export const` (valores esperados) ya no está igual,
//   - en una prueba existente hay más skip/only/fixme/fail, `if`, `return` o `catch`,
//   - una prueba nueva usa .only, o se borró o renombró un archivo de pruebas.
// Compara sentencias completas, sin contar espacios ni comentarios.
//
// Es una red, no una garantía: no ve, por ejemplo, un cambio en el orden de los pasos
// ni en playwright.config.ts. La revisión de una persona sigue siendo obligatoria.
//
// Uso:
//   node scripts/guardia-aserciones.js               -> compara contra origin/main
//   BASE=main node scripts/guardia-aserciones.js     -> compara contra otra rama
// Para aprobar un cambio a propósito: PERMITIR_CAMBIOS_ASERCIONES=1 (en CI, con una etiqueta).

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const base = process.env.BASE || 'origin/main';
const permitido = process.env.PERMITIR_CAMBIOS_ASERCIONES === '1';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

// Comentarios | cadenas | literales regex | palabras | cualquier otro carácter.
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|((?<=(?:^|[(,=:[!&|?{};])\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*)|([\p{L}\p{N}_$]+)|(\S)/gu;

function tokens(codigo) {
  return [...codigo.matchAll(TOKEN)].filter((m) => !m[1]).map((m) => m[0]);
}

// Desde `inicio` hasta el `;` (o el cierre de bloque) que termina la sentencia.
function sentencia(t, inicio) {
  let nivel = 0;
  let fin = inicio;
  for (; fin < t.length; fin++) {
    if ('([{'.includes(t[fin])) nivel++;
    else if (')]}'.includes(t[fin])) { if (--nivel < 0) break; }
    else if (t[fin] === ';' && nivel === 0) break;
  }
  return t.slice(inicio, fin).join(' ');
}

function analizar(codigo) {
  const t = tokens(codigo);
  const protegidas = [];
  const cuenta = { 'skip/only/fixme/fail': 0, only: 0, if: 0, return: 0, catch: 0 };
  t.forEach((tok, i) => {
    if (tok === 'expect' && t[i - 1] !== '.' && (t[i + 1] === '(' || t[i + 1] === '.')) {
      protegidas.push(sentencia(t, t[i - 1] === 'await' ? i - 1 : i));
    }
    if (tok === 'export' && t[i + 1] === 'const') protegidas.push(sentencia(t, i));
    if (t[i - 1] === '.' && ['skip', 'only', 'fixme', 'fail'].includes(tok)) {
      cuenta['skip/only/fixme/fail']++;
      if (tok === 'only') cuenta.only++;
    }
    if (tok === 'if' || tok === 'return' || tok === 'catch') cuenta[tok]++;
  });
  return { protegidas, cuenta };
}

let anteriores;
let origen;
try {
  // Desde el ancestro común, para no culpar a esta rama de lo que cambió en la base.
  origen = git('merge-base', base, 'HEAD').trim();
  anteriores = git('ls-tree', '-r', '--name-only', '-z', origen, '--', 'tests').split('\0').filter((f) => /\.[cm]?[jt]s$/.test(f));
} catch (err) {
  console.error(`No pude comparar contra ${base}: ${err.message}`);
  process.exit(2);
}

const problemas = [];
for (const archivo of anteriores) {
  if (!fs.existsSync(archivo)) {
    problemas.push(`${archivo}: se borró o renombró`);
    continue;
  }
  const antes = analizar(git('show', `${origen}:${archivo}`));
  const ahora = analizar(fs.readFileSync(archivo, 'utf8'));
  const restantes = [...ahora.protegidas];
  for (const s of antes.protegidas) {
    const i = restantes.indexOf(s);
    if (i === -1) problemas.push(`${archivo}: se quitó o cambió \`${s}\``);
    else restantes.splice(i, 1);
  }
  const vigiladas = /\.spec\.[cm]?[jt]s$/.test(archivo) ? ['skip/only/fixme/fail', 'if', 'return', 'catch'] : [];
  for (const clave of vigiladas) {
    if (ahora.cuenta[clave] > antes.cuenta[clave]) problemas.push(`${archivo}: se añadió \`${clave}\``);
  }
}

const actuales = fs.readdirSync('tests', { recursive: true }).map((f) => path.posix.join('tests', String(f).split(path.sep).join('/')));
for (const archivo of actuales) {
  if (/\.spec\.[cm]?[jt]s$/.test(archivo) && !anteriores.includes(archivo) && analizar(fs.readFileSync(archivo, 'utf8')).cuenta.only) {
    problemas.push(`${archivo}: una prueba nueva usa .only y apaga las demás`);
  }
}

if (!problemas.length) {
  console.log(`✓ Las aserciones existentes siguen igual (base: ${base}).`);
  process.exit(0);
}

console.log(`Se debilitó o cambió lo que verifican las pruebas respecto de ${base}:`);
for (const p of problemas) console.log(`  - ${p}`);

if (permitido) {
  console.log('\nPERMITIR_CAMBIOS_ASERCIONES=1: una persona aprobó el cambio.');
  process.exit(0);
}
console.error('\n✘ Un agente no debe cambiar qué verifica una prueba. Si el cambio es intencional,');
console.error('  que una persona lo revise y lo apruebe (PERMITIR_CAMBIOS_ASERCIONES=1 o la etiqueta "aserciones-revisadas").');
process.exit(2);
