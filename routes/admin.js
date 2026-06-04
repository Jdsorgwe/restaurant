const router = require('express').Router();
const db = require('../database');
const { adminMiddleware } = require('../middleware/auth');

// Dashboard stats
router.get('/stats', adminMiddleware, (req, res) => {
  const totalOrders    = db.prepare("SELECT COUNT(*) as c FROM orders").get().c;
  const totalRevenue   = db.prepare("SELECT COALESCE(SUM(total),0) as r FROM orders WHERE payment='paid'").get().r;
  const totalCustomers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='customer'").get().c;
  const totalItems     = db.prepare("SELECT COUNT(*) as c FROM menu_items").get().c;
  const pendingOrders  = db.prepare("SELECT COUNT(*) as c FROM orders WHERE status='pending'").get().c;
  const todayRevenue   = db.prepare(`
    SELECT COALESCE(SUM(total),0) as r FROM orders
    WHERE payment='paid' AND DATE(created_at) = DATE('now')
  `).get().r;
  const recentOrders = db.prepare(`
    SELECT o.id, o.total, o.status, o.created_at, u.name as customer
    FROM orders o JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();
  const topItems = db.prepare(`
    SELECT oi.name, SUM(oi.quantity) as total_sold
    FROM order_items oi GROUP BY oi.name ORDER BY total_sold DESC LIMIT 5
  `).all();

  res.json({ totalOrders, totalRevenue, totalCustomers, totalItems, pendingOrders, todayRevenue, recentOrders, topItems });
});

// Get all users
router.get('/users', adminMiddleware, (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, phone, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

// Get all menu items (including unavailable)
router.get('/menu', adminMiddleware, (req, res) => {
  const items = db.prepare(`
    SELECT m.*, c.name as category_name FROM menu_items m
    LEFT JOIN categories c ON m.category_id = c.id
    ORDER BY m.category_id, m.name
  `).all();
  res.json(items);
});

// Toggle item availability
router.patch('/menu/:id/toggle', adminMiddleware, (req, res) => {
  const item = db.prepare('SELECT available FROM menu_items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE menu_items SET available = ? WHERE id = ?').run(item.available ? 0 : 1, req.params.id);
  res.json({ success: true, available: !item.available });
});

module.exports = router;
