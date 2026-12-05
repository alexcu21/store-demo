# Claude Code

Las reglas de este repositorio para cualquier agente están en AGENTS.md:

@AGENTS.md

Además, `.claude/settings.json` define dos hooks que corren solos, sin depender de que el modelo se acuerde:

- Después de editar una prueba, corre la guardia de aserciones y las pruebas de humo.
- Si la guardia detecta que cambiaste una aserción existente, la edición se marca como bloqueada y debes revertirla o pedir aprobación humana.
