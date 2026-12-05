// Tienda demo para la charla "¿Quién prueba al que prueba?".
// Imita la forma de la REST API de WooCommerce (/wp-json/wc/v3/...) para que
// las pruebas sean las mismas que escribirías contra una tienda real.
// Sin dependencias: solo node:http.

const http = require('node:http');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 3000);
const WC_KEY = process.env.WC_KEY || 'ck_demo';
const WC_SECRET = process.env.WC_SECRET || 'cs_demo';
const SHIPPING = 5;

// Bugs que se pueden sembrar para la demo:
//   stock  -> el checkout no descuenta el stock
//   total  -> el envío se cobra dos veces en el total
const KNOWN_BUGS = ['stock', 'total'];
const bugs = new Set(
  (process.env.BUG || '').split(',').map((b) => b.trim()).filter((b) => KNOWN_BUGS.includes(b))
);

const INITIAL_PRODUCTS = [
  { id: 1, slug: 'camiseta-wcca', name: 'Camiseta WCCA', price: 25, stock_quantity: 10 },
  { id: 2, slug: 'taza-valexweb', name: 'Taza ValexWeb', price: 12, stock_quantity: 20 },
];

let products;
let orders;
function reset() {
  products = INITIAL_PRODUCTS.map((p) => ({ ...p }));
  orders = [];
}
reset();

// ---------- utilidades ----------
const money = (n) => n.toFixed(2);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function getCart(req) {
  try {
    const cart = JSON.parse(parseCookies(req).cart || '{}');
    return cart && typeof cart === 'object' ? cart : {};
  } catch {
    return {};
  }
}

function setCart(res, cart) {
  res.setHeader('Set-Cookie', `cart=${encodeURIComponent(JSON.stringify(cart))}; Path=/; HttpOnly; SameSite=Lax`);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(data)));
  });
}

function send(res, status, body, type = 'text/html; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
}

function json(res, status, data) {
  send(res, status, JSON.stringify(data, null, 2), 'application/json; charset=utf-8');
}

function redirect(res, location) {
  res.writeHead(303, { Location: location });
  res.end();
}

