const fs   = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, 'db.json');

// ── Default seed data ─────────────────────────────────────
const DEFAULT = {
  users: [
    { id:1, name:'Admin', email:'admin@restaurant.com', password: bcrypt.hashSync('admin123',10), role:'admin', phone:'', created_at: new Date().toISOString() },
    { id:2, name:'John Doe', email:'john@example.com', password: bcrypt.hashSync('user123',10), role:'customer', phone:'', created_at: new Date().toISOString() }
  ],
  categories: [
    {id:1,name:'Starters',icon:'🥗'},{id:2,name:'Main Course',icon:'🍛'},
    {id:3,name:'Grills',icon:'🔥'},{id:4,name:'Burgers',icon:'🍔'},
    {id:5,name:'Drinks',icon:'🥤'},{id:6,name:'Desserts',icon:'🍰'}
  ],
  menu_items: [
    {id:1,name:'Spring Rolls',description:'Crispy golden rolls with veggie filling',price:1800,category_id:1,image:'🥢',available:1},
    {id:2,name:'Chicken Wings',description:'6 pcs spicy buffalo wings with dip',price:2500,category_id:1,image:'🍗',available:1},
    {id:3,name:'Pepper Soup',description:'Spicy catfish pepper soup with yam',price:3200,category_id:2,image:'🫕',available:1},
    {id:4,name:'Jollof Rice',description:'Nigerian-style smoky jollof with chicken',price:3500,category_id:2,image:'🍚',available:1},
    {id:5,name:'Fried Rice',description:'Party fried rice with vegetables & protein',price:3200,category_id:2,image:'🍳',available:1},
    {id:6,name:'Egusi Soup',description:'Rich melon seed soup with assorted meat',price:4000,category_id:2,image:'🥘',available:1},
    {id:7,name:'Grilled Chicken',description:'Half chicken marinated & charcoal grilled',price:5500,category_id:3,image:'🍖',available:1},
    {id:8,name:'Suya Platter',description:'Spiced beef suya with onions & tomatoes',price:4500,category_id:3,image:'🥩',available:1},
    {id:9,name:'Grilled Fish',description:'Whole tilapia with pepper sauce',price:6000,category_id:3,image:'🐟',available:1},
    {id:10,name:'Classic Burger',description:'Beef patty, lettuce, tomato, cheddar',price:3000,category_id:4,image:'🍔',available:1},
    {id:11,name:'Chicken Burger',description:'Crispy chicken fillet with coleslaw',price:2800,category_id:4,image:'🍔',available:1},
    {id:12,name:'Veggie Burger',description:'Black bean patty with avocado',price:2500,category_id:4,image:'🥬',available:1},
    {id:13,name:'Chapman',description:'Classic Nigerian Chapman mocktail',price:1200,category_id:5,image:'🥤',available:1},
    {id:14,name:'Fresh Juice',description:'Seasonal fruit blended fresh',price:1000,category_id:5,image:'🍹',available:1},
    {id:15,name:'Zobo',description:'Hibiscus flower drink, lightly sweetened',price:800,category_id:5,image:'🫖',available:1},
    {id:16,name:'Chocolate Lava',description:'Warm chocolate cake with ice cream',price:2200,category_id:6,image:'🍫',available:1},
    {id:17,name:'Chin Chin',description:'Crunchy homemade chin chin snack pack',price:900,category_id:6,image:'🍪',available:1},
    {id:18,name:'Ice Cream Sundae',description:'3 scoops with chocolate sauce & nuts',price:1800,category_id:6,image:'🍨',available:1}
  ],
  orders: [],
  order_items: [],
  _counters: { users:2, menu_items:18, orders:0, order_items:0 }
};

// ── Load / Save ───────────────────────────────────────────
function load() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT, null, 2));
    console.log('✅ Database created with demo data');
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}
function save(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}
function nextId(data, table) {
  data._counters[table] = (data._counters[table] || 0) + 1;
  return data._counters[table];
}

