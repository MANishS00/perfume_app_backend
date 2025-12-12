const API = '/api';

async function fetchProducts() {
  const container = document.getElementById('products-table');
  if (!container) return;
  container.innerHTML = 'Loading...';
  try {
    const res = await fetch(`${API}/products`);
    const products = await res.json();
    if (!Array.isArray(products)) {
      container.innerHTML = 'No products';
      return;
    }
    const rows = products.map(p => `<tr><td>${p._id}</td><td>${p.name}</td><td>${p.brand || ''}</td><td>$${(p.price?.final_price||p.price?.value||0).toFixed(2)}</td></tr>`).join('');
    container.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Brand</th><th>Price</th></tr></thead><tbody>${rows}</tbody></table>`;
  } catch (e) { container.innerHTML = 'Error loading products'; }
}

function showAddForm() {
  const area = document.getElementById('add-product-area');
  if (!area) return;
  area.innerHTML = `
    <form id="add-pf">
      <div class="form-row"><input id="ap-name" placeholder="Name" required /><input id="ap-brand" placeholder="Brand" /></div>
      <div class="form-row"><input id="ap-price" placeholder="Price" type="number" step="0.01"/></div>
      <div class="form-row"><textarea id="ap-desc" placeholder="Description"></textarea></div>
      <div class="form-actions"><button type="button" class="btn btn-success" onclick="submitAddProduct()">Add</button></div>
    </form>
  `;
}

async function submitAddProduct() {
  const name = document.getElementById('ap-name').value.trim();
  const brand = document.getElementById('ap-brand').value.trim();
  const price = parseFloat(document.getElementById('ap-price').value) || 0;
  const description = document.getElementById('ap-desc').value.trim();
  const body = { name, brand, description, price: { value: price } };
  try {
    const res = await fetch(`${API}/admin/products`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }});
    const data = await res.json();
    alert(data.success ? 'Product added' : 'Add failed');
    fetchProducts();
  } catch (e) { alert('Network error'); }
}

// Users
async function fetchUsers(refresh=false) {
  const q = document.getElementById('user-search')?.value || '';
  const container = document.getElementById('users-table');
  if (!container) return;
  container.innerHTML = 'Loading...';
  try {
    const res = await fetch(`${API}/admin/users${q && !refresh ? '?q='+encodeURIComponent(q):''}`);
    const data = await res.json();
    if (!data.success) { container.innerHTML = 'No users'; return; }
    const rows = data.users.map(u => `<tr><td>${u._id}</td><td>${u.firstName||''} ${u.lastName||''}</td><td>${u.email||''}</td><td>${u.phone||''}</td></tr>`).join('');
    container.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th></tr></thead><tbody>${rows}</tbody></table>`;
  } catch (e) { container.innerHTML = 'Error loading users'; }
}

// Orders
async function fetchOrders() {
  const container = document.getElementById('orders-table');
  if (!container) return;
  container.innerHTML = 'Loading...';
  try {
    const res = await fetch(`${API}/admin/orders`);
    const data = await res.json();
    if (!data.success) { container.innerHTML = 'No orders'; return; }
    const rows = data.orders.map(o=>`<tr data-id="${o.order_id}" onclick="showOrderDetail('${o.order_id}')"><td>${o.order_id}</td><td>${o.user?.email||''}</td><td>${o.order_status||''}</td><td>${new Date(o.created_at).toLocaleString()}</td></tr>`).join('');
    container.innerHTML = `<table><thead><tr><th>Order ID</th><th>User</th><th>Status</th><th>Created</th></tr></thead><tbody>${rows}</tbody></table>`;
  } catch(e){ container.innerHTML='Error loading orders'; }
}

async function showOrderDetail(orderId) {
  const area = document.getElementById('order-detail');
  if (!area) return;
  area.innerHTML = 'Loading...';
  try {
    const res = await fetch(`${API}/admin/orders/${encodeURIComponent(orderId)}`);
    const data = await res.json();
    if (!data.success) { area.innerHTML = 'Not found'; return; }
    const json = data.order;
    area.innerHTML = `<pre>${JSON.stringify(json, null, 2)}</pre>
      <div style="margin-top:8px"><label><input type="checkbox" id="confirm-${orderId}" ${json.order_status==='confirmed' ? 'checked' : ''}/> Confirm order</label>
      <button class="btn btn-primary" onclick="confirmOrder('${orderId}')">Save</button></div>`;
  } catch(e){ area.innerHTML='Error loading order'; }
}

async function confirmOrder(orderId) {
  try {
    const res = await fetch(`${API}/admin/orders/${encodeURIComponent(orderId)}/confirm`, { method: 'POST' });
    const data = await res.json();
    if (data.success) { alert('Order confirmed'); fetchOrders(); showOrderDetail(orderId); } else alert('Failed');
  } catch(e){ alert('Network'); }
}

// Templates
async function loadTemplates() {
  const sel = document.getElementById('tpl-select');
  if (!sel) return;
  sel.innerHTML = '<option>Loading...</option>';
  try {
    const res = await fetch(`${API}/admin/templates`);
    const data = await res.json();
    if (!data.success) { sel.innerHTML = '<option>No templates</option>'; return; }
    sel.innerHTML = data.templates.map(t=>`<option value="${t.name}">${t.name}</option>`).join('');
    loadTemplate();
  } catch(e){ sel.innerHTML = '<option>Error</option>'; }
}

async function loadTemplate() {
  const sel = document.getElementById('tpl-select');
  if (!sel) return;
  const name = sel.value;
  if (!name) return;
  try {
    const res = await fetch(`${API}/admin/templates/${encodeURIComponent(name)}`);
    const data = await res.json();
    if (data.success) {
      document.getElementById('tpl-subject').value = data.template.subject || '';
      document.getElementById('tpl-body').value = data.template.body || '';
    }
  } catch(e){}
}

async function saveTemplate() {
  const sel = document.getElementById('tpl-select');
  if (!sel) return;
  const name = sel.value;
  const subject = document.getElementById('tpl-subject').value;
  const body = document.getElementById('tpl-body').value;
  try {
    const res = await fetch(`${API}/admin/templates/${encodeURIComponent(name)}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ subject, body }) });
    const data = await res.json();
    alert(data.success ? 'Saved' : 'Save failed');
    loadTemplates();
  } catch(e){ alert('Network'); }
}

// Auto-run where appropriate
document.addEventListener('DOMContentLoaded', ()=>{
  if (document.getElementById('products-table')) fetchProducts();
  if (document.getElementById('users-table')) fetchUsers(true);
  if (document.getElementById('orders-table')) fetchOrders();
  if (document.getElementById('tpl-select')) loadTemplates();
});
