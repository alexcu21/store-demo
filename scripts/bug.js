// Activa o desactiva un bug sembrado en la tienda que ya está corriendo.
// Uso:
//   npm run bug:on            -> activa el bug "stock"
//   npm run bug:on -- total   -> activa el bug "total"
//   npm run bug:off           -> desactiva el bug "stock"
//   npm run reset             -> restaura stock y pedidos

const base = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
const [action = 'on', name = 'stock'] = process.argv.slice(2);

async function main() {
  const url = action === 'reset'
    ? `${base}/__demo/reset`
    : `${base}/__demo/bug?name=${encodeURIComponent(name)}&on=${action !== 'off'}`;
  const res = await fetch(url, { method: 'POST' });
  console.log(res.status, await res.text());
  if (!res.ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(`No pude conectar con ${base}. ¿Está corriendo la tienda (npm start)?`);
  console.error(err.message);
  process.exitCode = 1;
});
