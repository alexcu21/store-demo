# Tienda demo · ¿Quién prueba al que prueba?

Tienda mínima en Node.js para la versión extendida de la charla **“¿Quién prueba al que prueba? QA con agentes de IA en el mundo real”** (Alex Cuadra · ValexWeb).

Muestra en vivo por qué una prueba generada por IA puede pasar en verde con un bug, y cómo unas pocas aserciones de negocio escritas por QA lo atrapan.

- **Sin dependencias de runtime:** solo `node:http`. Levanta en un segundo y funciona sin internet.
- **API con la forma de WooCommerce:** expone `/wp-json/wc/v3/products/:id` y `/wp-json/wc/v3/orders/:id`, con los mismos campos (`status`, `total`, `stock_quantity`, `line_items`) y autenticación Basic con claves. La prueba mejorada es la misma que escribirías contra una tienda WooCommerce real.
- **Bugs sembrados que se activan en vivo**, sin tocar código frente al público.

## Requisitos

- Node.js 20 o superior
- Navegador de Playwright: `npx playwright install chromium`

## Instalación

```bash
npm install
npx playwright install chromium
```

## Uso rápido

```bash
npm start        # tienda en http://localhost:3000
npm test         # corre las dos pruebas (levanta la tienda si no está corriendo)
```

| Comando | Qué hace |
| --- | --- |
| `npm start` | Levanta la tienda en el puerto 3000 (`PORT` para cambiarlo). |
| `npm test` | Corre las dos pruebas. |
| `npm run test:ia` | Solo la prueba generada por IA. |
| `npm run test:qa` | Solo la prueba mejorada por QA. |
| `npm run test:consistencia` | Corre todo 5 veces seguidas (paso 5 del flujo). |
| `npm run bug:on` | Activa el bug `stock` en la tienda que está corriendo. |
| `npm run bug:on -- total` | Activa el bug `total`. |
| `npm run bug:off` | Desactiva el bug `stock` (`npm run bug:off -- total` para el otro). |
| `npm run reset` | Restaura stock y pedidos. |

También puedes arrancar con un bug ya activo: `BUG=stock npm start` o `BUG=stock npm test`.

## Bugs sembrados

| Bug | Qué rompe | Lo que ve la prueba de la IA | Lo que ve la prueba de QA |
| --- | --- | --- | --- |
| `stock` | El checkout no descuenta el stock. | ✓ Pasa | ✘ `stock después de la compra` · Expected: 9 · Received: 10 |
| `total` | El envío se cobra dos veces. | ✓ Pasa | ✘ `total del pedido` · Expected: "30.00" · Received: "35.00" |

En los dos casos la pantalla de confirmación se ve normal: por eso la prueba que solo revisa la URL no se entera.

## Guion de la demo (unos 5 minutos)

Abre dos terminales en la carpeta del proyecto.

**Preparación (terminal 1):**

```bash
npm start
```

**Acto 1 · La prueba de la IA (terminal 2):**

```bash
npm run test:ia
```

Muestra `tests/ia-generada.spec.ts`. Pasa en verde. Pregunta al público qué verifica: solo la URL.

**Acto 2 · Sembramos un bug:**

```bash
npm run bug:on
npm run test:ia
```

Sigue en verde. El checkout ya no descuenta el stock y la prueba no se entera. Esto es el paso 4 del flujo: si la prueba no falla con el bug sembrado, no protege nada.

**Acto 3 · La prueba de QA:**

```bash
npm run test:qa
```

Muestra `tests/qa-mejorada.spec.ts`: el mismo flujo, más tres aserciones de negocio por la API. Falla con `Expected: 9 · Received: 10`.

Cierre: “La IA aportó la navegación; nosotros aportamos qué significa una compra correcta.”

**Para terminar:**

```bash
npm run bug:off
npm test             # las dos pruebas vuelven a verde
```

Opcional, para el paso 5 del flujo: `npm run test:consistencia`.

## Estructura

```
server.js                 Tienda y API con forma de WooCommerce
scripts/bug.js            Activa o desactiva bugs y reinicia la tienda
tests/ia-generada.spec.ts Prueba tal como la generó un agente (Acto 1)
tests/qa-mejorada.spec.ts Prueba con aserciones de negocio (Acto 3)
tests/helpers.ts          llenarFacturacion, obtenerProducto, obtenerPedido
tests/global-setup.ts     Reinicia stock y pedidos al empezar cada corrida
playwright.config.ts      Una prueba a la vez, levanta o reutiliza la tienda
```

## Notas

- Los datos viven en memoria: al reiniciar la tienda vuelven al estado inicial.
- Las claves de la API son de demo (`ck_demo` / `cs_demo`). Se cambian con las variables `WC_KEY` y `WC_SECRET`.
- Las rutas `/__demo/*` existen solo para controlar la demo. No forman parte de WooCommerce.
- Para correr las pruebas contra un WooCommerce real, cambia `BASE_URL`, `WC_KEY` y `WC_SECRET`, y ajusta `PRODUCTO_ID`, las etiquetas del formulario en `tests/helpers.ts` y el reinicio de `tests/global-setup.ts`.
