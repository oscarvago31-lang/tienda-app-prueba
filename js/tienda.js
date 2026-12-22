import { sb, CATS, $, esc, mxn, cat, ls, toast, pic, fotosDe, fotoUrl, tieneDescuento, precioFinal } from './common.js';

const ICONO_FOTOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg>';

let PRODS = [];
let CFG = { nombre: 'Mi tienda', whatsapp: '', zona: '' };
let sel = 'todo';
let CART = ls.get('tienda-cart') || {};

// ---------- Carga de datos ----------
async function cargar() {
  const [p, c] = await Promise.all([
    sb.from('productos').select('*').order('creado', { ascending: false }),
    sb.from('config').select('*').eq('id', 1).maybeSingle()
  ]);
  if (c.data) { CFG = c.data; aplicarConfig(); }
  if (p.error) {
    $('#grid').innerHTML = '<p class="empty">No pudimos cargar los productos. Revisa tu conexión e intenta de nuevo.</p>';
    return;
  }
  PRODS = p.data || [];
  renderGrid(); renderCart();
}

function aplicarConfig() {
  const n = CFG.nombre || 'LUNOVA';
  $('#logo').textContent = n;
  document.title = n;
  if (CFG.zona) $('#pie').textContent = 'Pedidos por WhatsApp · Zona de entrega: ' + CFG.zona;
}

// ---------- Catálogo ----------
function renderCats() {
  $('#cats').innerHTML = [{ id: 'todo', n: 'Todo' }, ...CATS]
    .map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${sel === c.id}">${esc(c.n)}</button>`).join('');
}

function renderGrid() {
  const q = $('#q').value.trim().toLowerCase();
  const o = $('#ord').value;
  const l = PRODS.filter(p => (sel === 'todo' || p.categoria === sel) &&
    (!q || (p.nombre + ' ' + (p.descripcion || '')).toLowerCase().includes(q)));
  if (o === 'lo') l.sort((a, b) => precioFinal(a) - precioFinal(b));
  if (o === 'hi') l.sort((a, b) => precioFinal(b) - precioFinal(a));
  const c = sel === 'todo' ? null : cat(sel);
  $('#secT').textContent = c ? c.n : 'Todo';
  $('#secN').textContent = (c ? c.d + ' · ' : '') + l.length + (l.length === 1 ? ' producto' : ' productos');
  $('#grid').innerHTML = l.length ? l.map(p => {
    const n = fotosDe(p).length;
    const descuentoPct = tieneDescuento(p) && Number(p.precio) > 0
      ? Math.round((1 - Number(p.precio_descuento) / Number(p.precio)) * 100)
      : 0;
    return `
    <article class="p">
      <button class="ph" type="button" data-ver="${esc(p.id)}" aria-label="${n > 1 ? `Ver las ${n} fotos de` : 'Ver detalles de'} ${esc(p.nombre)}">${pic(p)}<span class="tag">${esc(cat(p.categoria).n)}</span>${descuentoPct > 0 ? `<span class="oferta">OFERTA · -${descuentoPct}%</span>` : ''}${n > 1 ? `<span class="nfot">${ICONO_FOTOS}${n}</span>` : ''}${p.disponible ? '' : '<span class="out">Agotado</span>'}</button>
      <div class="pb">
        <h3>${esc(p.nombre)}</h3>
        ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ''}
        <div class="pr">
          ${tieneDescuento(p) ? `<div class="price"><b>${mxn(p.precio_descuento)}</b><s>${mxn(p.precio)}</s></div>` : `<div class="price"><b> ${mxn(p.precio)}</b></div>`}
          <button class="btn" type="button" data-add="${esc(p.id)}" ${p.disponible ? '' : 'disabled'}>Agregar</button>
        </div>
      </div>
    </article>`;
  }).join('')
    : `<p class="empty">${PRODS.length ? 'No encontramos productos con esa búsqueda.' : 'Muy pronto tendremos productos aquí.'}</p>`;
}

// ---------- Carrito ----------
const items = () => Object.entries(CART)
  .map(([id, q]) => ({ p: PRODS.find(x => x.id === id), q }))
  .filter(x => x.p && x.p.disponible && x.q > 0);

const guardarCarrito = () => ls.set('tienda-cart', CART);

