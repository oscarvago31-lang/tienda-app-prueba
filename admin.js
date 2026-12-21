import { sb, CATS, $, esc, mxn, cat, toast, pic, fotoUrl, fotosDe, tieneDescuento, porcentajeDescuento } from './common.js';

const MAX_FOTOS = 8;
let PRODS = [];
let editando = null;   // producto que se está editando
let fotosForm = [];    // fotos del formulario, la principal primero: { ruta, url } ya subidas o { file, url } nuevas

const vistas = ['vLogin', 'vNoAdmin', 'vPanel'];
const mostrar = id => { vistas.forEach(v => ($('#' + v).hidden = v !== id)); $('#salir').hidden = id === 'vLogin'; };

// ---------- Sesión ----------
async function revisarSesion() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return mostrar('vLogin');
  const { data: esAdmin } = await sb.rpc('es_admin');
  if (!esAdmin) return mostrar('vNoAdmin');
  mostrar('vPanel');
  await Promise.all([cargarConfig(), cargarProductos()]);
}

$('#fLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#lBtn'); btn.disabled = true; $('#lErr').hidden = true;
  const { error } = await sb.auth.signInWithPassword({ email: $('#lEmail').value.trim(), password: $('#lPass').value });
  btn.disabled = false;
  if (error) { $('#lErr').textContent = 'Correo o contraseña incorrectos.'; $('#lErr').hidden = false; return; }
  $('#lPass').value = '';
  revisarSesion();
});

$('#salir').addEventListener('click', async () => { await sb.auth.signOut(); mostrar('vLogin'); });

// ---------- Datos de la tienda ----------
async function cargarConfig() {
  const { data } = await sb.from('config').select('*').eq('id', 1).maybeSingle();
  if (!data) return;
  $('#cNombre').value = data.nombre || '';
  $('#cWa').value = data.whatsapp || '';
  $('#cZona').value = data.zona || '';
  $('#logo').textContent = 'Administrar · ' + (data.nombre || 'Mi tienda');
}

$('#fCfg').addEventListener('submit', async e => {
  e.preventDefault();
  const { error } = await sb.from('config').update({
    nombre: $('#cNombre').value.trim(),
    whatsapp: $('#cWa').value.replace(/\D/g, ''),
    zona: $('#cZona').value.trim()
  }).eq('id', 1);
  toast(error ? 'No se pudo guardar: ' + error.message : 'Datos guardados');
  if (!error) cargarConfig();
});

// ---------- Productos ----------
async function cargarProductos() {
  const { data, error } = await sb.from('productos').select('*').order('creado', { ascending: false });
  if (error) { $('#lista').innerHTML = `<p class="err">${esc(error.message)}</p>`; return; }
  PRODS = data || [];
  renderLista();
}

function renderLista() {
  const q = $('#aBuscar').value.trim().toLowerCase();
  const l = PRODS.filter(p => !q || p.nombre.toLowerCase().includes(q));
  $('#cuenta').textContent = PRODS.length + (PRODS.length === 1 ? ' producto' : ' productos');
  $('#lista').innerHTML = l.length ? l.map(p => `
    <div class="al">
      <div class="ph">${pic(p)}</div>
      <div><div>${esc(p.nombre)}</div><div class="small">${esc(cat(p.categoria).n)} · ${tieneDescuento(p) ? `<s>${mxn(p.precio)}</s> <b>${mxn(p.precio_descuento)}</b> <span class="discount">-${porcentajeDescuento(p)}%</span>` : mxn(p.precio)}${fotosDe(p).length > 1 ? ' · ' + fotosDe(p).length + ' fotos' : ''}${p.disponible ? '' : ' · <b>Agotado</b>'}</div></div>
      <div class="acts">
        <button class="ghost" type="button" data-edit="${esc(p.id)}">Editar</button>
        <button class="ghost" type="button" data-del="${esc(p.id)}">Borrar</button>
      </div>
    </div>`).join('') : `<p class="small">${PRODS.length ? 'Sin resultados.' : 'Aún no hay productos. Agrega el primero con el formulario.'}</p>`;
}

// ---------- Fotos del formulario ----------
function ponerFotos(lista) {
  fotosForm.forEach(f => f.file && URL.revokeObjectURL(f.url));
  fotosForm = lista;
  renderFotos();
}

function renderFotos() {
  $('#pPrev').innerHTML = fotosForm.map((f, i) => `
    <div class="fe${i === 0 ? ' main' : ''}">
      <img src="${esc(f.url)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="lbl">Principal</span>' : ''}
      <div class="acts">
        ${i === 0 ? '<span></span>' : `<button type="button" data-main="${i}" title="Usar como principal" aria-label="Usar foto ${i + 1} como principal">★</button>`}
        <button type="button" data-quitar="${i}" title="Quitar" aria-label="Quitar foto ${i + 1}">✕</button>
      </div>
    </div>`).join('');
}

$('#pFoto').addEventListener('change', () => {
  const nuevas = [...$('#pFoto').files];
  const lugar = MAX_FOTOS - fotosForm.length;
  if (nuevas.length > lugar) toast(`Máximo ${MAX_FOTOS} fotos por producto`);
  fotosForm.push(...nuevas.slice(0, Math.max(0, lugar)).map(file => ({ file, url: URL.createObjectURL(file) })));
  $('#pFoto').value = '';   // permite volver a elegir el mismo archivo
  renderFotos();
});

