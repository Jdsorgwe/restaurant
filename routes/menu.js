const router = require('express').Router();
const db = require('../database');
const { adminMiddleware } = require('../middleware/auth');

// Get all categories
router.get('/categories', (req, res) => {
  const cats = db.prepare('SELECT * FROM categories').all();
  res.json(cats);
});

// Get all menu items (optionally filter by category)
router.get('/items', (req, res) => {
  const { category, search } = req.query;
  let query = `
    SELECT m.*, c.name as category_name, c.icon as category_icon
    FROM menu_items m LEFT JOIN categories c ON m.category_id = c.id
    WHERE m.available = 1
  `;
  const params = [];
  if (category) { query += ' AND m.category_id = ?'; params.push(category); }
  if (search)   { query += ' AND m.name LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY m.category_id, m.name';
  res.json(db.prepare(query).all(...params));
});

// Get single item
router.get('/items/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

// ── Admin only ──────────────────────────────────
// Add menu item
router.post('/items', adminMiddleware, (req, res) => {
  const { name, description, price, category_id, image, available } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price required' });
  const result = db.prepare(
    'INSERT INTO menu_items (name, description, price, category_id, image, available) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, description || '', parseFloat(price), category_id || 1, image || '🍽️', available !== false ? 1 : 0);
  res.json({ success: true, id: result.lastInsertRowid });
});

// Update menu item
router.put('/items/:id', adminMiddleware, (req, res) => {
  const { name, description, price, category_id, image, available } = req.body;
  db.prepare(
    'UPDATE menu_items SET name=?, description=?, price=?, category_id=?, image=?, available=? WHERE id=?'
  ).run(name, description, parseFloat(price), category_id, image, available ? 1 : 0, req.params.id);
  res.json({ success: true });
});

// Delete menu item
router.delete('/items/:id', adminMiddleware, (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
