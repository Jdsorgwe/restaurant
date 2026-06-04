// ── API helpers ────────────────────────────────────────────
async function api(method, url, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include' };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const get  = url       => api('GET',    url);
const post = (url, b)  => api('POST',   url, b);
const put  = (url, b)  => api('PUT',    url, b);
const del  = url       => api('DELETE', url);
const patch= (url, b)  => api('PATCH',  url, b);

// ── Toast ──────────────────────────────────────────────────
let toastTimer;
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.className = '', 3000);
}

// ── Cart (localStorage) ────────────────────────────────────
function getCart() {
  return JSON.parse(localStorage.getItem('cart') || '[]');
}
function saveCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
}
function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(i => i.id === item.id);
  if (existing) existing.quantity++;
  else cart.push({ ...item, quantity: 1 });
  saveCart(cart);
  toast(`${item.name} added to cart 🛒`);
}
function updateCartBadge() {
  const cart = getCart();
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = total > 0 ? total : '';
    el.style.display = total > 0 ? 'inline' : 'none';
  });
}

// ── Auth ───────────────────────────────────────────────────
let currentUser = null;
async function loadUser() {
  try {
    currentUser = await get('/api/auth/me');
    document.querySelectorAll('.if-auth').forEach(el => el.style.display = '');
    document.querySelectorAll('.if-guest').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.if-admin').forEach(el => el.style.display = currentUser.role === 'admin' ? '' : 'none');
    document.querySelectorAll('.user-name').forEach(el => el.textContent = currentUser.name);
  } catch {
    document.querySelectorAll('.if-auth').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.if-guest').forEach(el => el.style.display = '');
    document.querySelectorAll('.if-admin').forEach(el => el.style.display = 'none');
  }
}
async function logout() {
  await post('/api/auth/logout');
  localStorage.removeItem('cart');
  window.location.href = '/login';
}

// ── Formatters ─────────────────────────────────────────────
function formatPrice(n)  { return '₦' + Number(n).toLocaleString(); }
function formatDate(dt)  { return new Date(dt).toLocaleDateString('en-NG', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }); }
function statusBadge(s)  { return `<span class="badge badge-${s}">${s}</span>`; }
function payBadge(p)     { return `<span class="badge badge-${p}">${p}</span>`; }

// Init on every page
document.addEventListener('DOMContentLoaded', () => {
  loadUser();
  updateCartBadge();
});
