import type { FullConfig } from '@playwright/test';

// Deja la tienda en su estado inicial (stock y pedidos) al empezar cada corrida,
// para que la demo muestre siempre los mismos números. No toca los bugs activos.
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL;
  await fetch(`${baseURL}/__demo/reset`, { method: 'POST' });
}