$('#pPrev').addEventListener('click', e => {
  const m = e.target.closest('[data-main]');
  if (m) { const [f] = fotosForm.splice(Number(m.dataset.main), 1); fotosForm.unshift(f); renderFotos(); return; }
  const q = e.target.closest('[data-quitar]');
  if (q) { const [f] = fotosForm.splice(Number(q.dataset.quitar), 1); if (f.file) URL.revokeObjectURL(f.url); renderFotos(); }
});

function limpiarForm() {
  editando = null;
  $('#fProd').reset(); $('#pDisp').checked = true;
  ponerFotos([]);
  $('#fTitulo').textContent = 'Nuevo producto';
  $('#pCancelar').hidden = true;
}

function editar(p) {
  editando = p;
  $('#pNombre').value = p.nombre;
  $('#pPrecio').value = p.precio;
  $('#pPrecioDescuento').value = p.precio_descuento ?? '';
  $('#pCat').value = p.categoria;
  $('#pDesc').value = p.descripcion || '';
  $('#pDisp').checked = p.disponible;
  $('#pFoto').value = '';
  ponerFotos(fotosDe(p).map(ruta => ({ ruta, url: fotoUrl(ruta) })));
  $('#fTitulo').textContent = 'Editar producto';
  $('#pCancelar').hidden = false;
  $('#fProd').scrollIntoView({ behavior: 'smooth' });
}

// Reduce la foto a 1200 px máx. y la guarda como JPG para ahorrar espacio (1 GB gratis)
async function comprimir(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}

$('#fProd').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#pGuardar'); btn.disabled = true; btn.textContent = 'Guardando…';
  const subidas = [];   // fotos nuevas subidas en este intento (se borran si algo falla)
  try {
    const rutas = [];
    const nuevas = fotosForm.filter(f => f.file).length;
    for (const f of fotosForm) {
      if (f.ruta) { rutas.push(f.ruta); continue; }
      btn.textContent = `Subiendo foto ${subidas.length + 1} de ${nuevas}…`;
      const blob = await comprimir(f.file);
      const ruta = crypto.randomUUID() + '.jpg';
      const up = await sb.storage.from('fotos').upload(ruta, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (up.error) throw up.error;
      subidas.push(ruta); rutas.push(ruta);
    }
    btn.textContent = 'Guardando…';
    const normal = Number($('#pPrecio').value) || 0;
    const descuentoInput = $('#pPrecioDescuento').value.trim();
    const descuento = descuentoInput === '' ? null : Number(descuentoInput);
    if (descuento != null && descuento >= normal) {
      throw new Error('El precio con descuento debe ser menor que el precio normal');
    }
    const datos = {
      nombre: $('#pNombre').value.trim(),
      precio: normal,
      precio_descuento: descuento,
      categoria: $('#pCat').value,
      descripcion: $('#pDesc').value.trim(),
      disponible: $('#pDisp').checked,
      fotos: rutas,
      foto: rutas[0] || null   // la principal, para compatibilidad
    };
    const r = editando
      ? await sb.from('productos').update(datos).eq('id', editando.id)
      : await sb.from('productos').insert(datos);
    if (r.error) throw r.error;
    // Borra del almacenamiento las fotos que se quitaron
    const quitadas = editando ? fotosDe(editando).filter(x => !rutas.includes(x)) : [];
    if (quitadas.length) await sb.storage.from('fotos').remove(quitadas);
    toast(editando ? 'Producto actualizado' : 'Producto agregado');
    limpiarForm();
    await cargarProductos();
  } catch (err) {
    if (subidas.length) await sb.storage.from('fotos').remove(subidas);
    const msg = String(err.message || err);
    toast(/fotos/.test(msg) && /column/i.test(msg)
      ? 'Falta actualizar la base de datos: corre otra vez supabase/setup.sql en Supabase (ver LEEME).'
      : 'No se pudo guardar: ' + msg);
  }
  btn.disabled = false; btn.textContent = 'Guardar producto';
});

$('#pCancelar').addEventListener('click', limpiarForm);
$('#aBuscar').addEventListener('input', renderLista);

$('#lista').addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]');
  if (ed) { const p = PRODS.find(x => x.id === ed.dataset.edit); if (p) editar(p); return; }
  const del = e.target.closest('[data-del]');
  if (!del) return;
  if (!del.dataset.seguro) {   // primer clic pide confirmación
    del.dataset.seguro = '1'; del.textContent = '¿Seguro?';
    setTimeout(() => { if (del.isConnected) { delete del.dataset.seguro; del.textContent = 'Borrar'; } }, 3000);
    return;
  }
  const p = PRODS.find(x => x.id === del.dataset.del); if (!p) return;
  const { error } = await sb.from('productos').delete().eq('id', p.id);
  if (error) { toast('No se pudo borrar: ' + error.message); return; }
  if (fotosDe(p).length) await sb.storage.from('fotos').remove(fotosDe(p));
  if (editando && editando.id === p.id) limpiarForm();
  toast('Producto borrado');
  cargarProductos();
});

// ---------- Inicio ----------
$('#pCat').innerHTML = CATS.map(c => `<option value="${c.id}">${esc(c.n)}</option>`).join('');
revisarSesion();
