const express = require('express');
const router = express.Router();
const { listTemplates, getTemplate } = require('../controllers/templateController');

// Public read-only access to templates (site info)
router.get('/', listTemplates);
router.get('/:name', getTemplate);

module.exports = router;
