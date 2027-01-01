# Claude Code

Las reglas de este repositorio para cualquier agente están en AGENTS.md:

@AGENTS.md

Además, `.claude/settings.json` define un hook (`scripts/hook-post-edit.js`) que corre solo, sin depender de que el modelo se acuerde:

- Después de cada edición corre la guardia de aserciones y las pruebas `@smoke`.
- El hook no impide ni deshace la edición. Si algo falla, recibes el error: corrígelo, o pide aprobación humana si el cambio de una aserción es intencional.
- No se dispara con archivos modificados desde la terminal. El control que bloquea es el de CI.