// ── Query helpers (mimics better-sqlite3 sync API) ────────
const db = {
  prepare(sql) {
    return {
      run(...params)  { return db._run(sql, params); },
      get(...params)  { return db._get(sql, params); },
      all(...params)  { return db._all(sql, params); },
    };
  },

  // ── INSERT ──────────────────────────────────────────────
  _run(sql, params) {
    const data = load();
    const s = sql.trim().toUpperCase();

    if (s.startsWith('INSERT INTO USERS')) {
      const [name, email, password, role, phone] = params;
      const id = nextId(data, 'users');
      const row = { id, name, email, password, role: role||'customer', phone: phone||'', created_at: new Date().toISOString() };
      data.users.push(row);
      save(data);
      return { lastInsertRowid: id };
    }
    if (s.startsWith('INSERT INTO MENU_ITEMS')) {
      const [name, description, price, category_id, image, available] = params;
      const id = nextId(data, 'menu_items');
      data.menu_items.push({ id, name, description, price, category_id: Number(category_id), image, available: available===undefined?1:Number(available), created_at: new Date().toISOString() });
      save(data);
      return { lastInsertRowid: id };
    }
    if (s.startsWith('INSERT INTO ORDERS')) {
      const [user_id, total, address, note, payment] = params;
      const id = nextId(data, 'orders');
      data.orders.push({ id, user_id, total, address, note, payment, status:'pending', created_at: new Date().toISOString() });
      save(data);
      return { lastInsertRowid: id };
    }
    if (s.startsWith('INSERT INTO ORDER_ITEMS')) {
      const [order_id, item_id, name, price, quantity] = params;
      const id = nextId(data, 'order_items');
      data.order_items.push({ id, order_id, item_id, name, price, quantity });
      save(data);
      return { lastInsertRowid: id };
    }

    // ── UPDATE ─────────────────────────────────────────────
    if (s.startsWith('UPDATE MENU_ITEMS SET NAME')) {
      const [name, description, price, category_id, image, available, id] = params;
      const idx = data.menu_items.findIndex(i => i.id == id);
      if (idx > -1) Object.assign(data.menu_items[idx], { name, description, price: Number(price), category_id: Number(category_id), image, available: Number(available) });
      save(data); return {};
    }
    if (s.startsWith('UPDATE MENU_ITEMS SET AVAILABLE')) {
      const [available, id] = params;
      const idx = data.menu_items.findIndex(i => i.id == id);
      if (idx > -1) data.menu_items[idx].available = Number(available);
      save(data); return {};
    }
    if (s.startsWith('UPDATE ORDERS SET STATUS')) {
      const [status, id] = params;
      const idx = data.orders.findIndex(o => o.id == id);
      if (idx > -1) data.orders[idx].status = status;
      save(data); return {};
    }
    if (s.startsWith('UPDATE ORDERS SET PAYMENT')) {
      const [payment, id] = params;
      const idx = data.orders.findIndex(o => o.id == id);
      if (idx > -1) data.orders[idx].payment = payment;
      save(data); return {};
    }

    // ── DELETE ─────────────────────────────────────────────
    if (s.startsWith('DELETE FROM MENU_ITEMS')) {
      const [id] = params;
      data.menu_items = data.menu_items.filter(i => i.id != id);
      save(data); return {};
    }

    return {};
  },

  // ── SELECT single row ───────────────────────────────────
  _get(sql, params) {
    const data = load();
    const s = sql.trim().toUpperCase();

    if (s.includes('FROM USERS WHERE EMAIL')) {
      return data.users.find(u => u.email === params[0]) || null;
    }
    if (s.includes('FROM USERS WHERE ID')) {
      const u = data.users.find(u => u.id == params[0]);
      if (!u) return null;
      const { password, ...safe } = u; return safe;
    }
    if (s.includes('FROM MENU_ITEMS WHERE ID') && s.includes('AVAILABLE')) {
      return data.menu_items.find(i => i.id == params[0] && i.available == 1) || null;
    }
    if (s.includes('FROM MENU_ITEMS WHERE ID')) {
      return data.menu_items.find(i => i.id == params[0]) || null;
    }
    if (s.includes('FROM ORDERS WHERE ID')) {
      return data.orders.find(o => o.id == params[0]) || null;
    }
    if (s.includes('SELECT AVAILABLE FROM MENU_ITEMS')) {
      return data.menu_items.find(i => i.id == params[0]) || null;
    }
    if (s.includes('COUNT(*)') && s.includes('FROM USERS') && s.includes('ROLE=')) {
      return { c: data.users.filter(u => u.role === 'customer').length };
    }
    if (s.includes('COUNT(*)') && s.includes('FROM USERS')) {
      return { c: data.users.length };
    }
    if (s.includes('COUNT(*)') && s.includes('FROM ORDERS') && s.includes('STATUS=')) {
      return { c: data.orders.filter(o => o.status === 'pending').length };
    }
    if (s.includes('COUNT(*)') && s.includes('FROM ORDERS')) {
      return { c: data.orders.length };
    }
    if (s.includes('COUNT(*)') && s.includes('FROM MENU_ITEMS')) {
      return { c: data.menu_items.length };
    }
    if (s.includes('SUM(TOTAL)') && s.includes("PAYMENT='PAID'") && s.includes('DATE(')) {
      const today = new Date().toDateString();
      const r = data.orders.filter(o => o.payment==='paid' && new Date(o.created_at).toDateString()===today).reduce((s,o)=>s+o.total,0);
      return { r };
    }
    if (s.includes('SUM(TOTAL)') && s.includes("PAYMENT='PAID'")) {
      const r = data.orders.filter(o => o.payment==='paid').reduce((s,o)=>s+o.total,0);
      return { r };
    }
    return null;
  },

  // ── SELECT multiple rows ────────────────────────────────
  _all(sql, params) {
    const data = load();
    const s = sql.trim().toUpperCase();

    if (s.includes('FROM CATEGORIES')) return data.categories;

    if (s.includes('FROM MENU_ITEMS') && s.includes('LEFT JOIN CATEGORIES') && !s.includes('AVAILABLE = 1')) {
      // admin menu
      return data.menu_items.map(i => ({
        ...i,
        category_name: (data.categories.find(c=>c.id===i.category_id)||{}).name||'',
        category_icon: (data.categories.find(c=>c.id===i.category_id)||{}).icon||''
      }));
    }
    if (s.includes('FROM MENU_ITEMS')) {
      let items = data.menu_items.filter(i=>i.available==1).map(i=>({
        ...i,
        category_name:(data.categories.find(c=>c.id===i.category_id)||{}).name||'',
        category_icon:(data.categories.find(c=>c.id===i.category_id)||{}).icon||''
      }));
      if (params[0] && !isNaN(params[0])) items = items.filter(i=>i.category_id==params[0]);
      if (params.find && params.find(p=>typeof p==='string' && p.startsWith('%'))) {
        const q = (params.find(p=>typeof p==='string' && p.startsWith('%'))||'').replace(/%/g,'').toLowerCase();
        if (q) items = items.filter(i=>i.name.toLowerCase().includes(q)||(i.description||'').toLowerCase().includes(q));
      }
      return items;
    }

    if (s.includes('FROM USERS') && s.includes('ROLE')) {
      return data.users.filter(u=>u.role!==undefined).map(({password,...u})=>u);
    }
    if (s.includes('FROM USERS')) {
      return data.users.map(({password,...u})=>u);
    }

    if (s.includes('FROM ORDERS') && s.includes('JOIN USERS') && s.includes('LEFT JOIN ORDER_ITEMS')) {
      // admin all orders
      let orders = data.orders;
      if (params[0]) orders = orders.filter(o=>o.status===params[0]);
      return orders.map(o=>({
        ...o,
        customer_name:(data.users.find(u=>u.id===o.user_id)||{}).name||'',
        customer_email:(data.users.find(u=>u.id===o.user_id)||{}).email||'',
        items_summary: data.order_items.filter(i=>i.order_id===o.id).map(i=>`${i.name} x${i.quantity}`).join(', ')
      })).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    }

    if (s.includes('FROM ORDERS') && s.includes('LEFT JOIN ORDER_ITEMS') && s.includes('WHERE O.USER_ID')) {
      // my orders
      return data.orders.filter(o=>o.user_id==params[0]).map(o=>({
        ...o,
        items_summary: data.order_items.filter(i=>i.order_id===o.id).map(i=>`${i.name} x${i.quantity}`).join(', ')
      })).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    }

    if (s.includes('FROM ORDER_ITEMS WHERE ORDER_ID')) {
      return data.order_items.filter(i=>i.order_id==params[0]);
    }

    // admin stats: recent orders
    if (s.includes('FROM ORDERS O JOIN USERS U') && s.includes('LIMIT 5')) {
      return data.orders.slice(-5).reverse().map(o=>({
        ...o, customer:(data.users.find(u=>u.id===o.user_id)||{}).name||''
      }));
    }

    // top items
    if (s.includes('FROM ORDER_ITEMS OI') && s.includes('GROUP BY OI.NAME')) {
      const counts = {};
      data.order_items.forEach(i=>{ counts[i.name]=(counts[i.name]||0)+i.quantity; });
      return Object.entries(counts).map(([name,total_sold])=>({name,total_sold})).sort((a,b)=>b.total_sold-a.total_sold).slice(0,5);
    }

    return [];
  },

  pragma() {},
  exec(sql) {
    // Tables already handled by JSON structure
  }
};

module.exports = db;
