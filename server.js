const { app, db, q, one, run, fail, auth, start } = require('./core');
db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT, price INTEGER, icon TEXT, info TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, uid INTEGER, total INTEGER, address TEXT, items TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);`);
if (!one('SELECT 1 FROM products')) [
  ['Wireless Headphones', 2999, '🎧', '30-hour battery and soft over-ear cushions.'], ['Smart Watch', 4499, '⌚', 'Heart-rate, sleep and step tracking.'],
  ['Running Shoes', 2499, '👟', 'Light, cushioned and breathable.'], ['Travel Backpack', 1799, '🎒', '30 litres with a padded laptop sleeve.'],
  ['Instant Camera', 6999, '📷', 'Prints your photo in seconds.'], ['Desk Lamp', 999, '💡', 'Three colour temperatures, dimmable.'],
  ['Coffee Mug', 399, '☕', 'Ceramic, 350 ml, microwave safe.'], ['Game Controller', 3299, '🎮', 'Wireless, with USB-C charging.']
].forEach(p => run('INSERT INTO products(name,price,icon,info) VALUES(?,?,?,?)', ...p));
app.get('/api/products', (req, res) => res.json(q('SELECT * FROM products')));
app.post('/api/orders', auth, (req, res) => {
  const address = String(req.body.address || '').trim();
  if (address.length < 10 || address.length > 300) fail('Enter your full delivery address');
  const items = Object.entries(req.body.cart || {}).map(([id, qty]) => {
    const p = one('SELECT id,name,price FROM products WHERE id=?', Number(id));
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) fail('Check your cart quantities (1 to 20)');
    return { ...p, qty };
  });
  if (!items.length) fail('Your cart is empty');
  const total = items.reduce((s, i) => s + i.price * i.qty, 0); // price comes from the database, not the browser
  run('INSERT INTO orders(uid,total,address,items) VALUES(?,?,?,?)', req.user.id, total, address, JSON.stringify(items));
  res.json({ total });
});
app.get('/api/orders', auth, (req, res) => res.json(q('SELECT * FROM orders WHERE uid=? ORDER BY id DESC', req.user.id)));
start();
