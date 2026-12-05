import { test, expect } from '@playwright/test';
import { ENVIO, PRECIO, PRODUCTO_ID, llenarFacturacion, obtenerPedido, obtenerProducto } from './helpers';

// Acto 3: el mismo flujo que generó la IA, más aserciones de negocio escritas por QA.
// Verifica por la API (con la forma de la REST API de WooCommerce) lo que la pantalla no muestra.
// Plan aprobado por QA: specs/checkout.md (escenario 1, crítico → @smoke).
test('checkout descuenta stock y registra el pedido correcto', { tag: '@smoke' }, async ({ page, request }) => {
  const antes = await obtenerProducto(request, PRODUCTO_ID);

  // ...mismo flujo generado por la IA...
  await page.goto('/producto/camiseta-wcca/');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await page.goto('/finalizar-compra/');
  await llenarFacturacion(page);
  await page.getByRole('button', { name: 'Realizar el pedido' }).click();
  await expect(page).toHaveURL(/order-received\/(\d+)/);
  const orderId = page.url().match(/order-received\/(\d+)/)![1];

  const pedido = await obtenerPedido(request, orderId); // GET /wp-json/wc/v3/orders/:id
  expect(pedido.status, 'estado del pedido').toBe('processing');
  expect(pedido.line_items[0].quantity, 'cantidad comprada').toBe(1);
  expect(pedido.total, 'total del pedido (precio + envío)').toBe((PRECIO + ENVIO).toFixed(2));

  const despues = await obtenerProducto(request, PRODUCTO_ID);
  expect(despues.stock_quantity, 'stock después de la compra').toBe(antes.stock_quantity - 1);
});
