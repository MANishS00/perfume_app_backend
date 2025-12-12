const express = require('express');
const router = express.Router();
const { listUsers, getUser } = require('../controllers/adminUserController');

router.get('/', listUsers);
router.get('/:id', getUser);

module.exports = router;
