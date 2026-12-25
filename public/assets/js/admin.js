// Panel de administración
import { firebase } from './firebase.js';
import { AJUSTES } from './datos.js';
import { esc, soles, slugificar, soloNumeros } from './plantillas.js';
import { ilustracion, TIPOS, TONOS } from './arte.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = $('#admin');
let db, fs, au, auth, ajustes = { ...AJUSTES }, productos = [], reclamos = [], pestana = 'productos', editando = null, fotos = [], borradas = [], nuevas = [];
const cacheFotos = {};

function aviso(t) { const a = $('.aviso'); a.textContent = t; a.hidden = false; clearTimeout(a.t); a.t = setTimeout(() => a.hidden = true, 4500); }
const fallo = e => { console.error(e); aviso(e.code === 'permission-denied' ? 'Sin permiso: revisa tu UID en las reglas de Firestore y publícalas.' : 'Error: ' + e.message); };

const campo = (l, n, v, tipo = 'text', extra = '') => `<label>${l}<input type="${tipo}" name="${n}" value="${esc(v ?? '')}" ${extra}></label>`;
const area = (l, n, v, filas = 3) => `<label>${l}<textarea name="${n}" rows="${filas}">${esc(v ?? '')}</textarea></label>`;
const lista = (l, n, v, opciones) => `<label>${l}<select name="${n}">${opciones.map(([o, t]) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const check = (l, n, v) => `<label class="check"><input type="checkbox" name="${n}"${v ? ' checked' : ''}> ${l}</label>`;

const SECCIONES = {
  inicio: ['Portada y textos', a => area('Franja de anuncio (arriba)', 'anuncio', a.anuncio, 2) + campo('Frase manuscrita', 'heroEtiqueta', a.heroEtiqueta) + campo('Título principal', 'heroTitulo', a.heroTitulo) + area('Texto de portada', 'heroTexto', a.heroTexto) + area('Nuestra historia', 'nosotros', a.nosotros, 8)],
  contacto: ['Contacto y negocio', a => campo('WhatsApp (9 dígitos)', 'whatsapp', a.whatsapp, 'tel') + campo('Instagram (enlace completo https://…)', 'instagram', a.instagram, 'url') + campo('Facebook (enlace)', 'facebook', a.facebook, 'url') + campo('TikTok (enlace)', 'tiktok', a.tiktok, 'url') + campo('Correo', 'correo', a.correo, 'email') + campo('Razón social o nombre del titular', 'razonSocial', a.razonSocial) + campo('RUC', 'ruc', a.ruc) + campo('Dirección visible', 'direccion', a.direccion) + campo('Libro de Reclamaciones externo (opcional, reemplaza al de la web)', 'libroExterno', a.libroExterno, 'url')],
  tienda: ['Categorías, envíos y pagos', a => area('Categorías (una por línea)', 'categorias', a.categorias.join('\n'), 6) + area('Distritos de entrega (uno por línea)', 'zonas', a.zonas.join('\n'), 8) + area('Entregas en Arequipa', 'envioArequipa', a.envioArequipa) + area('Envíos al resto del Perú', 'envioPeru', a.envioPeru) + area('Formas de pago', 'pagos', a.pagos, 2) + check('Mostrar diseños de muestra mientras no haya productos propios', 'mostrarEjemplos', a.mostrarEjemplos)],
  faq: ['Preguntas', a => [...a.faq, { p: '', r: '' }, { p: '', r: '' }].map((f, i) => `<div class="caja">${campo('Pregunta ' + (i + 1), 'p' + i, f.p)}${area('Respuesta', 'r' + i, f.r)}</div>`).join('') + '<p>Para borrar una pregunta, deja su título vacío.</p>'],
  seo: ['Google y colores', a => campo('Título en Google (ideal: menos de 60 letras)', 'seoTitulo', a.seoTitulo) + area('Descripción en Google (ideal: menos de 160 letras)', 'seoDescripcion', a.seoDescripcion) + campo('Dominio propio (ej. https://tissuteulu.pe)', 'dominio', a.dominio, 'url') + campo('Código de verificación de Google Search Console', 'googleVerificacion', a.googleVerificacion) + campo('Color principal', 'colorPrincipal', a.colorPrincipal, 'color') + campo('Color suave', 'colorSuave', a.colorSuave, 'color') + campo('Color de fondo', 'colorFondo', a.colorFondo, 'color') + '<p>Los textos para Google se actualizan al volver a publicar la web (ver Ayuda).</p>']
};

function marco(cuerpo) {
  raiz.innerHTML = `<div class="barra"><img src="/assets/img/logo-claro.webp" alt=""><b>Administrador</b><a href="/" target="_blank">Ver web</a><a href="#" data-salir>Salir</a></div>
