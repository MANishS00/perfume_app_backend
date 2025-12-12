// orders.js - per-page script for orders admin
(() => {
  const API_BASE = API || '/api';

  // fetch & render orders; split into successful and failed payments only
  async function fetchOrders() {
    const container = document.getElementById('orders-table');
    if (!container) return;
    container.innerHTML = 'Loading...';
    try {
      const res = await fetch(`${API_BASE}/admin/orders`);
      const data = await res.json();
      if (!data || !data.success) {
        container.innerHTML = `<div class="error">${(data && data.error) || 'Failed to load orders'}</div>`;
        return;
      }

      const q = (document.getElementById('orders-search')?.value || '').trim().toLowerCase();
      const all = data.orders || [];

      // Only include orders that have completed payment (paid or failed). Exclude pending.
      const paid = all.filter(o => (o.payment && (o.payment.status === 'paid' || (o.order_status && o.order_status==='confirmed'))));
      const failed = all.filter(o => (o.payment && o.payment.status === 'failed'));

      const filterFn = o => {
        if (!q) return true;
        return (o.order_id || o._id || '').toString().toLowerCase().includes(q) ||
               ((o.user && (o.user.email || o.user.emailAddress)) || o.email || '').toString().toLowerCase().includes(q);
      };

      const paidRows = paid.filter(filterFn).map(o => `<tr><td>${o.order_id||o._id}</td><td>${o.cartId||''}</td><td>${(o.user&&o.user.email)||o.email||''}</td><td>${o.payment?.status||o.order_status||''}</td><td><button class="btn btn-small" onclick="showOrderDetail('${o._id || o.order_id}')">View</button></td></tr>`).join('') || '<tr><td colspan="5">No successful payments</td></tr>';
      const failRows = failed.filter(filterFn).map(o => `<tr><td>${o.order_id||o._id}</td><td>${o.cartId||''}</td><td>${(o.user&&o.user.email)||o.email||''}</td><td>${o.payment?.status||o.order_status||''}</td><td><button class="btn btn-small" onclick="showOrderDetail('${o._id || o.order_id}')">View</button></td></tr>`).join('') || '<tr><td colspan="5">No failed payments</td></tr>';

      container.innerHTML = `
        <h3>Successful Payments</h3>
        <table><thead><tr><th>Order</th><th>Cart</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead><tbody>${paidRows}</tbody></table>
        <h3 style="margin-top:18px">Failed Payments</h3>
        <table><thead><tr><th>Order</th><th>Cart</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead><tbody>${failRows}</tbody></table>
      `;
    } catch (e) {
      console.error('fetchOrders error', e);
      container.innerHTML = '<div class="error">Error loading orders</div>';
    }
  }

  // Show detailed info only when payment is completed (paid or failed)
  async function showOrderDetail(orderId) {
    const area = document.getElementById('order-detail');
    if (!area) return;
    area.innerHTML = 'Loading...';
    try {
      const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}`);
      const data = await res.json();
      if (!data || !data.success) { area.innerHTML = `<div class="error">${(data && data.error) || 'Not found'}</div>`; return; }
      const order = data.order || {};

      const status = (order.payment && order.payment.status) || order.order_status || '';
      if (!status || (status !== 'paid' && status !== 'failed' && status !== 'confirmed')) {
        area.innerHTML = `<div class="info">Payment not completed yet. Order details will appear after payment.</div>`;
        return;
      }

      // Render order JSON
      let html = `<pre>${JSON.stringify(order, null, 2)}</pre>`;

      // If order has cartId, try to fetch cart items for a friendly view, but handle 404 gracefully
      if (order.cartId) {
        try {
          const cres = await fetch(`/api/cart/${encodeURIComponent(order.cartId)}`);
          // Note: we expect /api/cart/:id to return { success: true, cart }
          if (cres.status === 200) {
            const cdata = await cres.json();
            if (cdata && cdata.success && cdata.cart) {
              html += '<h4>Cart Items</h4>' + `<pre>${JSON.stringify(cdata.cart, null, 2)}</pre>`;
            }
          } else if (cres.status === 404) {
            html += '<div class="info">Cart not found (it may have been cleared after payment).</div>';
          } else {
            html += '<div class="error">Failed to load cart details.</div>';
          }
        } catch (ce) {
          console.warn('Error fetching cart for order', ce);
          html += '<div class="error">Error loading cart details.</div>';
        }
      }

      html += `<div class="form-actions"><button class="btn btn-success" onclick="confirmOrder('${orderId}')">Confirm</button></div>`;
      area.innerHTML = html;
    } catch (e) {
      console.error('showOrderDetail error', e);
      area.innerHTML = '<div class="error">Error loading order</div>';
    }
  }

  async function confirmOrder(orderId) {
    if (!confirm('Mark this order as confirmed?')) return;
    try {
      const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/confirm`, { method: 'POST' });
      const data = await res.json();
      if (data && data.success) {
        alert('Order confirmed');
        fetchOrders();
        showOrderDetail(orderId);
      } else alert(data.error || 'Failed');
    } catch (e) { alert('Network error'); }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    if (document.getElementById('orders-table')) {
      fetchOrders();
      const s = document.getElementById('orders-search');
      if (s) s.addEventListener('input', debounce(fetchOrders, 300));
    }
  });

  function debounce(fn, ms){
    let t = null;
    return function(){
      clearTimeout(t);
      const args = arguments;
      t = setTimeout(()=>fn.apply(this, args), ms);
    };
  }

  window.fetchOrders = fetchOrders;
  window.showOrderDetail = showOrderDetail;
  window.confirmOrder = confirmOrder;
})();
