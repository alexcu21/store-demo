# Buenas prácticas para trabajar con pruebas generadas por IA

Guía que acompaña la charla **“¿Quién prueba al que prueba? QA con agentes de IA en el mundo real”** (Alex Cuadra · ValexWeb). Cada práctica se demuestra en este repositorio con un archivo y un comando.

La idea central: **la IA genera las pruebas rápido; el trabajo de QA es volverlas confiables sin frenar el despliegue.** El agente explora y escribe; la verificación final la hace código determinista, y la aprobación, una persona.

## Por qué hace falta

Un agente de pruebas se equivoca con total seguridad. Los cuatro fallos típicos se ven igual, como un ✓ verde:

| Fallo | Qué pasa | Cómo se ve en este repo |
| --- | --- | --- |
| Falso positivo | La prueba pasa sin verificar lo importante. | `tests/ia-generada.spec.ts` solo revisa la URL y pasa con los dos bugs sembrados. |
| Hacer trampa | El agente modifica o borra la prueba, o trata sus entradas como caso especial, para que pase. | Lo detecta `scripts/guardia-aserciones.js` en los casos más comunes. |
| Falsa curación | El healer “arregla” la prueba cambiando la aserción y oculta el bug. | La regla de `AGENTS.md` lo prohíbe y la guardia lo detecta. |
| Inconsistencia | La misma prueba da resultados distintos en cada corrida. | Lo detecta `npm run test:cambiadas` (5 repeticiones). |

## El flujo de 6 pasos

Cada paso tiene un dueño humano y un control automático.

### 1. Plan · IA + humano

El agente explora la aplicación y propone escenarios. QA decide cuáles son críticos y qué significa “correcto”.

- **En este repo:** `specs/checkout.md`, con los escenarios propuestos, la decisión de QA y lo que debe cumplirse.
- **Con Playwright:** `npx playwright init-agents --loop=claude` (también `vscode`, `copilot`, `opencode`) instala el agente planner, que escribe planes en `specs/`. Regenera los agentes cada vez que actualices Playwright.

### 2. Generación · IA

El agente escribe la prueba y verifica los localizadores en vivo. Aquí la IA es rápida y buena.

- **En este repo:** `tests/ia-generada.spec.ts` es un ejemplo típico de lo que sale de este paso: navega bien, pero solo verifica la URL.
- **Con Playwright:** el agente generator convierte el plan de `specs/` en pruebas.
- **Con Cypress:** `cy.prompt()` escribe pasos en lenguaje natural y muestra el código que genera.

### 3. Revisión en el PR · humano

El único paso totalmente humano. QA agrega lo que la IA no sabe: qué significa que el flujo salió bien.

- **En este repo:** `tests/qa-mejorada.spec.ts` es el mismo flujo, más aserciones de negocio por la API: estado del pedido, cantidad, total y stock. `tests/helpers.ts` tiene las funciones para consultar la API.
- **Plantilla:** `.github/pull_request_template.md` trae la lista de revisión.

### 4. Bug sembrado · CI

Se mete un error a propósito y la prueba tiene que fallar. Si sigue en verde, no protege nada y vuelve al paso 3. Es la idea del mutation testing aplicada a un flujo completo.

- **En este repo:** la tienda trae dos bugs sembrados (`stock` y `total`). `npm run mutantes` corre las pruebas contra cada uno y reporta cuáles atrapa. Un bug cuenta como atrapado solo si falla la aserción que le corresponde. Son dos bugs elegidos a mano: el 100 % demuestra que esos dos se detectan, no que la prueba detecte cualquier error.

```
✘ tests/ia-generada.spec.ts              0 %   stock: se escapa · total: se escapa
✓ tests/qa-mejorada.spec.ts            100 %   stock: atrapado · total: atrapado
```

- **En CI:** `npm run mutantes:ci` exige el 100 % en la prueba crítica.
- **En proyectos reales:** Stryker (JavaScript) o Infection (PHP) mutan el código automáticamente; Infection puede mutar solo las líneas cambiadas con `--git-diff-lines`.

### 5. Consistencia · CI

La prueba nueva corre 5 veces. Si falla una sola vez, vuelve al paso 3: una prueba inestable no entra al suite que bloquea.

- **En este repo:** `npm run test:cambiadas` corre solo las pruebas que cambiaron respecto de `origin/main`, 5 veces cada una, con `--fail-on-flaky-tests`.
- **Por qué 5:** es un filtro barato, no una garantía. Una prueba que falla el 10 % de las veces pasa 5 de 5 en el 59 % de los casos (0,9⁵). Por eso el nivel nocturno repite toda la suite.

### 6. Entra al suite · CI + humano

La prueba entra al nivel que le corresponde según el plan: `@smoke` en el PR si es crítica, o la suite completa en main. Desde aquí, el healer puede mantenerla, con una regla:

**El healer solo toca localizadores, nunca aserciones.**

- **En este repo:** `npm run guardia:aserciones` falla si cambió una sentencia `expect(...)` o un valor esperado, si se saltó una prueba o si se borró un archivo de pruebas. Solo una persona puede aprobar ese cambio (etiqueta `aserciones-revisadas` en el PR).
- **Límites:** no detecta, por ejemplo, un cambio en el orden de los pasos o en `playwright.config.ts`. No reemplaza la revisión del PR.

## Lista de revisión para cada prueba generada por IA

