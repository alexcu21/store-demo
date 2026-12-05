import { test, expect } from '@playwright/test';
import { llenarFacturacion } from './helpers';

// Plan aprobado por QA: specs/checkout.md (escenarios 2 y 3, importantes → nivel main).
// No llevan @smoke: no corren en cada PR, sino al hacer merge.

test('con el carrito vacío no se puede finalizar la compra', async ({ page }) => {
  await page.goto('/finalizar-compra/');
  await expect(page.getByText('Tu carrito está vacío.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Realizar el pedido' })).toHaveCount(0);
});

test('un campo obligatorio vacío no crea el pedido', async ({ page }) => {
  await page.goto('/producto/camiseta-wcca/');
  await page.getByRole('button', { name: 'Añadir al carrito' }).click();
  await page.goto('/finalizar-compra/');
  await llenarFacturacion(page);
  await page.getByLabel('Dirección de correo electrónico').fill('');
  await page.getByRole('button', { name: 'Realizar el pedido' }).click();

  // Aserción de negocio: seguimos en el checkout y no hay confirmación de pedido.
  await expect(page).toHaveURL(/\/finalizar-compra\/$/);
  await expect(page.getByText('Tu pedido ha sido recibido')).toHaveCount(0);
});