function layout(title, body) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(title)} · Tienda demo</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;background:#0d1316;color:#eaf0f2}
  a{color:#00c5bf} h1{font-size:28px} .muted{color:#94a5ad}
  button{background:#00c5bf;color:#031314;border:0;border-radius:8px;padding:12px 20px;font-weight:700;cursor:pointer}
  label{display:block;margin:12px 0 4px} input{width:100%;padding:10px;border-radius:6px;border:1px solid #1e2a30;background:#050708;color:#eaf0f2}
  table{width:100%;border-collapse:collapse} td,th{padding:8px;border-bottom:1px solid #1e2a30;text-align:left}
  nav{display:flex;gap:16px;margin-bottom:24px}
</style></head>
<body><nav><a href="/">Tienda</a><a href="/carrito/">Carrito</a></nav>
${body}
</body></html>`;
}

function cartLines(cart) {
  return Object.entries(cart)
    .map(([id, qty]) => ({ product: products.find((p) => p.id === Number(id)), qty: Number(qty) }))
    .filter((l) => l.product && l.qty > 0);
}

// ---------- API con forma de WooCommerce ----------
function authorized(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [key, secret] = Buffer.from(h.slice(6), 'base64').toString().split(':');
  return key === WC_KEY && secret === WC_SECRET;
}

function productJson(p) {
  return { id: p.id, name: p.name, slug: p.slug, price: money(p.price), manage_stock: true, stock_quantity: p.stock_quantity };
}

// ---------- rutas ----------
async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;
  const method = req.method;

  // API REST (requiere claves, como WooCommerce)
  if (path.startsWith('/wp-json/wc/v3/')) {
    if (!authorized(req)) return json(res, 401, { code: 'woocommerce_rest_cannot_view', message: 'Lo siento, no puedes ver esto.' });
    let m;
    if (method === 'GET' && (m = path.match(/^\/wp-json\/wc\/v3\/products\/(\d+)$/))) {
      const p = products.find((x) => x.id === Number(m[1]));
      return p ? json(res, 200, productJson(p)) : json(res, 404, { code: 'woocommerce_rest_product_invalid_id' });
    }
    if (method === 'GET' && path === '/wp-json/wc/v3/products') return json(res, 200, products.map(productJson));
    if (method === 'GET' && (m = path.match(/^\/wp-json\/wc\/v3\/orders\/(\d+)$/))) {
      const o = orders.find((x) => x.id === Number(m[1]));
      return o ? json(res, 200, o) : json(res, 404, { code: 'woocommerce_rest_shop_order_invalid_id' });
    }
    return json(res, 404, { code: 'rest_no_route' });
  }

  // Controles de la demo (solo para la charla)
  if (path === '/__demo/state' && method === 'GET') return json(res, 200, { bugs: [...bugs], products: products.map(productJson), orders: orders.length });
  if (path === '/__demo/reset' && method === 'POST') { reset(); return json(res, 200, { ok: true }); }
  if (path === '/__demo/bug' && method === 'POST') {
    const name = url.searchParams.get('name');
    const on = url.searchParams.get('on') !== 'false';
    if (!KNOWN_BUGS.includes(name)) return json(res, 400, { error: `Bug desconocido. Usa: ${KNOWN_BUGS.join(', ')}` });
    on ? bugs.add(name) : bugs.delete(name);
    return json(res, 200, { bugs: [...bugs] });
  }

  // Catálogo
  if (path === '/' && method === 'GET') {
    const items = products.map((p) => `<li><a href="/producto/${p.slug}/">${esc(p.name)}</a> · US$ ${money(p.price)} <span class="muted">(${p.stock_quantity} en stock)</span></li>`).join('');
    return send(res, 200, layout('Tienda', `<h1>Tienda demo</h1><ul>${items}</ul>`));
  }

  // Producto
  let m = path.match(/^\/producto\/([a-z0-9-]+)\/?$/);
  if (m && method === 'GET') {
    const p = products.find((x) => x.slug === m[1]);
    if (!p) return send(res, 404, layout('No encontrado', '<h1>Producto no encontrado</h1>'));
    return send(res, 200, layout(p.name, `<h1>${esc(p.name)}</h1>
<p>US$ ${money(p.price)}</p><p class="muted">${p.stock_quantity} disponibles</p>
<form method="post" action="/carrito/agregar"><input type="hidden" name="product_id" value="${p.id}">
<button type="submit">Añadir al carrito</button></form>`));
  }

  // Añadir al carrito
  if (path === '/carrito/agregar' && method === 'POST') {
    const body = await readBody(req);
    const id = Number(body.get('product_id'));
    const p = products.find((x) => x.id === id);
    if (!p) return redirect(res, '/');
    const cart = getCart(req);
    cart[id] = (Number(cart[id]) || 0) + 1;
    setCart(res, cart);
    return redirect(res, '/carrito/');
  }

  // Carrito
  if (path === '/carrito/' && method === 'GET') {
    const lines = cartLines(getCart(req));
    if (!lines.length) return send(res, 200, layout('Carrito', '<h1>Carrito</h1><p>Tu carrito está vacío.</p>'));
    const rows = lines.map((l) => `<tr><td>${esc(l.product.name)}</td><td>${l.qty}</td><td>US$ ${money(l.product.price * l.qty)}</td></tr>`).join('');
    return send(res, 200, layout('Carrito', `<h1>Carrito</h1><table><tr><th>Producto</th><th>Cantidad</th><th>Subtotal</th></tr>${rows}</table>
<p><a href="/finalizar-compra/">Finalizar compra</a></p>`));
  }

  // Checkout
  if (path === '/finalizar-compra/' && method === 'GET') {
    const lines = cartLines(getCart(req));
    if (!lines.length) return send(res, 200, layout('Finalizar compra', '<h1>Finalizar compra</h1><p>Tu carrito está vacío.</p>'));
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    return send(res, 200, layout('Finalizar compra', `<h1>Finalizar compra</h1>
<form method="post" action="/finalizar-compra/">
<label for="billing_first_name">Nombre</label><input id="billing_first_name" name="billing_first_name" required>
<label for="billing_last_name">Apellidos</label><input id="billing_last_name" name="billing_last_name" required>
<label for="billing_address_1">Dirección de la calle</label><input id="billing_address_1" name="billing_address_1" required>
<label for="billing_city">Localidad / Ciudad</label><input id="billing_city" name="billing_city" required>
<label for="billing_email">Dirección de correo electrónico</label><input id="billing_email" name="billing_email" type="email" required>
<p>Subtotal: US$ ${money(subtotal)} · Envío: US$ ${money(SHIPPING)}</p>
<p class="muted">Pago: contra reembolso</p>
<button type="submit">Realizar el pedido</button></form>`));
  }

  if (path === '/finalizar-compra/' && method === 'POST') {
    const body = await readBody(req);
    const lines = cartLines(getCart(req));
    if (!lines.length) return redirect(res, '/carrito/');
    for (const f of ['billing_first_name', 'billing_last_name', 'billing_address_1', 'billing_city', 'billing_email']) {
      if (!body.get(f)) return send(res, 400, layout('Error', `<h1>Falta un dato obligatorio</h1><p>${esc(f)}</p>`));
    }
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const shipping = bugs.has('total') ? SHIPPING * 2 : SHIPPING;
    const order = {
      id: 1000 + orders.length + 1,
      status: 'processing',
      currency: 'USD',
      payment_method: 'cod',
      shipping_total: money(SHIPPING),
      total: money(subtotal + shipping),
      billing: { first_name: body.get('billing_first_name'), last_name: body.get('billing_last_name'), email: body.get('billing_email') },
      line_items: lines.map((l) => ({ product_id: l.product.id, name: l.product.name, quantity: l.qty, total: money(l.product.price * l.qty) })),
    };
    orders.push(order);
    if (!bugs.has('stock')) {
      for (const l of lines) l.product.stock_quantity -= l.qty;
    }
    setCart(res, {});
    return redirect(res, `/finalizar-compra/order-received/${order.id}/`);
  }

  m = path.match(/^\/finalizar-compra\/order-received\/(\d+)\/?$/);
  if (m && method === 'GET') {
    const o = orders.find((x) => x.id === Number(m[1]));
    if (!o) return send(res, 404, layout('No encontrado', '<h1>Pedido no encontrado</h1>'));
    return send(res, 200, layout('Pedido recibido', `<h1>Pedido recibido</h1>
<p>Gracias. Tu pedido ha sido recibido.</p><p>Número de pedido: ${o.id} · Total: US$ ${o.total}</p>`));
  }

  return send(res, 404, layout('No encontrado', '<h1>Página no encontrada</h1>'));
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    send(res, 500, 'Error interno');
  });
});

server.listen(PORT, () => {
  console.log(`Tienda demo en http://localhost:${PORT}`);
  console.log(`Bugs activos: ${bugs.size ? [...bugs].join(', ') : 'ninguno'}`);
});
