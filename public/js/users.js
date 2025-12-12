// users.js - per-page script for users admin
(function(){
  const API_BASE = API || '/api';

  async function fetchUsers(refresh=false) {
    const q = document.getElementById('user-search')?.value || '';
    const container = document.getElementById('users-table');
    if (!container) return;
    container.innerHTML = 'Loading...';
    try {
      const url = `${API_BASE}/admin/users${q && !refresh ? '?q='+encodeURIComponent(q):''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!data || !data.success) { container.innerHTML = `<div class="error">${(data && data.error) || 'Failed to load users'}</div>`; return; }
      const rows = (data.users||[]).map(u => `<tr><td>${u._id}</td><td>${u.firstName||''} ${u.lastName||''}</td><td>${u.email||''}</td><td>${u.phone||''}</td></tr>`).join('');
      container.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th></tr></thead><tbody>${rows}</tbody></table>`;
    } catch (e) { container.innerHTML = '<div class="error">Error loading users</div>'; }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    if (document.getElementById('users-table')) fetchUsers();
    const search = document.getElementById('user-search');
    if (search) search.addEventListener('keydown', (e)=>{ if (e.key==='Enter') fetchUsers(); });
  });

  window.fetchUsers = fetchUsers;
})();
