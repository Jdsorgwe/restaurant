const router = require('express').Router();
const db = require('../database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Place an order
router.post('/', authMiddleware, (req, res) => {
  const { items, address, note, payment } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'No items in order' });

  // Verify items and compute total
  let total = 0;
  const verified = [];
  for (const item of items) {
    const menuItem = db.prepare('SELECT * FROM menu_items WHERE id = ? AND available = 1').get(item.id);
    if (!menuItem) return res.status(400).json({ error: `Item ${item.id} not available` });
    total += menuItem.price * item.quantity;
    verified.push({ ...menuItem, quantity: item.quantity });
  }

  // Create order
  const order = db.prepare(
    'INSERT INTO orders (user_id, total, address, note, payment) VALUES (?, ?, ?, ?, ?)'
  ).run(req.user.id, total, address || '', note || '', payment || 'cash');

  // Insert order items
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, item_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)'
  );
  verified.forEach(i => insertItem.run(order.lastInsertRowid, i.id, i.name, i.price, i.quantity));

  res.json({ success: true, orderId: order.lastInsertRowid, total });
});

// Get current user's orders
router.get('/my', authMiddleware, (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, GROUP_CONCAT(oi.name || ' x' || oi.quantity, ', ') as items_summary
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all(req.user.id);
  res.json(orders);
});

// Get single order with items
router.get('/:id', authMiddleware, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.user_id !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Not your order' });

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
  res.json({ ...order, items });
});

// ── Admin ──────────────────────────────────────
// Get all orders
router.get('/', adminMiddleware, (req, res) => {
  const { status } = req.query;
  let query = `
    SELECT o.*, u.name as customer_name, u.email as customer_email,
           GROUP_CONCAT(oi.name || ' x' || oi.quantity, ', ') as items_summary
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
  `;
  const params = [];
  if (status) { query += ' WHERE o.status = ?'; params.push(status); }
  query += ' GROUP BY o.id ORDER BY o.created_at DESC';
  res.json(db.prepare(query).all(...params));
});

// Update order status (admin)
router.patch('/:id/status', adminMiddleware, (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Update payment status (admin)
router.patch('/:id/payment', adminMiddleware, (req, res) => {
  const { payment } = req.body;
  db.prepare('UPDATE orders SET payment = ? WHERE id = ?').run(payment, req.params.id);
  res.json({ success: true });
});

module.exports = router;