<div class="pestanas">${[['productos', 'Productos'], ...Object.entries(SECCIONES).map(([k, v]) => [k, v[0]]), ['reclamos', `Reclamos (${reclamos.filter(r => r.estado !== 'atendido').length})`], ['ayuda', 'Ayuda']].map(([k, t]) => `<button data-tab="${k}" class="${k === pestana ? 'activo' : ''}">${t}</button>`).join('')}</div><div class="panel">${cuerpo}</div>`;
}

function pintar() {
  if (pestana === 'productos') return editando ? editor() : listado();
  if (pestana === 'reclamos') return pintarReclamos();
  if (pestana === 'ayuda') return marco(`<div class="caja"><h3>Qué se actualiza al instante</h3><p>Productos, precios, fotos, textos, colores y contacto se ven en la web apenas guardas.</p><h3>Cuándo volver a publicar</h3><p>Para que Google reciba las páginas nuevas de tus productos, ejecuta en tu computadora, dentro de la carpeta del proyecto:</p><p class="nota"><code>firebase deploy</code></p><p>Hazlo cuando agregues productos o cambies textos importantes.</p></div>`);
  marco(`<form data-ajustes class="caja" style="display:grid;gap:14px">${SECCIONES[pestana][1](ajustes)}<button class="btn">Guardar cambios</button></form>`);
}

function listado() {
  marco(`<p><button class="btn" data-nuevo>+ Nuevo producto</button></p>${productos.length ? productos.map(p => `<div class="fila"><div class="mini">${p.fotos?.[0] ? `<img data-ver="${esc(p.fotos[0])}" alt="">` : ilustracion(p.ilustracion?.tipo, p.ilustracion?.tono)}</div><div><b>${esc(p.nombre)}</b><small>${esc(p.categoria)} · ${soles(p.precio)}${p.visible ? '' : ' · OCULTO'}${p.destacado ? ' · ★ portada' : ''}</small></div><button class="btn chico" data-editar="${esc(p.id)}">Editar</button></div>`).join('') : '<div class="caja">Aún no tienes productos propios. La web muestra diseños de muestra hasta que agregues el primero.</div>'}`);
  verFotos();
}

async function verFotos() {
  for (const img of $$('img[data-ver]')) {
    const id = img.dataset.ver;
    cacheFotos[id] ??= (await fs.getDoc(fs.doc(db, 'fotos', id))).data()?.data;
    if (cacheFotos[id]) img.src = cacheFotos[id];
  }
}

function editor() {
  const p = editando;
  marco(`<form data-producto class="caja" style="display:grid;gap:14px"><h2>${p.id ? 'Editar producto' : 'Nuevo producto'}</h2>
