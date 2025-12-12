const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/userController');

// GET /api/user
router.get('/', getProfile);
// PUT /api/user
router.put('/', updateProfile);

module.exports = router;
