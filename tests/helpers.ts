import type { APIRequestContext, Page } from '@playwright/test';

// Mismas claves que usarías con la REST API de WooCommerce (aquí son de demo).
const WC_KEY = process.env.WC_KEY || 'ck_demo';
const WC_SECRET = process.env.WC_SECRET || 'cs_demo';
const auth = { Authorization: `Basic ${Buffer.from(`${WC_KEY}:${WC_SECRET}`).toString('base64')}` };

export const PRODUCTO_ID = 1; // Camiseta WCCA, US$ 25.00
export const PRECIO = 25;
export const ENVIO = 5;

export async function llenarFacturacion(page: Page) {
  await page.getByLabel('Nombre').fill('Ada');
  await page.getByLabel('Apellidos').fill('Lovelace');
  await page.getByLabel('Dirección de la calle').fill('Del Árbol de la Vida, 2c al sur');
  await page.getByLabel('Localidad / Ciudad').fill('Managua');
  await page.getByLabel('Dirección de correo electrónico').fill('ada@example.com');
}

export async function obtenerProducto(request: APIRequestContext, id: number) {
  const res = await request.get(`/wp-json/wc/v3/products/${id}`, { headers: auth });
  if (!res.ok()) throw new Error(`GET producto ${id} respondió ${res.status()}`);
  return res.json() as Promise<{ id: number; price: string; stock_quantity: number }>;
}

export async function obtenerPedido(request: APIRequestContext, id: string | number) {
  const res = await request.get(`/wp-json/wc/v3/orders/${id}`, { headers: auth });
  if (!res.ok()) throw new Error(`GET pedido ${id} respondió ${res.status()}`);
  return res.json() as Promise<{
    id: number;
    status: string;
    total: string;
    line_items: { product_id: number; quantity: number }[];
  }>;
}