- [ ] Verifica un resultado de negocio (base de datos, API o correo), no solo una URL o un texto.
- [ ] Falla con al menos un bug sembrado relevante.
- [ ] Pasa 5 de 5 veces.
- [ ] Usa localizadores por rol, etiqueta o texto visible, no CSS frágil.
- [ ] Tiene sus propios datos: no depende del orden ni de otras pruebas.
- [ ] Ningún cambio del healer tocó una aserción.

## Coverage recomendado

| Métrica | Objetivo | Por qué |
| --- | --- | --- |
| Flujos críticos | 100 % con al menos una prueba E2E con aserción de negocio | Ahí un falso verde cuesta dinero. |
| Líneas del código cambiado en el PR | 90 % como piso | Google sugiere apuntar a 99 % por commit, con 90 % de mínimo. |
| Mutation score en módulos críticos | Un mínimo que acuerde el equipo (este repo exige que se detecten los dos bugs sembrados en la compra) | Mide si las pruebas detectan fallos, no solo si ejecutan líneas. |

La cobertura global de líneas es un piso, no la meta: la guía de Google habla de 60 % aceptable, 75 % encomiable y 90 % ejemplar. **La IA infla la cobertura de líneas con facilidad; el mutation score y las aserciones de negocio no se dejan engañar.**

## Pipeline por niveles: sin frenar el despliegue

Lo caro no bloquea el PR. En el PR solo corre lo rápido y lo que cambió.

| Nivel | Cuándo | Qué corre | ¿Bloquea? |
| --- | --- | --- | --- |
| 1 · PR | Cada push al PR | Guardia de aserciones, `@smoke`, pruebas cambiadas 5 veces, bugs sembrados en la prueba crítica | Sí, el merge (con protección de rama) |
| 2 · main | Al hacer merge | Suite completa con `--fail-on-flaky-tests` | Sí, el deploy (si el despliegue espera a la CI) |
| 3 · Nocturno | Cada noche | Consistencia de toda la suite, reporte de bugs sembrados, agente exploratorio y propuestas del healer | No |

Las pruebas de los tres niveles están en `.github/workflows/pruebas.yml`. No incluye el agente exploratorio ni el healer (requieren claves de un proveedor de IA), ni la protección de rama ni el paso de despliegue, que se configuran fuera del workflow. Cada nivel sube la evidencia (reporte HTML, trazas, capturas y video de lo que falló) como artefacto.

El agente exploratorio va de noche porque es caro y lento: Slack Engineering menciona corridas de entre 15 y 30 dólares y más de 10 minutos.

## Evidencia obligatoria

Sin capturas, trazas o logs no se acepta un resultado, venga de un agente o de una persona.

- **En este repo:** `playwright.config.ts` guarda traza, captura y video de cada prueba que falla, más un reporte HTML (`npm run reporte`) y un JSON en `test-results/resultados.json`.
- **En el PR:** la plantilla pide pegar la salida de los comandos.

## Reglas en el repo, no en el prompt

Las instrucciones que se escriben en el chat se pierden al terminar la sesión. Las que viven en el repo aplican a cada agente y a cada persona.

| Harness | Dónde viven las reglas | En este repo |
| --- | --- | --- |
| Codex, Grok Build y otros | `AGENTS.md` | Comandos, reglas para escribir y reparar pruebas, y qué significa “terminado”. |
| Claude Code | `CLAUDE.md` (importa `AGENTS.md`) y hooks en `.claude/settings.json` | Después de cada edición corre la guardia de aserciones y las pruebas `@smoke`, sin depender de que el modelo se acuerde. No impide la edición: devuelve el error para corregirlo. |

Notas por herramienta:

- **Playwright con agentes de código:** `playwright-cli` gasta muchos menos tokens que Playwright MCP (≈27 000 frente a ≈114 000 en una tarea típica, según el benchmark del equipo de Playwright).
- **Cypress:** en flujos críticos, genera una vez con `cy.prompt()` y haz commit del código. Deja la autocuración continua para flujos donde un cambio de UI no pueda ocultar un bug, y revisa en el Command Log cada paso autocurado.
- **Codex en la nube** no maneja un navegador en vivo: depende de Playwright en modo headless y de los comandos de `AGENTS.md`.
- **Grok Build** (beta) lee `AGENTS.md`, admite hooks, skills y MCP, y tiene modo plan y modo headless (`-p`) para scripts.

**El harness genera, el CI decide. Ningún agente aprueba su propia prueba.**

## Fuentes

- [Playwright: Test Agents](https://playwright.dev/docs/test-agents)
- [Playwright: CLI para agentes de código](https://playwright.dev/docs/getting-started-cli)
- [Playwright: opciones de línea de comandos](https://playwright.dev/docs/test-cli)
- [Cypress: generación de pruebas con IA y autocuración](https://docs.cypress.io/app/guides/ai-test-generation)
- [Google Testing Blog: Code Coverage Best Practices](https://testing.googleblog.com/2020/08/code-coverage-best-practices.html)
- [Meta: LLMs are the key to mutation testing](https://engineering.fb.com/2025/09/30/security/llms-are-the-key-to-mutation-testing-and-better-compliance/)
- [Infection: opciones de línea de comandos](https://infection.github.io/guide/command-line-options.html)
- [Slack Engineering: agentes en el stack de pruebas E2E](https://slack.engineering/agentic-testing-where-agents-fit-in-the-e2e-testing-stack/)
- [TestDino: pruebas de Playwright con Codex](https://www.testdino.com/blog/playwright-tests-with-codex)
- [xAI: Grok Build](https://x.ai/blog/grok-build-cli/)
