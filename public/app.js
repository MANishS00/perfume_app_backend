// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

const apiStatusElement = document.getElementById('api-status');
const apiResultElement = document.getElementById('api-result');
const productsListElement = document.getElementById('products-list');
const addProductResultElement = document.getElementById('add-product-result');
const singleProductElement = document.getElementById('single-product');
const imagePreviewElement = document.getElementById('image-preview');

async function testApi() {
    try {
        const response = await fetch('http://localhost:5000/');
        const data = await response.json();
        
        apiStatusElement.textContent = '✅ Connected';
        apiStatusElement.style.color = 'green';
        
        apiResultElement.innerHTML = `
            <div class="success">
                <p><strong>✅ ${data.message}</strong></p>
                <p>Available endpoints:</p>
                <ul>
                    ${Object.entries(data.endpoints || {}).map(([key, value]) => 
                        `<li><code>${key}</code>: ${value}</li>`
                    ).join('')}
                </ul>
            </div>
        `;
    } catch (error) {
        apiStatusElement.textContent = '❌ Not Connected';
        apiStatusElement.style.color = 'red';
        
        apiResultElement.innerHTML = `
            <div class="error">
                <p><strong>❌ Connection Error</strong></p>
                <p>${error.message}</p>
                <p>Make sure the backend server is running on port 5000.</p>
            </div>
        `;
    }
}

async function getProducts() {
    try {
        productsListElement.innerHTML = '<p>Loading products...</p>';
        
        const response = await fetch(`${API_BASE_URL}/products`);
        const products = await response.json();
        
        if (products.length === 0) {
            productsListElement.innerHTML = '<p class="info">No products found in the database.</p>';
            return;
        }
        
        let html = `
            <div class="products-header">
                <h3>📦 Found ${products.length} Product(s)</h3>
                <button onclick="clearProductsList()" class="btn btn-small">Clear List</button>
            </div>
        `;
        
        products.forEach(product => {
            const mainImage = product.images && product.images.length > 0 
                ? `<img src="${product.images[0].url}" alt="${product.images[0].alt}" class="product-thumb">` 
                : '<div class="no-image">No Image</div>';
            
            html += `
            <div class="product-card">
                <div class="product-image">
                    ${mainImage}
                </div>
                <div class="product-info">
                    <h4>${product.name}</h4>
                    <p><strong>Brand:</strong> ${product.brand}</p>
                    <p><strong>Category:</strong> ${product.category}</p>
                    <p><strong>Price:</strong> $${product.price?.final_price || product.price?.value}</p>
                    <p><strong>Stock:</strong> ${product.stock?.quantity || 0} units</p>
                    <p><strong>ID:</strong> <code>${product._id}</code></p>
                    <div class="product-actions">
                        <button onclick="viewProductDetails('${product._id}')" class="btn btn-small btn-info">View</button>
                        <button onclick="addToCart('${product._id}')" class="btn btn-small btn-primary">Add To Cart</button>
                        <button onclick="deleteProduct('${product._id}')" class="btn btn-small btn-danger">Delete</button>
                    </div>
                </div>
            </div>`;
        });
        
        productsListElement.innerHTML = html;
        

    } catch (error) {
        productsListElement.innerHTML = `
            <div class="error">
                <p><strong>❌ Error fetching products</strong></p>
                <p>${error.message}</p>
            </div>
        `;
    }
}
async function addProduct() {
    console.log('🟡 Starting addProduct function');
    
    const productData = {
        name: document.getElementById('name').value.trim(),
        brand: document.getElementById('brand').value.trim(),
        category: document.getElementById('category').value,
        description: document.getElementById('description').value.trim(),
        size: document.getElementById('size').value.trim(),
        price: {
            value: parseFloat(document.getElementById('price-value').value) || 0
        }
    };
    
    const discount = parseInt(document.getElementById('discount').value);
    if (discount > 0) {
        productData.price.discount = discount;
    }
    
    const type = document.getElementById('type').value;
    const gender = document.getElementById('gender').value;
    const quantity = parseInt(document.getElementById('quantity').value);
    
    if (type) productData.type = type;
    if (gender) productData.gender = gender;
    if (quantity > 0) {
        productData.stock = { quantity: quantity, available: true };
    }
    
    console.log('📤 Product data to send:', productData);
    
    addProductResultElement.innerHTML = '<p>Adding product...</p>';

    try {
        const formData = new FormData();
        formData.append('name', productData.name);
        formData.append('brand', productData.brand);
        formData.append('category', productData.category);
        formData.append('description', productData.description);
        formData.append('size', productData.size);
        formData.append('price', JSON.stringify(productData.price));

        if (type) formData.append('type', type);
        if (gender) formData.append('gender', gender);
        if (productData.stock) formData.append('stock', JSON.stringify(productData.stock));
        const fragrance = document.getElementById('fragrance-family').value.trim();
        if (fragrance) formData.append('fragrance_family', fragrance);
        const tagsVal = document.getElementById('tags').value.trim();
        if (tagsVal) formData.append('tags', tagsVal);

        const files = document.getElementById('images').files;
        for (let i = 0; i < files.length && i < 5; i++) {
            formData.append('images', files[i]);
        }

        const response = await fetch(`${API_BASE_URL}/admin/products`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();
        console.log('📥 Server response:', result);

        if (result.success) {
            addProductResultElement.innerHTML = `
                <div class="success">
                    <p><strong>✅ ${result.message}</strong></p>
                    <p>Product ID: ${result.product._id}</p>
                </div>
            `;

            document.getElementById('add-product-form').reset();
            imagePreviewElement.innerHTML = '';
            getProducts();
        } else {
            addProductResultElement.innerHTML = `
                <div class="error">
                    <p><strong>❌ ${result.error || 'Failed to add product'}</strong></p>
                    <p>${result.details || ''}</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('❌ Fetch error:', error);
        addProductResultElement.innerHTML = `
            <div class="error">
                <p><strong>❌ Network Error</strong></p>
                <p>${error.message}</p>
            </div>
        `;
    }
}

async function getProductById() {
    const productId = document.getElementById('product-id').value.trim();
    
    if (!productId) {
        singleProductElement.innerHTML = `
            <div class="error">
                <p>Please enter a Product ID</p>
            </div>
        `;
        return;
    }
    
    try {
        singleProductElement.innerHTML = '<p>Loading product...</p>';
        
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const product = await response.json();
        
        let imagesHtml = '';
        if (product.images && product.images.length > 0) {
            imagesHtml = `
                <h4>Images (${product.images.length}):</h4>
                <div class="product-images">
                    ${product.images.map(img => 
                        `<img src="${img.url}" alt="${img.alt}" class="product-image">`
                    ).join('')}
                </div>
            `;
        }
        
        singleProductElement.innerHTML = `
            <div class="product-details">
                <h3>${product.name}</h3>
                <p><strong>Brand:</strong> ${product.brand}</p>
                <p><strong>Category:</strong> ${product.category}</p>
                <p><strong>Description:</strong> ${product.description}</p>
                <p><strong>Size:</strong> ${product.size}</p>
                <p><strong>Type:</strong> ${product.type || 'Not specified'}</p>
                <p><strong>Gender:</strong> ${product.gender || 'Not specified'}</p>
                <p><strong>Price:</strong> $${product.price?.value} (Discount: ${product.price?.discount || 0}%, Final: $${product.price?.final_price})</p>
                <p><strong>Stock:</strong> ${product.stock?.quantity || 0} units (${product.stock?.available ? 'Available' : 'Out of stock'})</p>
                <p><strong>Fragrance Family:</strong> ${product.fragrance_family || 'Not specified'}</p>
                <p><strong>Tags:</strong> ${product.tags?.join(', ') || 'None'}</p>
                <p><strong>Created:</strong> ${new Date(product.createdAt).toLocaleDateString()}</p>
                ${imagesHtml}
                <div class="product-actions">
                    <button onclick="deleteProduct('${product._id}')" class="btn btn-danger">Delete This Product</button>
                </div>
            </div>
        `;
    } catch (error) {
        singleProductElement.innerHTML = `
            <div class="error">
                <p><strong>❌ Error loading product</strong></p>
                <p>${error.message}</p>
                <p>Make sure the Product ID is correct.</p>
            </div>
        `;
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Product deleted successfully');
            // Refresh product list
            getProducts();
            // Clear single product view if it's the same product
            const currentProductId = document.getElementById('product-id').value;
            if (currentProductId === productId) {
                singleProductElement.innerHTML = '';
                document.getElementById('product-id').value = '';
            }
        } else {
            alert(`❌ Error: ${result.error}`);
        }
    } catch (error) {
        alert(`❌ Error: ${error.message}`);
    }
}

async function viewProductDetails(productId) {
    document.getElementById('product-id').value = productId;
    getProductById();
}

async function getOrCreateCartId() {
    let cartId = localStorage.getItem('cartId');
    if (cartId) return cartId;

    try {
        const response = await fetch(`${API_BASE_URL}/cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
        });
        const data = await response.json();
        if (data && data.cartId) {
            localStorage.setItem('cartId', data.cartId);
            return data.cartId;
        }
    } catch (err) {
        console.error('Error creating cartId:', err);
    }
    return null;
}

