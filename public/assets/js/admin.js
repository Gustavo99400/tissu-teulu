// Panel de administración (pensado primero para celular)
import { firebase } from './firebase.js';
import { AJUSTES } from './datos.js';
import { esc, soles, slugificar, soloNumeros } from './plantillas.js';
import { ilustracion, TIPOS, TONOS } from './arte.js';
import { ico } from './iconos-admin.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = $('#admin');
let db, fs, au, auth, usuario = null;
let ajustes = { ...AJUSTES }, productos = [], reclamos = [];
let ed = null, form = null, sucio = false, subiendo = false, rutaActual = '';
let busqueda = '', filtro = 'Todos';
const cacheFotos = {};

/* ---------- utilidades ---------- */
function aviso(t, malo) { const a = $('.aviso'); a.textContent = t; a.classList.toggle('malo', !!malo); a.hidden = false; clearTimeout(a.t); a.t = setTimeout(() => a.hidden = true, malo ? 7000 : 3500); }
function fallo(e) {
  console.error(e);
  aviso(e.code === 'permission-denied' ? 'No se pudo guardar: falta publicar las reglas de Firestore.'
    : e.code === 'unavailable' ? 'Sin conexión. Revisa tu internet e inténtalo otra vez.' : 'Algo falló: ' + e.message, true);
}
const ir = h => { location.hash = h; };
const attr = (o) => Object.entries(o).filter(([, v]) => v !== false && v != null).map(([k, v]) => v === true ? k : `${k}="${esc(v)}"`).join(' ');
const campo = (etiqueta, nombre, valor, { ayuda = '', ...o } = {}) => `<label class="campo"><span>${etiqueta}</span><input ${attr({ name: nombre, type: 'text', ...o })} value="${esc(valor ?? '')}">${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
const area = (etiqueta, nombre, valor, { ayuda = '', ...o } = {}) => `<label class="campo"><span>${etiqueta}</span><textarea ${attr({ name: nombre, rows: 3, ...o })}>${esc(valor ?? '')}</textarea>${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
const interruptor = (nombre, activo, titulo, ayuda = '') => `<label class="interruptor"><div><b>${titulo}</b>${ayuda ? `<small>${ayuda}</small>` : ''}</div><input type="checkbox" role="switch" name="${nombre}"${activo ? ' checked' : ''}></label>`;
const chips = (nombre, opciones, valor) => `<div class="chips">${opciones.map(([v, t]) => `<label><input type="radio" name="${nombre}" value="${esc(v)}"${v === valor ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;

function diasHabiles(desde) {
  let n = 0; const d = new Date(desde), hoy = new Date();
  d.setHours(0, 0, 0, 0); hoy.setHours(0, 0, 0, 0);
  while (d < hoy) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n++; }
  return n;
}
const plazo = r => r.fecha ? 15 - diasHabiles(r.fecha.toDate()) : 15;
const pendientes = () => reclamos.filter(r => r.estado !== 'atendido');

/* ---------- estructura ---------- */
function marco(titulo, cuerpo, { atras = '', guardar = '' } = {}) {
  const seccion = rutaActual.split('/')[0] || 'inicio';
  const activa = seccion === 'producto' || seccion === 'nuevo' ? 'productos' : seccion;
  const menu = [['inicio', 'Inicio'], ['productos', 'Productos'], ['tienda', 'Mi tienda'], ['reclamos', 'Reclamos']];
  raiz.innerHTML = `<header class="barra">${atras ? `<a class="atras" href="#${atras}" aria-label="Volver">${ico('volver', 26)}</a>` : '<img src="/assets/img/logo-claro.webp" alt="">'}<b>${titulo}</b><a class="ver" href="/" target="_blank">Ver tienda ${ico('fuera', 16)}</a></header>
<main class="panel${guardar ? ' con-guardar' : ''}">${cuerpo}</main>
${guardar ? `<div class="guardar"><button class="btn" form="${guardar}">Guardar cambios</button></div>` : ''}
<nav class="menu">${menu.map(([h, t]) => `<a href="#${h}" class="${h === activa ? 'activo' : ''}">${ico(h, 28)}<span>${t}</span>${h === 'reclamos' && pendientes().length ? `<em>${pendientes().length}</em>` : ''}</a>`).join('')}</nav>`;
  window.scrollTo(0, 0);
}

/* ---------- inicio ---------- */
function inicio() {
  const propios = productos.length, conFoto = productos.filter(p => p.fotos?.length).length;
  const pasos = [
    [!!ajustes.whatsapp, 'Pon tu número de WhatsApp', 'Sin él no te llegan pedidos', 'tienda/contacto'],
    [propios > 0, 'Sube tu primer producto', 'Los dibujos de muestra desaparecen solos', 'nuevo'],
    [propios > 0 && conFoto === propios, 'Ponle foto a todos tus productos', `${conFoto} de ${propios} con foto`, 'productos'],
    [!!(ajustes.ruc && ajustes.razonSocial), 'Completa tu nombre y RUC', 'Se muestran en el Libro de Reclamaciones', 'tienda/contacto']
  ];
  const hechos = pasos.filter(p => p[0]).length;
  marco('Hola', `${pendientes().length ? `<a class="alerta" href="#reclamos">${ico('alerta', 30)}<b>Tienes ${pendientes().length} reclamo(s) por responder</b><span>Toca para verlos</span></a>` : ''}
<div class="accesos"><a href="#nuevo" class="principal-acceso">${ico('mas', 40)}<span>Agregar producto</span></a><a href="#productos"><i>${ico('productos', 30)}</i><span>${propios} producto(s)</span></a><a href="#tienda/portada"><i>${ico('textos', 30)}</i><span>Cambiar textos</span></a></div>
${hechos < pasos.length ? `<section class="caja"><h2>Deja lista tu tienda</h2><div class="progreso"><i style="width:${hechos / pasos.length * 100}%"></i></div><p class="tenue">${hechos} de ${pasos.length} pasos listos</p>${pasos.map(([ok, t, d, h]) => `<a class="paso ${ok ? 'ok' : ''}" href="#${h}"><i>${ok ? ico('ok', 16) : ''}</i><div><b>${t}</b><small>${d}</small></div>${ico('ir', 18)}</a>`).join('')}</section>` : `<section class="caja centro">${ico('celebra', 52)}<h2>Tu tienda está lista</h2><p>Los cambios que guardes se ven en la web al instante.</p></section>`}
<p class="centro"><button class="enlace" data-salir>${ico('salir', 18)} Cerrar sesión (${esc(usuario?.email || '')})</button></p>`);
}

/* ---------- productos ---------- */
const miniatura = p => p.fotos?.[0] ? `<img data-ver="${esc(p.fotos[0])}" alt="">` : ilustracion(p.ilustracion?.tipo, p.ilustracion?.tono);
function filas() {
  const q = busqueda.toLowerCase();
  const l = productos.filter(p => p.nombre.toLowerCase().includes(q) && (filtro === 'Todos' || (filtro === 'Ocultos' ? !p.visible : p.categoria === filtro)));
  if (!l.length) return '<div class="caja centro">No hay productos aquí.</div>';
  return l.map(p => `<article class="item${p.visible ? '' : ' oculto'}"><a href="#producto/${esc(p.id)}" class="mini">${miniatura(p)}</a>
<a href="#producto/${esc(p.id)}" class="datos"><b>${esc(p.nombre)}</b><span>${soles(p.precio)}</span><small>${esc(p.categoria)} · toca para editar</small></a>
<div class="rapidos"><button data-alternar="visible" data-id="${esc(p.id)}" class="${p.visible ? 'si' : ''}">${p.visible ? ico('visible', 20) + ' Visible' : ico('oculto', 20) + ' Oculto'}</button><button data-alternar="destacado" data-id="${esc(p.id)}" class="${p.destacado ? 'si' : ''}">${ico('estrella', 20)} ${p.destacado ? 'En portada' : 'Portada'}</button></div></article>`).join('');
}
function listado() {
  const opciones = ['Todos', ...ajustes.categorias, 'Ocultos'];
  marco('Productos', productos.length ? `<a class="btn ancho-total" href="#nuevo">${ico('mas', 22)} Agregar producto</a>
<input type="search" data-buscar placeholder="Buscar por nombre" value="${esc(busqueda)}" aria-label="Buscar">
<div class="desliza">${opciones.map(o => `<button data-filtro="${esc(o)}" class="${o === filtro ? 'activo' : ''}">${esc(o)}</button>`).join('')}</div><div id="lista">${filas()}</div>`
    : `<div class="caja centro">${ilustracion('oso', 'cafe')}<h2>Aún no tienes productos</h2><p>Sube el primero: con una foto, un nombre y un precio basta.</p><a class="btn" href="#nuevo">${ico('mas', 22)} Agregar mi primer producto</a></div>`);
  verFotos();
}

async function verFotos() {
  for (const img of $$('img[data-ver]')) {
    const id = img.dataset.ver;
    try { cacheFotos[id] ??= (await fs.getDoc(fs.doc(db, 'fotos', id))).data()?.data; } catch (e) { console.warn(e); }
    if (cacheFotos[id]) img.src = cacheFotos[id];
  }
}

/* ---------- editor de producto ---------- */
function pintarFotos() {
  $('#fotos').innerHTML = ed.fotos.map((id, i) => `<figure><img data-ver="${esc(id)}" alt="Foto ${i + 1}">${i ? `<button type="button" data-principal="${i}">Hacer principal</button>` : '<em>Principal</em>'}<button type="button" class="x" data-quitar="${i}" aria-label="Quitar foto">${ico('quitar', 16)}</button></figure>`).join('')
    + (ed.fotos.length < 5 ? `<label class="subir">${subiendo ? '<span class="giro"></span>Subiendo…' : ico('camara', 40) + 'Agregar foto'}<input type="file" accept="image/*" multiple data-subir ${subiendo ? 'disabled' : ''}></label>` : '');
  const b = $('.guardar .btn'); if (b) { b.disabled = subiendo; b.textContent = subiendo ? 'Espera, subiendo fotos…' : 'Guardar producto'; }
  verFotos();
}
function editor(id) {
  const base = id ? productos.find(p => p.id === id) : { categoria: ajustes.categorias[0], visible: true, destacado: true, orden: 10 };
  if (!base) return ir('productos');
  ed = { base, fotos: [...(base.fotos || [])], nuevas: [], borradas: [] };
  const p = base, il = p.ilustracion || { tipo: 'oso', tono: 'cafe' };
  marco(id ? 'Editar producto' : 'Nuevo producto', `<form id="f-producto" data-producto novalidate>
<section class="caja"><h2><i>1</i> Fotos</h2><p class="tenue">Con luz natural y fondo claro se ven mejor. Hasta 5.</p><div id="fotos" class="fotos"></div></section>
<section class="caja"><h2><i>2</i> Lo básico</h2>
${campo('Nombre del producto', 'nombre', p.nombre, { placeholder: 'Ej. Osito con bufanda', maxlength: 80 })}
<label class="campo"><span>Precio</span><div class="precio-campo"><b>S/</b><input name="precio" type="number" inputmode="decimal" min="0" step="0.10" value="${p.precio || ''}" placeholder="0.00"></div><small>Déjalo vacío para mostrar «Precio a consultar».</small></label>
<div class="campo"><span>Categoría</span>${chips('categoria', [...new Set([...ajustes.categorias, p.categoria].filter(Boolean))].map(c => [c, c]), p.categoria)}</div></section>
<section class="caja"><h2><i>3</i> Descripción</h2>
${area('Cuenta cómo es', 'descripcion', p.descripcion, { rows: 5, placeholder: 'De qué está hecho, para quién es, para qué ocasión…' })}
<button type="button" class="enlace" data-sugerir>${ico('magia', 20)} Escribir un borrador por mí</button></section>
<details class="caja"><summary>Más detalles (opcional)</summary>
${campo('Tamaño', 'tamano', p.tamano, { placeholder: 'Ej. 20 cm de alto' })}${campo('Material', 'material', p.material, { placeholder: 'Ej. hilo de algodón' })}${campo('Tiempo de entrega', 'plazo', p.plazo, { placeholder: 'Ej. 5 días' })}
${campo('Colores para elegir', 'colores', (p.colores || []).join(', '), { placeholder: 'Rosa, celeste, crema', ayuda: 'Sepáralos con comas.' })}
<div class="campo"><span>Disponibilidad</span>${chips('entrega', [['pedido', 'Se teje a pedido'], ['stock', 'Listo para entregar']], p.entrega || 'pedido')}</div>
<div class="campo"><span>Dibujo si no hay foto</span>${chips('tipo', TIPOS.map(t => [t, t]), il.tipo)}${chips('tono', TONOS.map(t => [t, t]), il.tono)}</div>
${campo('Posición en la lista', 'orden', p.orden ?? 10, { type: 'number', inputmode: 'numeric', ayuda: 'El número más bajo aparece primero.' })}</details>
<section class="caja">${interruptor('visible', p.visible !== false, 'Mostrar en la tienda', 'Apágalo para esconderlo sin borrarlo.')}${interruptor('destacado', p.destacado, 'Destacar en la portada', 'Aparece en la primera página.')}</section>
${id ? `<p class="centro"><button type="button" class="peligro" data-borrar>${ico('borrar', 20)} Eliminar este producto</button></p>` : ''}</form>`, { atras: 'productos', guardar: 'f-producto' });
  form = $('#f-producto');
  pintarFotos();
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

async function subirFotos(archivos) {
  const actual = ed; subiendo = true; sucio = true; pintarFotos();
  try {
    for (const f of archivos.slice(0, 5 - actual.fotos.length)) {
      const data = await comprimir(f), id = `${fs.doc(fs.collection(db, 'fotos')).id}.${data.startsWith('data:image/webp') ? 'webp' : 'jpg'}`;
      await fs.setDoc(fs.doc(db, 'fotos', id), { data }); cacheFotos[id] = data;
      if (ed !== actual) { await borrarFotos([id]); break; }
      actual.fotos.push(id); actual.nuevas.push(id);
    }
  } catch (e) { fallo(e); }
  subiendo = false; if (ed === actual) pintarFotos();
}

async function guardarProducto(f) {
  const v = Object.fromEntries(new FormData(f)), p = ed.base;
  const nombre = v.nombre.trim();
  if (!nombre) { aviso('Falta el nombre del producto.', true); f.nombre.focus(); return false; }
  let slug = p.slug || slugificar(nombre) || 'pieza';
  for (let n = 2, raizSlug = slug; productos.some(x => x.slug === slug && x.id !== p.id); n++) slug = `${raizSlug}-${n}`;
  const datos = { nombre, slug, categoria: v.categoria || ajustes.categorias[0] || '', precio: Math.max(0, Number(v.precio) || 0), descripcion: v.descripcion.trim(), tamano: v.tamano, material: v.material, plazo: v.plazo,
    colores: v.colores.split(',').map(s => s.trim()).filter(Boolean), entrega: v.entrega, orden: Number(v.orden) || 0, visible: 'visible' in v, destacado: 'destacado' in v, ilustracion: { tipo: v.tipo, tono: v.tono }, fotos: ed.fotos };
  const ref = p.id ? fs.doc(db, 'productos', p.id) : fs.doc(fs.collection(db, 'productos'));
  await fs.setDoc(ref, { ...datos, actualizado: fs.serverTimestamp() });
  await borrarFotos(ed.borradas).catch(console.warn);
  ed = null; sucio = false; await cargar(); aviso('Producto guardado'); ir('productos');
  return true;
}

/* ---------- mi tienda ---------- */
const lista = (nombre, valores, ejemplo) => `<div class="etiquetas" data-lista="${nombre}">${valores.map(v => etiqueta(nombre, v)).join('')}</div>
<div class="agregar"><input type="text" placeholder="${ejemplo}" data-nuevo-de="${nombre}" aria-label="${ejemplo}"><button type="button" data-anadir="${nombre}">Agregar</button></div>`;
const etiqueta = (nombre, v) => `<span>${esc(v)}<input type="hidden" name="${nombre}" value="${esc(v)}"><button type="button" data-quitar-etiqueta aria-label="Quitar ${esc(v)}">${ico('quitar', 14)}</button></span>`;
const pregunta = (f = { p: '', r: '' }) => `<section class="caja pregunta">${campo('Pregunta', 'p', f.p)}${area('Respuesta', 'r', f.r)}<button type="button" class="peligro" data-quitar-pregunta>Quitar esta pregunta</button></section>`;
const PALETAS = [['Terracota', '#A9472F', '#F2C9BD', '#FBF5EC'], ['Salvia', '#4F6B4C', '#D5E0D0', '#F8F8F1'], ['Lavanda', '#6B4E8A', '#E3D7EF', '#FBF8FD'], ['Cielo', '#2F5F85', '#CFE2EF', '#F7FAFC']];

const SECCIONES = {
  contacto: ['contacto', 'Contacto y negocio', 'WhatsApp, redes, RUC y dirección', a => `<section class="caja"><h2>Para que te escriban</h2>
${campo('WhatsApp', 'whatsapp', a.whatsapp.replace(/^51/, ''), { type: 'tel', inputmode: 'numeric', placeholder: '999 999 999', ayuda: 'Tu número de 9 dígitos.' })}
${campo('Instagram', 'instagram', a.instagram, { placeholder: '@tu_usuario o el enlace' })}${campo('Facebook', 'facebook', a.facebook, { placeholder: 'https://facebook.com/…' })}${campo('TikTok', 'tiktok', a.tiktok, { placeholder: '@tu_usuario o el enlace' })}${campo('Correo', 'correo', a.correo, { type: 'email' })}</section>
<section class="caja"><h2>Datos de tu negocio</h2>${campo('Tu nombre o razón social', 'razonSocial', a.razonSocial)}${campo('RUC', 'ruc', a.ruc, { inputmode: 'numeric', maxlength: 11 })}${campo('Dirección que se muestra', 'direccion', a.direccion, { placeholder: 'Ej. Yanahuara, Arequipa' })}</section>`],
  portada: ['portada', 'Textos de la portada', 'Lo primero que ve el cliente', a => `<section class="caja">
${area('Franja de arriba', 'anuncio', a.anuncio, { rows: 2, ayuda: 'Ideal para promociones o fechas especiales.' })}${campo('Frase escrita a mano', 'heroEtiqueta', a.heroEtiqueta)}${area('Título grande', 'heroTitulo', a.heroTitulo, { rows: 2 })}${area('Texto debajo del título', 'heroTexto', a.heroTexto)}</section>
<section class="caja">${area('Nuestra historia', 'nosotros', a.nosotros, { rows: 8, ayuda: 'Se muestra en la página «Nosotros».' })}</section>`],
  categorias: ['categorias', 'Categorías', 'Cómo ordenas tus productos', a => `<section class="caja">${lista('categorias', a.categorias, 'Nueva categoría')}${interruptor('mostrarEjemplos', a.mostrarEjemplos, 'Mostrar dibujos de muestra', 'Solo se ven mientras no tengas productos.')}</section>`],
  envios: ['envios', 'Envíos y pagos', 'Distritos, entregas y formas de pago', a => `<section class="caja"><h2>Distritos donde entregas</h2>${lista('zonas', a.zonas, 'Agregar distrito')}</section>
<section class="caja">${area('Entregas en Arequipa', 'envioArequipa', a.envioArequipa)}${area('Envíos al resto del Perú', 'envioPeru', a.envioPeru)}${area('Formas de pago', 'pagos', a.pagos, { rows: 2 })}</section>`],
  preguntas: ['preguntas', 'Preguntas frecuentes', 'Respuestas a lo que siempre te preguntan', a => `<div id="preguntas">${a.faq.map(pregunta).join('')}</div><button type="button" class="btn claro ancho-total" data-otra-pregunta>${ico('mas', 22)} Agregar pregunta</button>`],
  colores: ['colores', 'Colores de la tienda', 'Elige una combinación', a => `<section class="caja"><h2>Combinaciones listas</h2><div class="paletas">${PALETAS.map(([n, x, y, z]) => `<button type="button" data-paleta="${x},${y},${z}"><i style="background:${x}"></i><i style="background:${y}"></i><i style="background:${z}"></i><span>${n}</span></button>`).join('')}</div>
<div class="colores">${campo('Principal', 'colorPrincipal', a.colorPrincipal, { type: 'color' })}${campo('Suave', 'colorSuave', a.colorSuave, { type: 'color' })}${campo('Fondo', 'colorFondo', a.colorFondo, { type: 'color' })}</div></section>`],
  google: ['google', 'Aparecer en Google', 'Cómo se ve tu tienda al buscarla', a => `<section class="caja"><div class="vista-google"><small>${esc(location.host)}</small><b data-g="seoTitulo">${esc(a.seoTitulo)}</b><p data-g="seoDescripcion">${esc(a.seoDescripcion)}</p></div>
${campo('Título', 'seoTitulo', a.seoTitulo, { ayuda: 'Ideal: hasta 60 letras. Menciona «Arequipa».' })}${area('Descripción', 'seoDescripcion', a.seoDescripcion, { ayuda: 'Ideal: hasta 160 letras.' })}</section>
<details class="caja"><summary>Opciones avanzadas</summary>${campo('Dominio propio', 'dominio', a.dominio, { placeholder: 'https://tudominio.pe' })}${campo('Código de Google Search Console', 'googleVerificacion', a.googleVerificacion)}${campo('Libro de Reclamaciones externo', 'libroExterno', a.libroExterno, { placeholder: 'https://…', ayuda: 'Solo si usas el de otra plataforma.' })}</details>
<p class="nota">Google recibe estos cambios cuando se vuelve a publicar la web. Los visitantes los ven al instante.</p>`]
};

function tienda(clave) {
  if (!clave) return marco('Mi tienda', `<p class="tenue">¿Qué quieres cambiar?</p>${Object.entries(SECCIONES).map(([k, [e, t, d]]) => `<a class="opcion" href="#tienda/${k}"><i>${ico(e, 30)}</i><div><b>${t}</b><small>${d}</small></div>${ico('ir', 18)}</a>`).join('')}`);
  const s = SECCIONES[clave]; if (!s) return ir('tienda');
  marco(s[1], `<form id="f-ajustes" data-ajustes="${clave}" novalidate>${s[3](ajustes)}</form>`, { atras: 'tienda', guardar: 'f-ajustes' });
  form = $('#f-ajustes');
}

const enlaceRed = (v, base) => { v = v.trim(); if (!v) return ''; if (/^https?:\/\//i.test(v)) return v.replace(/^http:/i, 'https:'); return /\.com\//i.test(v) ? 'https://' + v : base + v.replace(/^@/, ''); };

async function guardarAjustes(f) {
  const clave = f.dataset.ajustes, fd = new FormData(f), c = Object.fromEntries(fd);
  if (clave === 'categorias') { c.categorias = fd.getAll('categorias'); c.mostrarEjemplos = fd.has('mostrarEjemplos'); if (!c.categorias.length) { aviso('Deja al menos una categoría.', true); return; } }
  if (clave === 'envios') c.zonas = fd.getAll('zonas');
  if (clave === 'preguntas') { const r = fd.getAll('r'); c.faq = fd.getAll('p').map((p, i) => ({ p: p.trim(), r: r[i].trim() })).filter(x => x.p); delete c.p; delete c.r; }
  if (clave === 'contacto') {
    const w = c.whatsapp.replace(/\D/g, '');
    if (w && !(w.length === 9 || (w.length === 11 && w.startsWith('51')))) { aviso('El WhatsApp debe tener 9 dígitos.', true); return; }
    c.whatsapp = w ? soloNumeros(w) : '';
    c.instagram = enlaceRed(c.instagram, 'https://www.instagram.com/'); c.tiktok = enlaceRed(c.tiktok, 'https://www.tiktok.com/@'); c.facebook = enlaceRed(c.facebook, 'https://www.facebook.com/');
  }
  if (c.dominio) c.dominio = c.dominio.trim().replace(/\/+$/, '');
  await fs.setDoc(fs.doc(db, 'config', 'ajustes'), c, { merge: true });
  Object.assign(ajustes, c); sucio = false; aviso('Guardado. Ya se ve en tu tienda.'); ir('tienda');
}

/* ---------- reclamos ---------- */
const NOMBRES = { nombre: 'Cliente', documento: 'DNI / CE', telefono: 'Teléfono', correo: 'Correo', domicilio: 'Domicilio', apoderado: 'Apoderado', bien: 'Sobre un', monto: 'Monto S/', descripcion: 'Producto', detalle: 'Qué pasó', pedido: 'Qué pide' };
function verReclamos() {
  marco('Reclamos', reclamos.length ? reclamos.map(r => { const d = plazo(r), ok = r.estado === 'atendido';
    return `<details class="caja reclamo"><summary><div><b>${esc(r.nombre)}</b><small>${esc(r.tipo)} N.° ${esc(r.numero)} · ${r.fecha?.toDate().toLocaleDateString('es-PE') || ''}</small></div><em class="${ok ? 'bien' : d <= 3 ? 'urge' : ''}">${ok ? 'Respondido' : d < 0 ? 'Vencido' : `Quedan ${d} días`}</em></summary>
<dl>${Object.entries(NOMBRES).filter(([k]) => r[k]).map(([k, t]) => `<dt>${t}</dt><dd>${esc(r[k])}</dd>`).join('')}</dl>
<form data-responder="${esc(r.numero)}">${area('Tu respuesta', 'respuesta', r.respuesta, { rows: 4 })}<button class="btn">Guardar respuesta</button>
<a class="btn claro" data-enviar-correo="${esc(r.correo)}" data-asunto="Respuesta a tu ${esc(r.tipo)} N.° ${esc(r.numero)}">${ico('correo', 20)} Enviar por correo</a></form></details>`; }).join('') + `<p class="centro tenue">Los días hábiles son aproximados: no descuentan feriados.</p><p class="centro"><button class="enlace" data-csv>${ico('descargar', 18)} Descargar todos (Excel)</button></p>`
    : `<div class="caja centro">${ilustracion('gato', 'mostaza')}<h2>Sin reclamos</h2><p>Si alguien registra uno en tu Libro de Reclamaciones, aparecerá aquí. Tienes 15 días hábiles para responder.</p></div>`);
}
function descargar() {
  const k = ['numero', 'fecha', 'tipo', 'estado', ...Object.keys(NOMBRES), 'respuesta'];
  const celda = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = '\ufeff' + [k.join(','), ...reclamos.map(r => k.map(c => celda(c === 'fecha' ? r.fecha?.toDate().toISOString() : r[c])).join(','))].join('\n');
  Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'libro-de-reclamaciones.csv' }).click();
}

/* ---------- navegación ---------- */
function pintar() {
  if (!usuario) return;
  rutaActual = location.hash.slice(1) || 'inicio';
  const [s, x] = rutaActual.split('/');
  ed = null; form = null; sucio = false;
  if (s === 'productos') listado(); else if (s === 'producto') editor(x); else if (s === 'nuevo') editor();
  else if (s === 'tienda') tienda(x); else if (s === 'reclamos') verReclamos(); else inicio();
}
window.addEventListener('hashchange', async () => {
  if (location.hash.slice(1) === rutaActual) return;
  if (sucio && !confirm('Tienes cambios sin guardar. ¿Salir y perderlos?')) { history.replaceState(null, '', '#' + rutaActual); return; }
  const huerfanas = ed?.nuevas || [];
  pintar();
  borrarFotos(huerfanas).catch(console.warn);
});
window.addEventListener('beforeunload', e => { if (sucio) e.preventDefault(); });

async function cargar() {
  const [a, p, r] = await Promise.all([fs.getDoc(fs.doc(db, 'config', 'ajustes')), fs.getDocs(fs.collection(db, 'productos')), fs.getDocs(fs.collection(db, 'reclamos'))]);
  ajustes = { ...AJUSTES, ...a.data() };
  productos = p.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (x.orden ?? 99) - (y.orden ?? 99) || String(x.nombre).localeCompare(y.nombre));
  reclamos = r.docs.map(d => d.data()).sort((x, y) => y.numero - x.numero);
}

/* ---------- eventos ---------- */
function anadir(nombre) {
  const i = $(`[data-nuevo-de="${nombre}"]`), v = i.value.trim(), c = $(`[data-lista="${nombre}"]`);
  if (!v) return i.focus();
  if (!$$('input', c).some(x => x.value.toLowerCase() === v.toLowerCase())) { c.insertAdjacentHTML('beforeend', etiqueta(nombre, v)); sucio = true; }
  i.value = ''; i.focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-nuevo-de]')) { e.preventDefault(); anadir(e.target.dataset.nuevoDe); } });
document.addEventListener('input', e => {
  if (e.target.matches('[data-buscar]')) { busqueda = e.target.value; $('#lista').innerHTML = filas(); return verFotos(); }
  if (e.target.matches('[data-subir], [data-nuevo-de]')) return;
  if (e.target.closest('#f-producto, #f-ajustes')) sucio = true;
  const g = $(`[data-g="${e.target.name}"]`); if (g) g.textContent = e.target.value;
});
document.addEventListener('change', e => { if (e.target.matches('[data-subir]')) subirFotos([...e.target.files]); });

document.addEventListener('click', async e => {
  const t = e.target.closest('button, a'); if (!t) return; const d = t.dataset;
  try {
    if ('salir' in d) { if (!sucio || confirm('Tienes cambios sin guardar. ¿Salir?')) { sucio = false; history.replaceState(null, '', location.pathname); await au.signOut(auth); } }
    else if ('olvide' in d) {
      const correo = t.form.correo.value.trim();
      if (!correo) return aviso('Escribe tu correo arriba y vuelve a tocar.');
      await au.sendPasswordResetEmail(auth, correo); aviso('Si la cuenta existe, te llegará un correo para cambiar la contraseña.');
    }
    else if ('verClave' in d) { const i = t.form.clave; i.type = i.type === 'password' ? 'text' : 'password'; t.textContent = i.type === 'password' ? 'Ver' : 'Ocultar'; }
    else if (d.filtro) { filtro = d.filtro; $$('[data-filtro]').forEach(b => b.classList.toggle('activo', b === t)); $('#lista').innerHTML = filas(); verFotos(); }
    else if (d.alternar) {
      const p = productos.find(x => x.id === d.id), v = !p[d.alternar];
      t.disabled = true;
      await fs.updateDoc(fs.doc(db, 'productos', p.id), { [d.alternar]: v }); p[d.alternar] = v;
      $('#lista').innerHTML = filas(); verFotos();
      aviso(d.alternar === 'visible' ? (v ? 'Ahora se ve en la tienda' : 'Escondido de la tienda') : (v ? 'Puesto en la portada' : 'Quitado de la portada'));
    }
    else if (d.quitar) { ed.borradas.push(...ed.fotos.splice(Number(d.quitar), 1)); sucio = true; pintarFotos(); }
    else if (d.principal) { ed.fotos.unshift(...ed.fotos.splice(Number(d.principal), 1)); sucio = true; pintarFotos(); }
    else if ('sugerir' in d) {
      const n = form.nombre.value.trim();
      if (!n) { form.nombre.focus(); return aviso('Primero escribe el nombre.'); }
      if (form.descripcion.value.trim() && !confirm('¿Reemplazar la descripción actual?')) return;
      form.descripcion.value = `${n} tejido a mano a crochet en Arequipa. Un detalle hecho con cariño, ideal para cumpleaños, aniversarios o para sorprender a alguien especial. Puedes pedirlo en los colores que prefieras.`;
      sucio = true; aviso('Revisa el texto y ajústalo a tu pieza.');
    }
    else if ('borrar' in d && confirm(`¿Eliminar «${ed.base.nombre}»? No se puede recuperar.`)) {
      const todas = [...new Set([...ed.fotos, ...ed.borradas])];
      await fs.deleteDoc(fs.doc(db, 'productos', ed.base.id)); await borrarFotos(todas);
      ed = null; sucio = false; await cargar(); aviso('Producto eliminado'); ir('productos');
    }
    else if (d.anadir) anadir(d.anadir);
    else if ('quitarEtiqueta' in d) { t.parentElement.remove(); sucio = true; }
    else if ('otraPregunta' in d) { $('#preguntas').insertAdjacentHTML('beforeend', pregunta()); sucio = true; $('#preguntas > :last-child input').focus(); }
    else if ('quitarPregunta' in d) { t.closest('.pregunta').remove(); sucio = true; }
    else if (d.paleta) { d.paleta.split(',').forEach((c, i) => form[['colorPrincipal', 'colorSuave', 'colorFondo'][i]].value = c); sucio = true; aviso('Toca «Guardar cambios» para aplicarla.'); }
    else if ('csv' in d) descargar();
    else if (d.enviarCorreo) { const texto = $('textarea', t.closest('form')).value; location.href = `mailto:${encodeURIComponent(d.enviarCorreo).replace('%40', '@')}?subject=${encodeURIComponent(d.asunto)}&body=${encodeURIComponent(texto)}`; }
  } catch (err) { t.disabled = false; fallo(err); }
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
          : 'Correo o contraseña incorrectos.', true);
      }
    } else if ('producto' in f.dataset) { if (!subiendo) await guardarProducto(f); }
    else if (f.dataset.ajustes) await guardarAjustes(f);
    else if (f.dataset.responder) {
      const respuesta = new FormData(f).get('respuesta').trim();
      if (!respuesta) aviso('Escribe la respuesta primero.', true);
      else {
        await fs.updateDoc(fs.doc(db, 'reclamos', f.dataset.responder), { respuesta, estado: 'atendido', respondido: fs.serverTimestamp() });
        await cargar(); verReclamos(); aviso('Guardada. No olvides enviarla por correo.');
      }
    }
  } catch (err) { fallo(err); }
  if (boton) boton.disabled = false;
});

