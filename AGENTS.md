# Reglas para agentes de IA en este repositorio

Este archivo lo leen Codex, Grok Build y otros agentes que siguen la convención AGENTS.md. Claude Code lo carga desde `CLAUDE.md`.

Las reglas viven aquí, en el repo, y no en el prompt: así aplican a cada sesión y a cada persona del equipo.

## Comandos

- Instalar: `npm install && npx playwright install chromium`
- Levantar la tienda: `npm start` (http://localhost:3000)
- Pruebas de humo (flujos críticos): `npm run test:smoke`
- Pruebas nuevas o cambiadas, 5 veces: `npm run test:cambiadas`
- Suite completa: `npm test`
- Bugs sembrados: `npm run mutantes:ci`
- Guardia de aserciones: `npm run guardia:aserciones`

## Al escribir pruebas

1. **Parte de un plan aprobado.** Antes de generar una prueba, busca su escenario en `specs/`. Si no existe, propón el plan en `specs/` y detente: QA decide qué es crítico.
2. **Verifica el negocio, no solo la pantalla.** Una prueba de flujo debe comprobar el resultado por la API (`tests/helpers.ts`): estado del pedido, total, stock. Una URL o un texto en pantalla no bastan.
3. **Localizadores por rol, etiqueta o texto visible** (`getByRole`, `getByLabel`, `getByText`). Nada de XPath ni selectores CSS frágiles. Nada de `waitForTimeout`.
4. **Datos propios:** cada prueba funciona sola y en cualquier orden. Compara contra lo que leíste al empezar (stock antes y después), no contra números fijos de la base.
5. **Marca con `@smoke`** solo los escenarios que el plan marca como críticos.

## Al reparar pruebas (healer)

- **Solo puedes cambiar localizadores y pasos de navegación.**
- **Nunca quites ni cambies una sentencia `expect(...)` ni un valor esperado, ni saltes una prueba.** Si una aserción falla, el problema puede ser un bug real: repórtalo, no lo "arregles" en la prueba.
- `npm run guardia:aserciones` falla si eso ocurre. No lo desactives. Que pase no significa que el cambio esté bien: no lo detecta todo.

## Qué significa "terminado"

Una tarea de pruebas está terminada solo cuando:

- [ ] `npm run test:cambiadas` pasa 5 de 5.
- [ ] `npm run mutantes:ci` pasa: la prueba atrapa los bugs sembrados.
- [ ] `npm run guardia:aserciones` pasa.
- [ ] Pegaste en el PR la salida de esos comandos como evidencia. Sin evidencia no se acepta el resultado.

Ningún agente aprueba su propia prueba: la aprobación final es de una persona en el PR.
