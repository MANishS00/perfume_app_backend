// templates.js - per-page script for email templates admin
(function(){
  const API_BASE = API || '/api';

  async function loadTemplates() {
    const sel = document.getElementById('tpl-select');
    if (!sel) return;
    sel.innerHTML = '<option>Loading...</option>';
      try {
        const res = await fetch(`${API_BASE}/admin/templates`);
        const data = await res.json();
        if (!data || !data.success) { sel.innerHTML = '<option>Error</option>'; return; }
        const templates = data.templates || [];
        // Build grouped options: Auth (signup/login) and Order (confirmation) with friendly labels
        const groups = { auth: [], order: [], other: [] };
        templates.forEach(t => {
          if (t.name.startsWith('auth.')) groups.auth.push(t);
          else if (t.name.startsWith('order.')) groups.order.push(t);
          else groups.other.push(t);
        });
        const opts = [];
        if (groups.auth.length) {
          opts.push('<optgroup label="Auth Templates">');
          groups.auth.forEach(t => opts.push(`<option value="${t.name}">${t.name.split('.').slice(1).join(' › ') || t.name}</option>`));
          opts.push('</optgroup>');
        }
        if (groups.order.length) {
          opts.push('<optgroup label="Order Templates">');
          groups.order.forEach(t => opts.push(`<option value="${t.name}">${t.name.split('.').slice(1).join(' › ') || t.name}</option>`));
          opts.push('</optgroup>');
        }
        if (groups.other.length) {
          opts.push('<optgroup label="Other Templates">');
          groups.other.forEach(t => opts.push(`<option value="${t.name}">${t.name}</option>`));
          opts.push('</optgroup>');
        }
        sel.innerHTML = opts.join('\n');
      } catch (e) { sel.innerHTML = '<option>Error</option>'; }
  }

  async function loadTemplate() {
    const sel = document.getElementById('tpl-select'); if (!sel) return;
    const name = sel.value; if (!name) return;
    try {
      const res = await fetch(`${API_BASE}/admin/templates/${encodeURIComponent(name)}`);
      const data = await res.json();
      if (data && data.template) {
        document.getElementById('tpl-subject').value = data.template.subject || '';
        document.getElementById('tpl-body').value = data.template.body || '';
      }
    } catch (e) { }
  }

  async function saveTemplate() {
    const sel = document.getElementById('tpl-select'); if (!sel) return;
    const name = sel.value; if (!name) return alert('Select a template');
    const subject = document.getElementById('tpl-subject').value;
    const body = document.getElementById('tpl-body').value;
    try {
      const res = await fetch(`${API_BASE}/admin/templates/${encodeURIComponent(name)}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ subject, body }) });
      const data = await res.json();
      if (data && data.success) alert('Saved'); else alert(data.error || 'Save failed');
    } catch (e) { alert('Network error'); }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    if (document.getElementById('tpl-select')) loadTemplates();
  });

  window.loadTemplates = loadTemplates;
  window.loadTemplate = loadTemplate;
  window.saveTemplate = saveTemplate;
})();

// 