${campo('Nombre', 'nombre', p.nombre, 'text', 'required maxlength="80"')}${lista('Categoría', 'categoria', p.categoria, ajustes.categorias.map(c => [c, c]))}
${campo('Precio en soles (0 = "Precio a consultar")', 'precio', p.precio || 0, 'number', 'min="0" step="0.10"')}
${area('Descripción (incluye de qué es, para quién y ocasión: ayuda en Google)', 'descripcion', p.descripcion, 5)}
${campo('Tamaño', 'tamano', p.tamano)}${campo('Material', 'material', p.material)}${campo('Plazo de entrega', 'plazo', p.plazo)}${campo('Colores disponibles (separados por coma)', 'colores', (p.colores || []).join(', '))}
${lista('Disponibilidad', 'entrega', p.entrega || 'pedido', [['pedido', 'Se teje a pedido'], ['stock', 'Entrega inmediata']])}
<label>Fotos (hasta 5; la primera es la principal)<input type="file" accept="image/*" multiple data-subir></label><div class="fotos">${fotos.map((id, i) => `<figure><img data-ver="${esc(id)}" alt="Foto ${i + 1}"><button type="button" data-quitar="${i}" aria-label="Quitar foto">✕</button></figure>`).join('')}</div>
${lista('Dibujo si no hay foto', 'tipo', p.ilustracion?.tipo || 'oso', TIPOS.map(t => [t, t]))}${lista('Color del dibujo', 'tono', p.ilustracion?.tono || 'cafe', TONOS.map(t => [t, t]))}
${campo('Orden (menor aparece primero)', 'orden', p.orden ?? 10, 'number')}${check('Visible en la tienda', 'visible', p.visible !== false)}${check('Destacado en la portada', 'destacado', p.destacado)}
<button class="btn">Guardar producto</button><button type="button" class="btn claro" data-volver>Cancelar</button>${p.id ? '<button type="button" class="peligro" data-borrar>Eliminar producto</button>' : ''}</form>`);
  verFotos();
}

// Reduce la foto para que quepa en la base de datos (plan gratuito)
async function comprimir(archivo) {
  const img = await createImageBitmap(archivo);
  for (const [lado, q] of [[1200, .82], [1000, .75], [800, .7], [600, .65]]) {
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', q);
    if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q);
    if (d.length < 400000) return d;
  }
  throw new Error('La foto es demasiado grande.');
}
const borrarFotos = ids => Promise.all(ids.map(id => fs.deleteDoc(fs.doc(db, 'fotos', id))));
function leerFormulario(f) {
  // Conserva lo escrito al volver a dibujar el editor
  const v = Object.fromEntries(new FormData(f));
  return { ...editando, ...v, precio: Number(v.precio) || 0, orden: Number(v.orden) || 0, colores: String(v.colores).split(',').map(s => s.trim()).filter(Boolean), visible: 'visible' in v, destacado: 'destacado' in v, ilustracion: { tipo: v.tipo, tono: v.tono } };
}

function pintarReclamos() {
  marco((reclamos.length ? `<p><button class="btn chico" data-csv>Descargar todo (CSV)</button></p>` : '<div class="caja">No hay reclamos registrados.</div>') + reclamos.map(r => `<form class="caja" data-responder="${esc(r.numero)}"><h3>N.° ${esc(r.numero)} · ${esc(r.tipo)} · ${r.estado === 'atendido' ? '✅ Atendido' : '⏳ Pendiente'}</h3><p>${r.fecha?.toDate().toLocaleString('es-PE') || ''} — responder en máximo 15 días hábiles.</p>
