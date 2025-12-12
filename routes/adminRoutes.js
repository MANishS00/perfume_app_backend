const express = require('express');
const router = express.Router();
const {
    addProduct,
    updateProduct,
    deleteProduct,
    getAllProductsAdmin
} = require('../controllers/adminController');
const upload = require('../middleware/upload');

router.get('/products', getAllProductsAdmin);

router.post('/products', upload.array('images', 5), addProduct);

router.put('/products/:id', updateProduct);

router.delete('/products/:id', deleteProduct);

module.exports = router;