/* ---------- acceso ---------- */
const puerta = () => raiz.innerHTML = `<div class="acceso"><img src="/assets/img/logo.webp" width="140" alt="Tissu Teulu"><h1>Tu tienda</h1><p>Entra para administrarla.</p>
<form data-login class="caja"><label class="campo"><span>Usuario (correo)</span><input name="correo" type="email" required autocomplete="username"></label>
<label class="campo"><span>Contraseña</span><div class="clave"><input name="clave" type="password" required autocomplete="current-password"><button type="button" data-ver-clave>Ver</button></div></label>
<button class="btn">Entrar</button><button type="button" class="enlace" data-olvide>Olvidé mi contraseña</button></form></div>`;

function problema(e) {
  const permiso = e.code === 'permission-denied';
  raiz.innerHTML = `<div class="acceso"><h1>Falta un paso</h1><div class="caja"><p>${permiso ? 'Entraste bien, pero la base de datos no te deja pasar. En Firebase → Firestore → <b>Reglas</b>, pega las reglas con tu UID y toca <b>Publicar</b>.' : 'No pude conectar con la base de datos. Revisa que hayas creado <b>Firestore Database</b> en Firebase y que tengas internet.'}</p>
${permiso ? `<p>Tu UID es:<br><code>${esc(usuario.uid)}</code></p>` : `<p class="tenue">${esc(e.code || e.message)}</p>`}<button class="btn" onclick="location.reload()">Reintentar</button><button class="enlace" data-salir>Cerrar sesión</button></div></div>`;
}

(async () => {
  const fb = await firebase();
  if (!fb) { raiz.innerHTML = '<div class="acceso"><p>Falta conectar Firebase para usar el administrador. Sigue los pasos del archivo LEEME.</p></div>'; return; }
  ({ db, fs } = fb);
  au = await import(`${fb.V}/firebase-auth.js`); auth = au.getAuth(fb.app);
  au.onAuthStateChanged(auth, async user => {
    usuario = user;
    if (!user) return puerta();
    raiz.innerHTML = '<div class="acceso"><span class="giro"></span><p>Abriendo tu tienda…</p></div>';
    try { await cargar(); pintar(); } catch (e) { console.error(e); problema(e); }
  });
})();
