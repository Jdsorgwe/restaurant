const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/menu',    require('./routes/menu'));
app.use('/api/orders',  require('./routes/orders'));
app.use('/api/admin',   require('./routes/admin'));

// Serve frontend pages
app.get('/',          (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));
app.get('/menu',      (req, res) => res.sendFile(path.join(__dirname, 'public/menu.html')));
app.get('/cart',      (req, res) => res.sendFile(path.join(__dirname, 'public/cart.html')));
app.get('/login',     (req, res) => res.sendFile(path.join(__dirname, 'public/login.html')));
app.get('/register',  (req, res) => res.sendFile(path.join(__dirname, 'public/register.html')));
app.get('/orders',    (req, res) => res.sendFile(path.join(__dirname, 'public/orders.html')));
app.get('/admin',     (req, res) => res.sendFile(path.join(__dirname, 'public/admin.html')));

app.listen(PORT, () => {
  console.log(`\n🍽️  Restaurant App running at http://localhost:${PORT}`);
  console.log(`👤  Admin login: admin@restaurant.com / admin123\n`);
});