async function addToCart(productId, qty = 1) {
    const cartId = await getOrCreateCartId();
    if (!cartId) return alert('Unable to create cart ID.');

    try {
        const response = await fetch(`${API_BASE_URL}/cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cartId, productId, quantity: qty })
        });
        const result = await response.json();
        if (result.success) {
            alert('✅ Added to cart. Cart ID: ' + result.cartId);
        } else {
            alert('❌ ' + (result.error || 'Failed to add to cart'));
        }
    } catch (err) {
        console.error('Add to cart error:', err);
        alert('❌ Network error adding to cart');
    }
}

function previewImages() {
    const files = document.getElementById('images').files;
    
    imagePreviewElement.innerHTML = '';
    
    if (files.length > 5) {
        imagePreviewElement.innerHTML = '<p class="error">❌ Maximum 5 images allowed</p>';
        document.getElementById('images').value = '';
        return;
    }
    
    for (const file of files) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const imgContainer = document.createElement('div');
            imgContainer.className = 'image-preview-item';
            
            const img = document.createElement('img');
            img.src = e.target.result;
            img.alt = 'Preview';
            
            const fileName = document.createElement('p');
            fileName.textContent = file.name.length > 20 ? file.name.substring(0, 20) + '...' : file.name;
            fileName.className = 'image-filename';
            
            imgContainer.appendChild(img);
            imgContainer.appendChild(fileName);
            imagePreviewElement.appendChild(imgContainer);
        }
        
        reader.readAsDataURL(file);
    }
    
    if (files.length > 0) {
        const countInfo = document.createElement('p');
        countInfo.className = 'image-count';
        countInfo.textContent = `${files.length} image(s) selected`;
        imagePreviewElement.appendChild(countInfo);
    }
}

function resetForm() {
    document.getElementById('add-product-form').reset();
    imagePreviewElement.innerHTML = '';
    addProductResultElement.innerHTML = '';
}

function clearProductsList() {
    productsListElement.innerHTML = '<p>Product list cleared.</p>';
}

window.addEventListener('DOMContentLoaded', () => {
    testApi();
    
    setTimeout(() => {
        if (apiStatusElement.textContent.includes('✅')) {
            getProducts();
        }
    }, 1000);
});