const Template = require('../models/Template');

const listTemplates = async (req, res) => {
  try {
    const templates = await Template.find({}).lean();
    res.json({ success: true, templates });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

const getTemplate = async (req, res) => {
  try {
    const name = req.params.name;
    const tpl = await Template.findOne({ name }).lean();
    if (!tpl) return res.status(404).json({ success: false, error: 'Template not found' });
    res.json({ success: true, template: tpl });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

const upsertTemplate = async (req, res) => {
  try {
    const name = req.params.name;
    const { subject, body } = req.body;
    const tpl = await Template.findOneAndUpdate({ name }, { subject, body }, { upsert: true, new: true, setDefaultsOnInsert: true });
    res.json({ success: true, template: tpl });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error', details: error.message });
  }
};

module.exports = { listTemplates, getTemplate, upsertTemplate };