function renderCart() {
  const it = items();
  $('#cartN').textContent = it.reduce((a, x) => a + x.q, 0);
  $('#cartList').innerHTML = it.length ? it.map(({ p, q }) => `
    <div class="ci">
      <div class="ph">${pic(p)}</div>
      <div><div class="n">${esc(p.nombre)}</div><div class="s">${tieneDescuento(p) ? `<s>${mxn(p.precio)}</s> <b>${mxn(p.precio_descuento)} c/u</b>` : `${mxn(precioFinal(p))} c/u`}</div></div>
      <div class="qty"><button type="button" data-dec="${esc(p.id)}" aria-label="Quitar uno">−</button><span>${q}</span><button type="button" data-inc="${esc(p.id)}" aria-label="Agregar uno">+</button></div>
    </div>`).join('') : '<p class="empty">Tu carrito está vacío.</p>';

  const f = ls.get('tienda-cliente') || {};
  const tot = it.reduce((a, x) => a + x.q * precioFinal(x.p), 0);
  $('#cartFoot').innerHTML = it.length ? `
    <div class="tot"><span>Total</span><b>${mxn(tot)}</b></div>
    <label>Tu nombre<input id="kN" value="${esc(f.n || '')}" maxlength="60" autocomplete="name"></label>
    <label>Entrega<select id="kE">
      <option ${f.e === 'Paso a recoger' ? 'selected' : ''}>Paso a recoger</option>
      <option ${f.e === 'Entrega en punto acordado' ? 'selected' : ''}>Entrega en punto acordado</option>
    </select></label>
    ${CFG.zona ? `<p class="small">Zona de entrega: ${esc(CFG.zona)}</p>` : ''}
    <label>Notas (color, talla, horario…)<input id="kO" value="${esc(f.o || '')}" maxlength="200"></label>
    <div id="waBox"></div>` : '';
  if (it.length) actualizarWhatsApp();
}

function mensaje() {
  const it = items();
  const tot = it.reduce((a, x) => a + x.q * precioFinal(x.p), 0);
  const n = $('#kN').value.trim(), e = $('#kE').value, o = $('#kO').value.trim();
  ls.set('tienda-cliente', { n, e, o });
  return `Hola ${CFG.nombre}, quiero hacer este pedido:\n` +
    it.map(x => `• ${x.q} x ${x.p.nombre} — ${mxn(x.q * precioFinal(x.p))}${tieneDescuento(x.p) ? ` (precio de oferta ${mxn(precioFinal(x.p))}, antes ${mxn(x.p.precio)} c/u)` : ''}`).join('\n') +
    `\nTotal: ${mxn(tot)}\nNombre: ${n || '-'}\nEntrega: ${e}` + (o ? `\nNotas: ${o}` : '');
}

function actualizarWhatsApp() {
  const msg = mensaje();
  const num = String(CFG.whatsapp || '').replace(/\D/g, '');
  const box = $('#waBox');
  box.dataset.msg = msg;
  if (num.length < 10) {
    box.innerHTML = '<p class="small">Copia tu pedido y envíalo por mensaje a la tienda.</p><button class="ghost" type="button" id="copyMsg">Copiar pedido</button>';
    return;
  }
  const url = 'https://wa.me/' + (num.length === 10 ? '52' + num : num) + '?text=' + encodeURIComponent(msg);
  box.innerHTML = `<a class="wa" href="${esc(url)}" target="_blank" rel="noopener">Enviar pedido por WhatsApp</a>
    <p class="small">Se abre WhatsApp con tu pedido listo. Lo confirmamos por ahí.</p>`;
}

// ---------- Ficha del producto (galería de fotos) ----------
let fichaP = null, fichaI = 0;

