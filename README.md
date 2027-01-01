# Tienda demo · ¿Quién prueba al que prueba?

Repositorio de la charla **“¿Quién prueba al que prueba? QA con agentes de IA en el mundo real”** (Alex Cuadra · ValexWeb).

Documenta y demuestra las buenas prácticas para trabajar con pruebas generadas por IA: cómo hacerlas confiables sin frenar el despliegue. Cada práctica tiene un archivo que la implementa y un comando que la muestra funcionando.

**La guía completa está en [docs/buenas-practicas.md](docs/buenas-practicas.md).**

## Qué hay aquí

- **Una tienda mínima en Node.js**, sin dependencias de runtime. Levanta en un segundo y funciona sin internet.
- **Una API con la forma de WooCommerce:** `/wp-json/wc/v3/products/:id` y `/wp-json/wc/v3/orders/:id`, con los mismos campos (`status`, `total`, `stock_quantity`, `line_items`) y autenticación con claves. Las pruebas son las mismas que escribirías contra una tienda WooCommerce real.
- **Dos bugs sembrados** (`stock` y `total`) que se activan en vivo.
- **Pruebas de Playwright:** la que genera un agente y la que mejora QA.
- **Las protecciones del flujo:** plan aprobado, bugs sembrados, guardia de aserciones, repeticiones, reglas para agentes y CI por niveles.

## Instalación

Requiere Node.js 20 o superior.

```bash
npm install
npx playwright install chromium
npm test
```

## Buenas prácticas demostradas

| Paso del flujo | Práctica | Dónde está | Cómo verla |
| --- | --- | --- | --- |
| 1 · Plan | El agente propone, QA decide qué es crítico y qué es “correcto” | `specs/checkout.md` | Léelo |
| 2 · Generación | Así sale una prueba de un agente: navega bien, verifica poco | `tests/ia-generada.spec.ts` | `npm run test:ia` |
| 3 · Revisión | Aserciones de negocio por la API, no solo la pantalla | `tests/qa-mejorada.spec.ts`, `tests/helpers.ts` | `npm run test:qa` |
| 4 · Bug sembrado | Una prueba que no falla con el bug no protege nada | `scripts/mutantes.js` | `npm run mutantes` |
| 5 · Consistencia | Las pruebas nuevas tienen que pasar 5 de 5 | `package.json` | `npm run test:cambiadas` |
| 6 · Suite | El healer solo toca localizadores, nunca aserciones | `scripts/guardia-aserciones.js` | `npm run guardia:aserciones` |
| Evidencia | Sin traza, captura y video no se acepta el resultado | `playwright.config.ts` | `npm run reporte` |
| Reglas en el repo | Instrucciones para Codex, Grok Build y Claude Code | `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json` | Léelos |
| Revisión humana | Lista de revisión en cada PR | `.github/pull_request_template.md` | Abre un PR |
| Pipeline por niveles | Lo rápido en el PR, lo caro de noche | `.github/workflows/pruebas.yml` | GitHub Actions |

Resultado de `npm run mutantes`:

```
✘ tests/ia-generada.spec.ts              0 %   stock: se escapa · total: se escapa
✓ tests/qa-mejorada.spec.ts            100 %   stock: atrapado · total: atrapado
```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm start` | Levanta la tienda en http://localhost:3000 (`PORT` para cambiarlo). |
| `npm test` | Suite completa. Levanta la tienda si no está corriendo. |
| `npm run test:ia` | Solo la prueba generada por IA. |
| `npm run test:qa` | Solo la prueba mejorada por QA. |
| `npm run test:smoke` | Solo los flujos críticos (`@smoke`): lo que corre en cada PR. |
| `npm run test:cambiadas` | Pruebas nuevas o cambiadas respecto de `origin/main`, 5 veces cada una. |
| `npm run test:consistencia` | Toda la suite, 5 veces. |
| `npm run mutantes` | Reporte de qué bugs sembrados atrapa cada prueba de compra. |
| `npm run mutantes:ci` | Falla si la prueba crítica no atrapa el 100 % de los bugs. |
| `npm run guardia:aserciones` | Falla si se cambió una aserción o un valor esperado, o si se saltó una prueba. |
| `npm run reporte` | Abre el reporte HTML con trazas, capturas y videos. |
| `npm run bug:on` / `bug:off` | Activa o desactiva el bug `stock` en la tienda que está corriendo (`-- total` para el otro). |
| `npm run reset` | Restaura stock y pedidos. |

También puedes arrancar con un bug activo: `BUG=stock npm start` o `BUG=stock npm test`.

## Guion de la demo (unos 5 minutos)

Dos terminales en la carpeta del proyecto. En la primera: `npm start`.

**Acto 1 · La prueba de la IA**

```bash
npm run test:ia
```

Muestra `tests/ia-generada.spec.ts`. Pasa en verde. Pregunta al público qué verifica: solo la URL.

**Acto 2 · Sembramos un bug**

```bash
npm run bug:on
npm run test:ia
```

Sigue en verde. El checkout ya no descuenta el stock y la prueba no se entera.

**Acto 3 · La prueba de QA**

```bash
npm run test:qa
```

Muestra `tests/qa-mejorada.spec.ts`: el mismo flujo, más aserciones de negocio por la API. Falla con `Expected: 9 · Received: 10`.

“La IA aportó la navegación; nosotros aportamos qué significa una compra correcta.”

**Bonus · Las protecciones** (para una versión larga o un taller)

```bash
npm run bug:off
npm run mutantes            # la prueba de la IA: 0 %; la de QA: 100 %
```

Para mostrar la guardia, cambia en `tests/qa-mejorada.spec.ts` la aserción de stock por `toBe(antes.stock_quantity)`, como haría un healer que “arregla” la prueba, y corre `npm run guardia:aserciones`. Después deshaz el cambio.

## Estructura

```
server.js                           Tienda y API con forma de WooCommerce
specs/checkout.md                   Plan de pruebas aprobado por QA (paso 1)
tests/ia-generada.spec.ts           Prueba tal como la generó un agente (paso 2)
tests/qa-mejorada.spec.ts           Prueba con aserciones de negocio, @smoke (paso 3)
tests/checkout-validaciones.spec.ts Escenarios importantes, nivel main
tests/helpers.ts                    llenarFacturacion, obtenerProducto, obtenerPedido
tests/global-setup.ts               Reinicia stock y pedidos al empezar cada corrida
scripts/mutantes.js                 Bugs sembrados: qué atrapa cada prueba (paso 4)
scripts/guardia-aserciones.js       El healer solo toca localizadores (paso 6)
scripts/bug.js                      Activa o desactiva bugs en vivo
AGENTS.md, CLAUDE.md                Reglas para agentes de IA
.claude/settings.json               Hooks de Claude Code
.github/workflows/pruebas.yml       Pipeline por niveles
.github/pull_request_template.md    Lista de revisión del PR
docs/buenas-practicas.md            La guía completa
```

## Notas

- Los datos viven en memoria: al reiniciar la tienda vuelven al estado inicial.
- Las claves de la API son de demo (`ck_demo` / `cs_demo`). Se cambian con `WC_KEY` y `WC_SECRET`.
- Las rutas `/__demo/*` existen solo para controlar la demo; no forman parte de WooCommerce.
- Para usar las pruebas contra un WooCommerce real, cambia `BASE_URL`, `WC_KEY` y `WC_SECRET`, y ajusta `PRODUCTO_ID`, las etiquetas del formulario en `tests/helpers.ts` y el reinicio de `tests/global-setup.ts`.
