import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

export const CATS = [
  { id: 'belleza', n: 'Belleza', d: 'Cremas, perfumes y shampoo', i: '<path d="M9 3h6v3H9zM8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9z"/><path d="M7 12h10"/>' },
  { id: 'bolsos', n: 'Bolsos', d: 'Bolsos y carteras', i: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  { id: 'relojes', n: 'Relojes', d: 'Relojes para dama y caballero', i: '<circle cx="12" cy="12" r="5"/><path d="M9 7l1-4h4l1 4M9 17l1 4h4l1-4M12 10v2l1 1"/>' },
  { id: 'plata', n: 'Plata', d: 'Cadenas, esclavas y aretes', i: '<circle cx="12" cy="15" r="5"/><path d="M9 6l3-3 3 3-3 4z"/>' },
  { id: 'audio', n: 'Audio', d: 'Audífonos y bocinas', i: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/>' },
  { id: 'ropa', n: 'Ropa', d: 'Blusas, playeras y más', i: '<path d="M9 3l3 2 3-2 5 3-2 4-2-1v12H8V9l-2 1-2-4z"/>' }
];

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const mxn = n => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
export const tieneDescuento = p => {
  const normal = Number(p?.precio) || 0;
  const oferta = p?.precio_descuento == null ? null : Number(p.precio_descuento);
  return oferta != null && oferta >= 0 && oferta < normal;
};
export const precioFinal = p => tieneDescuento(p) ? Number(p.precio_descuento) : (Number(p.precio) || 0);
export const porcentajeDescuento = p => tieneDescuento(p)
  ? Math.round((1 - Number(p.precio_descuento) / Number(p.precio)) * 100)
  : 0;
export const cat = id => CATS.find(c => c.id === id) || CATS[0];

export const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

let toastTimer;
export function toast(msg) {
  const e = $('#toast'); if (!e) return;
  e.textContent = msg; e.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (e.hidden = true), 2600);
}

export const fotoUrl = path => path ? sb.storage.from('fotos').getPublicUrl(path).data.publicUrl : '';

// Todas las fotos de un producto, la principal primero.
// (Los productos creados antes de tener varias fotos solo traen "foto".)
export const fotosDe = p => (Array.isArray(p.fotos) && p.fotos.length) ? p.fotos : (p.foto ? [p.foto] : []);

export function pic(p) {
  const f = fotosDe(p)[0];
  if (f) return `<img src="${esc(fotoUrl(f))}" alt="${esc(p.nombre)}" loading="lazy">`;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${cat(p.categoria).i}</svg>`;
}

// La barra del navegador en el celular toma el color principal de css/colores.css
const colorPrincipal = getComputedStyle(document.documentElement).getPropertyValue('--color-principal').trim();
if (colorPrincipal) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colorPrincipal);

// Registra el service worker (lo que hace instalable la app y que abra sin internet)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