<dl>${['nombre', 'documento', 'telefono', 'correo', 'domicilio', 'apoderado', 'bien', 'monto', 'descripcion', 'detalle', 'pedido'].filter(k => r[k]).map(k => `<dt>${k}</dt><dd>${esc(r[k])}</dd>`).join('')}</dl>${area('Tu respuesta', 'respuesta', r.respuesta, 4)}<p class="botones"><button class="btn chico">Guardar como atendido</button><a class="btn chico claro" style="border-color:#ccc" href="mailto:${esc(r.correo)}?subject=${encodeURIComponent('Respuesta a tu ' + r.tipo + ' N.° ' + r.numero)}&body=${encodeURIComponent(r.respuesta || '')}">Enviar por correo</a></p></form>`).join(''));
}

async function cargar() {
  const [a, p, r] = await Promise.all([fs.getDoc(fs.doc(db, 'config', 'ajustes')), fs.getDocs(fs.collection(db, 'productos')), fs.getDocs(fs.collection(db, 'reclamos'))]);
  ajustes = { ...AJUSTES, ...a.data() };
  productos = p.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (x.orden ?? 99) - (y.orden ?? 99));
  reclamos = r.docs.map(d => d.data()).sort((x, y) => y.numero - x.numero);
  pintar();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button, a'); if (!t) return; const d = t.dataset;
  try {
    if ('olvide' in d) {
      const correo = t.form.correo.value.trim();
      if (!correo) return aviso('Escribe tu correo arriba y vuelve a tocar.');
      await au.sendPasswordResetEmail(auth, correo); aviso('Si la cuenta existe, te llegará un correo para cambiar la contraseña.');
    }
    else if ('salir' in d) { e.preventDefault(); await au.signOut(auth); }
    else if (d.tab) { if (editando) { await borrarFotos(nuevas); editando = null; } pestana = d.tab; pintar(); }
    else if ('nuevo' in d) { editando = { categoria: ajustes.categorias[0], visible: true, destacado: true }; fotos = []; borradas = []; nuevas = []; pintar(); }
    else if (d.editar) { editando = { ...productos.find(p => p.id === d.editar) }; fotos = [...(editando.fotos || [])]; borradas = []; nuevas = []; pintar(); }
    else if ('volver' in d) { await borrarFotos(nuevas); editando = null; pintar(); }
    else if (d.quitar) { editando = leerFormulario(t.form); borradas.push(...fotos.splice(Number(d.quitar), 1)); pintar(); }
    else if ('borrar' in d && confirm(`¿Eliminar "${editando.nombre}"? No se puede deshacer.`)) {
      await fs.deleteDoc(fs.doc(db, 'productos', editando.id)); await borrarFotos([...new Set([...fotos, ...borradas])]); editando = null; aviso('Producto eliminado'); await cargar();
    } else if ('csv' in d) {
      const k = ['numero', 'fecha', 'tipo', 'estado', 'nombre', 'documento', 'telefono', 'correo', 'domicilio', 'apoderado', 'bien', 'monto', 'descripcion', 'detalle', 'pedido', 'respuesta'];
      const celda = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
      const csv = '\ufeff' + [k.join(','), ...reclamos.map(r => k.map(c => celda(c === 'fecha' ? r.fecha?.toDate().toISOString() : r[c])).join(','))].join('\n');
      Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'libro-de-reclamaciones.csv' }).click();
    }
  } catch (err) { fallo(err); }
});

document.addEventListener('change', async e => {
  if (!e.target.matches('[data-subir]')) return;
  const archivos = [...e.target.files].slice(0, 5 - fotos.length);
  editando = leerFormulario(e.target.form);
  try {
    aviso('Subiendo fotos…');
    for (const f of archivos) {
      const data = await comprimir(f), id = `${fs.doc(fs.collection(db, 'fotos')).id}.${data.startsWith('data:image/webp') ? 'webp' : 'jpg'}`;
      await fs.setDoc(fs.doc(db, 'fotos', id), { data }); cacheFotos[id] = data; fotos.push(id); nuevas.push(id);
    }
    aviso('Fotos listas. No olvides guardar el producto.');
  } catch (err) { fallo(err); }
  pintar();
});

document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, boton = e.submitter; if (boton) boton.disabled = true;
  try {
    if ('login' in f.dataset) {
      try { await au.signInWithEmailAndPassword(auth, f.correo.value.trim(), f.clave.value); }
      catch (err) {
        console.error(err.code);
        aviso(err.code === 'auth/too-many-requests' ? 'Demasiados intentos. Espera unos minutos.'
          : err.code === 'auth/operation-not-allowed' ? 'Falta activar «Correo/contraseña» en Firebase.'
          : err.code === 'auth/network-request-failed' ? 'Sin conexión. Inténtalo otra vez.'
          : 'Correo o contraseña incorrectos.');
      }
    } else if ('producto' in f.dataset) {
      const p = leerFormulario(f);
      let slug = p.slug || slugificar(p.nombre) || 'pieza';
      for (let n = 2, raizSlug = slug; productos.some(x => x.slug === slug && x.id !== p.id); n++) slug = `${raizSlug}-${n}`;
      const datos = Object.fromEntries(['nombre', 'categoria', 'precio', 'descripcion', 'tamano', 'material', 'plazo', 'colores', 'entrega', 'orden', 'visible', 'destacado', 'ilustracion'].map(k => [k, p[k]]));
      const ref = p.id ? fs.doc(db, 'productos', p.id) : fs.doc(fs.collection(db, 'productos'));
      await fs.setDoc(ref, { ...datos, slug, fotos, actualizado: fs.serverTimestamp() });
      await borrarFotos(borradas); editando = null; aviso('Producto guardado'); await cargar();
    } else if ('ajustes' in f.dataset) {
      const v = Object.fromEntries(new FormData(f)), cambios = { ...v };
      if (pestana === 'tienda') { for (const k of ['categorias', 'zonas']) cambios[k] = v[k].split('\n').map(s => s.trim()).filter(Boolean); cambios.mostrarEjemplos = 'mostrarEjemplos' in v; }
      if (pestana === 'faq') { const faq = []; for (let i = 0; `p${i}` in v; i++) if (v[`p${i}`].trim()) faq.push({ p: v[`p${i}`].trim(), r: v[`r${i}`].trim() }); Object.keys(cambios).forEach(k => delete cambios[k]); cambios.faq = faq; }
      if (cambios.whatsapp) cambios.whatsapp = soloNumeros(cambios.whatsapp);
      if (cambios.dominio) cambios.dominio = cambios.dominio.replace(/\/+$/, '');
      await fs.setDoc(fs.doc(db, 'config', 'ajustes'), cambios, { merge: true });
      Object.assign(ajustes, cambios); aviso('Guardado. Ya se ve en la web.');
    } else if (f.dataset.responder) {
      const respuesta = new FormData(f).get('respuesta').trim();
      if (!respuesta) throw new Error('Escribe la respuesta primero.');
      await fs.updateDoc(fs.doc(db, 'reclamos', f.dataset.responder), { respuesta, estado: 'atendido', respondido: fs.serverTimestamp() });
      await cargar(); aviso('Respuesta guardada. Envíala también por correo.');
    }
  } catch (err) { fallo(err); }
  if (boton) boton.disabled = false;
});

const puerta = msg => raiz.innerHTML = `<div class="ancho angosto centro bloque acceso"><img src="/assets/img/logo.webp" width="160" alt="Tissu Teulu"><h1>Administrador</h1><p>${msg}</p>
<form data-login><label>Usuario (correo)<input name="correo" type="email" required autocomplete="username"></label><label>Contraseña<input name="clave" type="password" required autocomplete="current-password"></label>
<button class="btn">Entrar</button><button type="button" class="enlace" data-olvide>Olvidé mi contraseña</button></form></div>`;

(async () => {
  const fb = await firebase();
  if (!fb) { raiz.innerHTML = '<p class="centro bloque">Falta conectar Firebase para usar el administrador. Sigue los pasos del archivo LEEME.</p>'; return; }
  ({ db, fs } = fb);
  au = await import(`${fb.V}/firebase-auth.js`); auth = au.getAuth(fb.app);
  au.onAuthStateChanged(auth, async user => {
    if (!user) return puerta('Entra con la cuenta autorizada.');
    try { await cargar(); }
    catch (e) { if (e.code !== 'permission-denied') return fallo(e); await au.signOut(auth); puerta(`La cuenta ${esc(user.email)} no tiene permiso.`); aviso('Cuenta sin permiso de administrador.'); }
  });
})();
