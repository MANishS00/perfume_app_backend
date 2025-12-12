// products.js - per-page script for products admin
(function(){
  const API_BASE = API || '/api';

  async function fetchProducts() {
    const container = document.getElementById('products-table');
    if (!container) return;
    container.innerHTML = 'Loading...';
    try {
      const res = await fetch(`${API_BASE}/products`);
      const products = await res.json();
      if (!Array.isArray(products)) {
        container.innerHTML = '<p class="info">No products found</p>';
        return;
      }
      const rows = products.map(p => `<tr><td>${p._id}</td><td>${p.name}</td><td>${p.brand||''}</td><td>$${((p.price&& (p.price.final_price||p.price.value))||0).toFixed(2)}</td></tr>`).join('');
      container.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Brand</th><th>Price</th></tr></thead><tbody>${rows}</tbody></table>`;
    } catch (e) { container.innerHTML = '<div class="error">Error loading products</div>'; }
  }

  function showAddForm() {
    const area = document.getElementById('add-product-area');
    if (!area) return;
    area.style.display = 'block';
    area.innerHTML = `
      <form id="add-product-form">
        <div class="form-row"><input id="ap-name" name="name" placeholder="Name" required /></div>
        <div class="form-row"><input id="ap-brand" name="brand" placeholder="Brand" /></div>
        <div class="form-row">
          <select id="ap-category" name="category">
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Unisex">Unisex</option>
          </select>
          <select id="ap-gender" name="gender">
            <option value="Unisex">Unisex</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <select id="ap-type" name="type">
            <option value="Eau de Parfum">Eau de Parfum</option>
            <option value="Eau de Toilette">Eau de Toilette</option>
            <option value="Eau de Cologne">Eau de Cologne</option>
            <option value="Concentrate">Concentrate</option>
          </select>
        </div>
        <div class="form-row"><input id="ap-size" name="size" placeholder="Size (e.g. 100ml)" /></div>
        <div class="form-row"><textarea id="ap-desc" name="description" placeholder="Description"></textarea></div>
        <div class="form-row"><input id="ap-price" name="price" placeholder="Price (value)" type="number" step="0.01"/></div>
        <div class="form-row"><input id="ap-discount" name="discount" placeholder="Discount (%)" type="number" step="1"/></div>
        <div class="form-row"><input id="ap-quantity" name="quantity" placeholder="Quantity" type="number"/></div>
        <div class="form-row">
          <label>Upload images (max 5)</label>
        </div>
        <div class="form-row" id="image-inputs">
          <input type="file" id="img-1" name="images" accept="image/*">
          <input type="file" id="img-2" name="images" accept="image/*">
          <input type="file" id="img-3" name="images" accept="image/*">
          <input type="file" id="img-4" name="images" accept="image/*">
          <input type="file" id="img-5" name="images" accept="image/*">
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-success" id="ap-submit">Add</button>
          <button type="button" class="btn btn-secondary" id="ap-cancel">Cancel</button>
        </div>
      </form>
    `;

    document.getElementById('ap-submit').addEventListener('click', submitAddProduct);
    document.getElementById('ap-cancel').addEventListener('click', ()=>{ area.style.display='none'; area.innerHTML=''; });
  }

  async function submitAddProduct() {
    const form = document.getElementById('add-product-form');
    if (!form) return;
    const name = document.getElementById('ap-name').value.trim();
    if (!name) return alert('Name is required');

    const fd = new FormData();
    fd.append('name', name);
    fd.append('brand', document.getElementById('ap-brand').value.trim());
    fd.append('category', document.getElementById('ap-category').value);
    fd.append('gender', document.getElementById('ap-gender').value);
    fd.append('type', document.getElementById('ap-type').value);
    fd.append('size', document.getElementById('ap-size').value.trim());
    fd.append('description', document.getElementById('ap-desc').value.trim());
    fd.append('price', JSON.stringify({ value: parseFloat(document.getElementById('ap-price').value) || 0, discount: parseFloat(document.getElementById('ap-discount').value) || 0 }));
    fd.append('quantity', parseInt(document.getElementById('ap-quantity').value) || 0);

    // append up to 5 images
    for (let i=1;i<=5;i++){
      const inp = document.getElementById('img-'+i);
      if (inp && inp.files && inp.files.length>0) {
        fd.append('images', inp.files[0]);
      }
    }

    try {
      const res = await fetch(`${API_BASE}/admin/products`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data && data.success) {
        alert('Product added');
        document.getElementById('add-product-area').style.display = 'none';
        document.getElementById('add-product-area').innerHTML = '';
        fetchProducts();
      } else {
        alert(data.error || 'Add failed');
      }
    } catch (err) {
      alert('Network error: '+(err.message||err));
    }
  }

  // Wire up UI events
  document.addEventListener('DOMContentLoaded', ()=>{
    if (document.getElementById('products-table')) fetchProducts();
    const btnAdd = document.getElementById('btn-add');
    if (btnAdd) btnAdd.addEventListener('click', showAddForm);
    const btnRefresh = document.getElementById('btn-refresh');
    if (btnRefresh) btnRefresh.addEventListener('click', fetchProducts);
    const search = document.getElementById('prod-search');
    if (search) search.addEventListener('keydown', (e)=>{ if (e.key==='Enter') fetchProducts(); });
  });

  // expose for manual calls
  window.fetchProducts = fetchProducts;
  window.showAddForm = showAddForm;
})();