function abrirFicha(p) {
  fichaP = p; fichaI = 0;
  const fs = fotosDe(p), n = fs.length;
  const descuentoPct = tieneDescuento(p) && Number(p.precio) > 0
    ? Math.round((1 - Number(p.precio_descuento) / Number(p.precio)) * 100)
    : 0;
  $('#fichaBody').innerHTML = `
    <div class="fg" id="fg">
      ${n ? `<img id="fgImg" src="${esc(fotoUrl(fs[0]))}" alt="">` : pic(p)}
      ${descuentoPct > 0 ? `<span class="oferta oferta-ficha">OFERTA · -${descuentoPct}%</span>` : ''}
      ${n > 1 ? `
        <button class="nav fprev" type="button" data-paso="-1" aria-label="Foto anterior">‹</button>
        <button class="nav fnext" type="button" data-paso="1" aria-label="Foto siguiente">›</button>
        <span class="cnt" id="fgCnt" aria-live="polite"></span>` : ''}
    </div>
    ${n > 1 ? `<div class="thumbs">${fs.map((r, i) => `
      <button type="button" data-foto="${i}" aria-label="Ver foto ${i + 1} de ${n}"><img src="${esc(fotoUrl(r))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    <div class="fb">
      <span class="small">${esc(cat(p.categoria).n)}</span>
      <h2 id="fichaT">${esc(p.nombre)}</h2>
      ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ''}
      <div class="pr">
        ${tieneDescuento(p) ? `<div class="price"><b>${mxn(p.precio_descuento)}</b><s>${mxn(p.precio)}</s></div>` : `<div class="price"><b>${mxn(p.precio)}</b></div>`}
        ${p.disponible
        ? `<button class="btn" type="button" data-add="${esc(p.id)}">Agregar al carrito</button>`
        : '<button class="btn" type="button" disabled>Agotado</button>'}</div>
    </div>`;
  if (n) mostrarFoto(0);
  $('#ficha').showModal();
}

function mostrarFoto(i) {
  const fs = fotosDe(fichaP), n = fs.length;
  if (!n) return;
  fichaI = (i + n) % n;
  const img = $('#fgImg');
  img.src = fotoUrl(fs[fichaI]);
  img.alt = fichaP.nombre + (n > 1 ? ` · foto ${fichaI + 1} de ${n}` : '');
  if (n > 1) {
    $('#fgCnt').textContent = `${fichaI + 1} / ${n}`;
    document.querySelectorAll('#ficha [data-foto]').forEach(b => {
      const activa = Number(b.dataset.foto) === fichaI;
      b.setAttribute('aria-current', activa);
      if (activa) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
}

const cerrarFicha = () => { if ($('#ficha').open) $('#ficha').close(); };

// Cerrar al tocar fuera de la ficha
$('#ficha').addEventListener('click', e => { if (e.target.id === 'ficha') cerrarFicha(); });

// Flechas del teclado
$('#ficha').addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') mostrarFoto(fichaI - 1);
  if (e.key === 'ArrowRight') mostrarFoto(fichaI + 1);
});

// Deslizar con el dedo
let toqueX = null;
$('#ficha').addEventListener('pointerdown', e => { if (e.target.closest('#fg')) toqueX = e.clientX; });
$('#ficha').addEventListener('pointerup', e => {
  if (toqueX === null) return;
  const dx = e.clientX - toqueX; toqueX = null;
  if (Math.abs(dx) > 40) mostrarFoto(fichaI + (dx < 0 ? 1 : -1));
});

// ---------- Paneles ----------
function abrir() { $('#ov').hidden = false; $('#cart').hidden = false; $('#cart .x').focus(); }
function cerrar() { $('#ov').hidden = true; $('#cart').hidden = true; }

// ---------- Eventos ----------
document.addEventListener('click', e => {
  const t = e.target; let b;
  if ((b = t.closest('[data-cat]'))) { sel = b.dataset.cat; renderCats(); renderGrid(); return; }
  if ((b = t.closest('[data-ver]'))) { const p = PRODS.find(x => x.id === b.dataset.ver); if (p) abrirFicha(p); return; }
  if ((b = t.closest('[data-foto]'))) { mostrarFoto(Number(b.dataset.foto)); return; }
  if ((b = t.closest('[data-paso]'))) { mostrarFoto(fichaI + Number(b.dataset.paso)); return; }
  if (t.closest('[data-cerrar-ficha]')) { cerrarFicha(); return; }
  if ((b = t.closest('[data-add]'))) { const id = b.dataset.add; CART[id] = (CART[id] || 0) + 1; guardarCarrito(); renderCart(); cerrarFicha(); toast('Agregado al carrito'); return; }
  if ((b = t.closest('[data-inc]'))) { CART[b.dataset.inc]++; guardarCarrito(); renderCart(); return; }
  if ((b = t.closest('[data-dec]'))) { const id = b.dataset.dec; CART[id]--; if (CART[id] <= 0) delete CART[id]; guardarCarrito(); renderCart(); return; }
  if (t.closest('#cartBtn')) { renderCart(); abrir(); return; }
  if (t.closest('[data-close]') || t.id === 'ov') { cerrar(); return; }
  if (t.closest('#copyMsg')) {
    navigator.clipboard.writeText($('#waBox').dataset.msg).then(() => toast('Pedido copiado'), () => toast('No se pudo copiar'));
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
document.addEventListener('input', e => {
  if (e.target.id === 'q') renderGrid();
  if (e.target.id === 'kN' || e.target.id === 'kO') actualizarWhatsApp();
});
document.addEventListener('change', e => {
  if (e.target.id === 'ord') renderGrid();
  if (e.target.id === 'kE') actualizarWhatsApp();
});

// ---------- Botón "Instalar app" ----------
let promptInstalar = null;
const yaInstalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ocultoHasta = ls.get('tienda-install-oculto') || 0;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); promptInstalar = e;
  if (!yaInstalada && Date.now() > ocultoHasta) $('#install').hidden = false;
});
const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
if (esIOS && !yaInstalada && Date.now() > ocultoHasta) {
  $('#installTxt').textContent = 'Para instalarla: toca Compartir y luego «Agregar a pantalla de inicio».';
  $('#installBtn').hidden = true;
  setTimeout(() => ($('#install').hidden = false), 4000);
}
$('#installBtn').addEventListener('click', async () => {
  if (!promptInstalar) return;
  promptInstalar.prompt(); await promptInstalar.userChoice;
  promptInstalar = null; $('#install').hidden = true;
});
$('#installX').addEventListener('click', () => {
  $('#install').hidden = true;
  ls.set('tienda-install-oculto', Date.now() + 7 * 864e5);
});

renderCats();
renderCart();
cargar();
