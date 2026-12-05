# Plan de pruebas: checkout

> Paso 1 del flujo. Así se ve la salida del agente **planner** de Playwright
> (`npx playwright init-agents --loop=claude`) después de que QA la revisa.
> El agente propone escenarios; QA decide cuáles son críticos y qué significa "correcto".

- **Aplicación:** tienda demo (`npm start`, http://localhost:3000)
- **Estado:** aprobado por QA
- **Prueba que lo implementa:** `tests/qa-mejorada.spec.ts`

## Escenarios propuestos por el agente

| # | Escenario | Propuesto por | Decisión de QA |
| --- | --- | --- | --- |
| 1 | Comprar un producto con pago contra entrega | Agente | **Crítico.** Va al nivel PR como `@smoke`. |
| 2 | Comprar con el carrito vacío | Agente | Importante. Va al nivel main. |
| 3 | Dejar un campo obligatorio vacío | Agente | Importante. Va al nivel main. |
| 4 | Comprar dos productos distintos | QA | Pendiente. |

## Escenario 1: comprar un producto (crítico)

**Pasos** (los propone y automatiza el agente):

1. Abrir `/producto/camiseta-wcca/`.
2. Hacer clic en "Añadir al carrito".
3. Ir a `/finalizar-compra/` y llenar la facturación.
4. Hacer clic en "Realizar el pedido".

**Qué significa "correcto"** (lo define QA; el agente no lo puede saber):

- La URL termina en `/order-received/<id>/`.
- El pedido existe en la API y su estado es `processing`.
- El pedido tiene 1 unidad del producto.
- El total es precio + envío: `30.00`.
- El stock del producto bajó exactamente en 1.

**Bugs sembrados que esta prueba debe atrapar** (paso 4):

- `stock`: el checkout no descuenta el stock.
- `total`: el envío se cobra dos veces.
