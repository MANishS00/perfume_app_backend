// Common helper for admin pages
window.API = window.API || '/api';

// Simple helper to fetch JSON and handle network errors
async function fetchJson(url, opts) {
  try {
    const res = await fetch(url, opts);
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message || 'Network error' };
  }
}

// Small DOM helper
function qs(id) { return document.getElementById(id); }
