const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');
const uploadMiddleware = require('../middleware/upload');

const uploadToCloudinary = (fileBuffer, folder = 'perfume-store') => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve({
            url: result.secure_url,
            public_id: result.public_id,
            alt: 'Perfume image'
          });
        }
      }
    ).end(fileBuffer);
  });
};



// @desc    Add new product
// @route   POST /api/admin/products
const addProduct = async (req, res) => {
    console.log('📥 Received product data (body):', req.body);
    console.log('📥 Received files:', req.files && req.files.length ? req.files.map(f => f.originalname) : 'No files');

    try {
        // Build productData from req.body. When using multipart/form-data, nested objects
        // like `price` may be sent as JSON strings; try to parse when necessary.
        const productData = { ...req.body };

        // Normalize price: accept JSON string or separate fields
        if (productData.price && typeof productData.price === 'string') {
            try {
                productData.price = JSON.parse(productData.price);
            } catch (e) {
                // If it's a plain number string, convert to object
                const num = Number(productData.price);
                if (!Number.isNaN(num)) {
                    productData.price = { value: num };
                }
            }
        }

        // Some clients may send price value as `price_value` or `price-value`
        if (!productData.price) {
            const value = productData.price_value || productData['price-value'] || productData.priceValue;
            const discount = productData.discount || productData.discount_percent || productData['price-discount'];
            if (value) {
                productData.price = { value: Number(value) };
                if (discount) productData.price.discount = Number(discount);
            }
        }

        // Handle tags sent as comma-separated string
        if (productData.tags && typeof productData.tags === 'string') {
            productData.tags = productData.tags.split(',').map(t => t.trim()).filter(Boolean);
        }

                // If images were uploaded via multer (memory storage), upload them to Cloudinary
                const hasCloudinaryConfig = process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_SECRET;
                if (req.files && req.files.length > 0) {
                    if (hasCloudinaryConfig) {
                        const uploads = req.files.map(file => uploadToCloudinary(file.buffer));
                        const uploadedImages = await Promise.all(uploads);
                        productData.images = uploadedImages;
                    } else {
                        // Cloudinary not configured: ignore files but log a warning so admin can still create product
                        console.warn('⚠️ Cloudinary not configured — received files will be ignored. Set CLOUDINARY_API_KEY/SECRET to enable uploads.');
                        productData.images = [];
                    }
                }

        // Ensure numeric types
        if (productData.price) {
            productData.price.value = Number(productData.price.value) || 0;
            productData.price.discount = Number(productData.price.discount) || 0;
        }

        // Prepare stock object if provided
        if (productData.stock && typeof productData.stock === 'string') {
            try {
                productData.stock = JSON.parse(productData.stock);
            } catch (e) {
                const qty = Number(productData.stock);
                productData.stock = { quantity: Number.isNaN(qty) ? 0 : qty, available: qty > 0 };
            }
        }

        // Create and save product
        const product = new Product(productData);
        await product.save();

        console.log('✅ Product created:', product._id);

        res.status(201).json({
            success: true,
            message: 'Product added successfully',
            product: product
        });
    } catch (error) {
        console.error('❌ Error adding product:', error);

        res.status(400).json({
            success: false,
            error: error.message,
            validationErrors: error.errors
        });
    }
};

// @desc    Get all products for admin
// @route   GET /api/admin/products
const getAllProductsAdmin = async (req, res) => {
    try {
        const products = await Product.find({});
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};

// @desc    Update product
// @route   PUT /api/admin/products/:id
const updateProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        res.json({
            success: true,
            message: 'Product updated successfully',
            product
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        res.json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};

module.exports = {
    addProduct,
    updateProduct,
    deleteProduct,
    getAllProductsAdmin
};