const express = require('express');
const router = express.Router();
const { listTemplates, getTemplate, upsertTemplate } = require('../controllers/templateController');

router.get('/', listTemplates);
router.get('/:name', getTemplate);
router.put('/:name', upsertTemplate);

module.exports = router;
