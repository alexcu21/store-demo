// Hook PostToolUse de Claude Code. Corre después de cada edición: no la impide ni la
// deshace. Si algo falla, sale con código 2, el único con el que Claude Code le
// entrega el error al modelo para que lo corrija.

const { spawnSync } = require('node:child_process');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const controles = ['node scripts/guardia-aserciones.js', 'npx playwright test --grep @smoke --reporter=line'];

let fallo = false;
for (const comando of controles) {
  const r = spawnSync(comando, { cwd: raiz, shell: true, encoding: 'utf8' });
  if (r.status !== 0) {
    fallo = true;
    process.stderr.write(`\nFalló: ${comando}\n${r.stdout ?? ''}${r.stderr ?? ''}`);
  }
}
process.exitCode = fallo ? 2 : 0;
