// site_info.js - fetch and display site templates
(async function(){
  const API_BASE = window.API || '/api';
  async function load(name){
    try{
      const res = await fetch(`${API_BASE}/admin/templates/${encodeURIComponent(name)}`);
      const data = await res.json();
      if (data && data.template) return data.template.body || '';
    }catch(e){/*ignore*/}
    return '';
  }

  document.addEventListener('DOMContentLoaded', async ()=>{
    const about = document.getElementById('site-about');
    const privacy = document.getElementById('site-privacy');
    const terms = document.getElementById('site-terms');
    const contact = document.getElementById('site-contact');
    const contactEmail = document.getElementById('site-contact-email');
    const contactPhone = document.getElementById('site-contact-phone');
    if (about) about.textContent = await load('site.about') || 'Not set';
    if (privacy) privacy.textContent = await load('site.privacy') || 'Not set';
    if (terms) terms.textContent = await load('site.terms') || 'Not set';
    if (contactEmail) contactEmail.textContent = await load('site.contact.email') || 'Not set';
    if (contactPhone) contactPhone.textContent = await load('site.contact.phone') || 'Not set';
    if (contact && !contactEmail && !contactPhone) contact.textContent = await load('site.contact') || 'Not set';
  });
})();
