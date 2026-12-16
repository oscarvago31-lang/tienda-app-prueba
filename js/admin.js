import { sb, CATS, $, esc, mxn, cat, toast, pic, fotoUrl } from './common.js';

let PRODS = [];
let editando = null;   // producto que se está editando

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
      <div><div>${esc(p.nombre)}</div><div class="small">${esc(cat(p.categoria).n)} · ${mxn(p.precio)}${p.disponible ? '' : ' · <b>Agotado</b>'}</div></div>
      <div class="acts">
        <button class="ghost" type="button" data-edit="${esc(p.id)}">Editar</button>
        <button class="ghost" type="button" data-del="${esc(p.id)}">Borrar</button>
      </div>
    </div>`).join('') : `<p class="small">${PRODS.length ? 'Sin resultados.' : 'Aún no hay productos. Agrega el primero con el formulario.'}</p>`;
}

function limpiarForm() {
  editando = null;
  $('#fProd').reset(); $('#pDisp').checked = true;
  $('#pPrev').innerHTML = '';
  $('#fTitulo').textContent = 'Nuevo producto';
  $('#pCancelar').hidden = true;
}

function editar(p) {
  editando = p;
  $('#pNombre').value = p.nombre;
  $('#pPrecio').value = p.precio;
  $('#pCat').value = p.categoria;
  $('#pDesc').value = p.descripcion || '';
  $('#pDisp').checked = p.disponible;
  $('#pFoto').value = '';
  $('#pPrev').innerHTML = p.foto ? `<img src="${esc(fotoUrl(p.foto))}" alt="">` : '';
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

$('#pFoto').addEventListener('change', () => {
  const f = $('#pFoto').files[0];
  $('#pPrev').innerHTML = f ? `<img src="${URL.createObjectURL(f)}" alt="">` : (editando && editando.foto ? `<img src="${esc(fotoUrl(editando.foto))}" alt="">` : '');
});

$('#fProd').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#pGuardar'); btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    let foto = editando ? editando.foto : null;
    const archivo = $('#pFoto').files[0];
    if (archivo) {
      const blob = await comprimir(archivo);
      const ruta = crypto.randomUUID() + '.jpg';
      const up = await sb.storage.from('fotos').upload(ruta, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (up.error) throw up.error;
      if (foto) await sb.storage.from('fotos').remove([foto]);   // borra la foto anterior
      foto = ruta;
    }
    const datos = {
      nombre: $('#pNombre').value.trim(),
      precio: Number($('#pPrecio').value) || 0,
      categoria: $('#pCat').value,
      descripcion: $('#pDesc').value.trim(),
      disponible: $('#pDisp').checked,
      foto
    };
    const r = editando
      ? await sb.from('productos').update(datos).eq('id', editando.id)
      : await sb.from('productos').insert(datos);
    if (r.error) throw r.error;
    toast(editando ? 'Producto actualizado' : 'Producto agregado');
    limpiarForm();
    await cargarProductos();
  } catch (err) {
    toast('No se pudo guardar: ' + (err.message || err));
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
  if (p.foto) await sb.storage.from('fotos').remove([p.foto]);
  if (editando && editando.id === p.id) limpiarForm();
  toast('Producto borrado');
  cargarProductos();
});

// ---------- Inicio ----------
$('#pCat').innerHTML = CATS.map(c => `<option value="${c.id}">${esc(c.n)}</option>`).join('');
revisarSesion();
