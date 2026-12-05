import { test, expect } from '@playwright/test';
import { llenarFacturacion } from './helpers';

// Acto 1: la prueba tal como la generó un agente de IA.
// Navega bien y pasa en verde... pero solo verifica la URL final.
test('checkout de un producto', async ({ page }) => {
  await page.goto('/producto/camiseta-wcca/');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await page.goto('/finalizar-compra/');
  await llenarFacturacion(page);
  await page.getByRole('button', { name: 'Realizar el pedido' }).click();
  await expect(page).toHaveURL(/order-received/); // única verificación
});
