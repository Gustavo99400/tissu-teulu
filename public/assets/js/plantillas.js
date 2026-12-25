// HTML de todas las páginas. Lo usan el generador (para Google) y el navegador (datos al día).
import { icono, ilustracion } from './arte.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slugificar = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export const soles = n => Number(n) > 0 ? `S/ ${Number(n).toFixed(2)}` : 'Precio a consultar';
export const soloNumeros = s => { const n = String(s || '').replace(/\D/g, ''); return n.length === 9 ? '51' + n : n; };
export const wa = (a, texto) => a.whatsapp ? `https://wa.me/${soloNumeros(a.whatsapp)}?text=${encodeURIComponent(texto)}` : '';
const url = u => /^https:\/\//i.test(u || '') ? esc(u) : '';
const parrafos = t => esc(t).split(/\n\s*\n/).map(x => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('');

const botonWa = (a, texto, etiqueta, clase = 'btn') => `<a class="${clase}" data-wa="${esc(texto)}" href="${wa(a, texto) || '#'}" target="_blank" rel="noopener">${etiqueta}</a>`;

export function imagen(p, i = 0, carga = 'lazy') {
  const id = p.fotos?.[i];
  if (!id) return ilustracion(p.ilustracion?.tipo, p.ilustracion?.tono, esc(p.nombre));
  return `<img src="/fotos/${esc(id)}" data-foto="${esc(id)}" alt="${esc(p.nombre)} tejido a mano – Tissu Teulu Arequipa" loading="${carga}" width="600" height="600">`;
}

export function tarjeta(p) {
  return `<article class="tarjeta" data-cat="${esc(p.categoria)}" data-nombre="${esc((p.nombre + ' ' + p.categoria).toLowerCase())}">
<a class="foto t-${esc(p.ilustracion?.tono || 'rosa')}" href="/producto/${esc(p.slug)}/">${imagen(p)}${p.ejemplo ? '<span class="sello">Diseño de muestra</span>' : p.entrega === 'stock' ? '<span class="sello">Entrega inmediata</span>' : ''}</a>
<div class="info"><h3><a href="/producto/${esc(p.slug)}/">${esc(p.nombre)}</a></h3><p class="precio">${soles(p.precio)}</p>
<button class="btn chico" data-agregar="${esc(p.slug)}">Agregar al pedido</button></div></article>`;
}

const NAV = [['/catalogo/', 'Tienda'], ['/personalizados/', 'Personalizados'], ['/flores-tejidas-arequipa/', 'Flores tejidas'], ['/nosotros/', 'Nosotros'], ['/preguntas/', 'Preguntas']];

export function cabecera(a, ruta) {
  return `<a class="saltar" href="#contenido">Saltar al contenido</a>
<div class="anuncio">${esc(a.anuncio)}</div>
<header class="cabecera"><div class="ancho">
<a class="marca" href="/"><img src="/assets/img/logo.webp" alt="" width="52" height="52"><span>Tissu Teulu</span></a>
<button class="menu-btn" data-menu aria-label="Abrir menú" aria-expanded="false">☰</button>
<nav id="menu">${NAV.map(([h, t]) => `<a href="${h}"${ruta === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<button class="bolsa" data-bolsa aria-label="Ver mi pedido">${icono('Regalos', 24)}<b data-cuenta>0</b></button>
</div></header>`;
}

export function pie(a) {
  const redes = [['Instagram', a.instagram], ['Facebook', a.facebook], ['TikTok', a.tiktok]].filter(([, u]) => url(u)).map(([n, u]) => `<a href="${url(u)}" target="_blank" rel="noopener">${n}</a>`).join('');
  return `<footer class="pie"><div class="ancho columnas">
<div><img src="/assets/img/logo-claro.webp" alt="Logo de Tissu Teulu" width="92" height="92" loading="lazy"><p class="caveat">puntada a puntada, para tu gente</p></div>
<div><h4>Tienda</h4><a href="/catalogo/">Catálogo</a><a href="/personalizados/">Pedido personalizado</a><a href="/amigurumis-arequipa/">Amigurumis en Arequipa</a><a href="/regalos-personalizados-arequipa/">Regalos personalizados en Arequipa</a><a href="/flores-tejidas-arequipa/">Flores tejidas en Arequipa</a></div>
<div><h4>Contacto</h4>${a.whatsapp ? botonWa(a, 'Hola Tissu Teulu 👋', 'WhatsApp', '') : ''}${redes}${a.correo ? `<a href="mailto:${esc(a.correo)}">${esc(a.correo)}</a>` : ''}<span>${esc(a.direccion || 'Arequipa, Perú')}</span><span>${esc(a.pagos)}</span></div>
<div><h4>Atención al cliente</h4><a class="libro" href="${url(a.libroExterno) || '/libro-de-reclamaciones/'}">📖 Libro de Reclamaciones</a><a href="/preguntas/">Envíos y preguntas</a><a href="/privacidad/">Privacidad</a></div>
</div><p class="legal ancho">© ${new Date().getFullYear()} Tissu Teulu${a.ruc ? ` · ${esc(a.razonSocial)} · RUC ${esc(a.ruc)}` : ''} · Hecho a mano en Perú</p></footer>
${a.whatsapp ? botonWa(a, 'Hola Tissu Teulu, quiero hacer una consulta 🧶', icono('Pedidos', 30), 'flotante') : ''}
<aside class="cajon" id="cajon" aria-label="Mi pedido" hidden></aside><div class="aviso" role="status" hidden></div>`;
}

const titulo = (k, h, t = '') => `<div class="titulo"><span class="caveat">${k}</span><h2>${h}</h2>${t ? `<p>${t}</p>` : ''}</div>`;
const rejilla = lista => `<div class="rejilla">${lista.map(tarjeta).join('')}</div>`;
const preguntas = lista => `<div class="faq">${lista.map(f => `<details><summary>${esc(f.p)}</summary><p>${esc(f.r)}</p></details>`).join('')}</div>`;
const llamada = a => `<section class="llamada"><div class="ancho"><h2>¿Tienes una idea en mente?</h2><p>La tejemos contigo: tú eliges personaje, colores y nombre.</p><a class="btn claro" href="/personalizados/">Crear mi regalo</a></div></section>`;

function inicio({ ajustes: a, productos }) {
  const dest = productos.filter(p => p.destacado).slice(0, 8);
  const iconos = { 'Amigurumis': 'Amigurumi', 'Flores tejidas': 'Flores', 'Llaveros': 'Llaveros', 'Para bebés': 'Bebés', 'Personalizados': 'Personalizado' };
  return `<section class="hero"><div class="ancho"><div><span class="caveat">${esc(a.heroEtiqueta)}</span><h1>${esc(a.heroTitulo)}</h1><p>${esc(a.heroTexto)}</p>
<div class="botones"><a class="btn" href="/catalogo/">Ver la tienda</a><a class="btn claro" href="/personalizados/">Personalizar mi regalo</a></div></div>
<div class="escena">${ilustracion('conejo', 'crema', 'Coneja amigurumi')}${ilustracion('oso', 'cafe', 'Oso amigurumi')}${ilustracion('gato', 'mostaza', 'Gato amigurumi')}</div></div></section>
<section class="ancho categorias">${a.categorias.map(c => `<a href="/catalogo/?categoria=${encodeURIComponent(c)}">${icono(iconos[c] || 'Ovillo', 38)}<span>${esc(c)}</span></a>`).join('')}</section>
<section class="ancho bloque">${titulo('los favoritos', 'Tejidos para regalar')}${rejilla(dest.length ? dest : productos.slice(0, 8))}<p class="centro"><a class="btn claro" href="/catalogo/">Ver todo el catálogo</a></p></section>
<section class="franja"><div class="ancho">${titulo('así de fácil', 'Cómo pedir')}<ol class="pasos">
<li>${icono('Regalos', 44)}<h3>Elige o imagina</h3><p>Escoge del catálogo o cuéntanos tu idea.</p></li><li>${icono('Pedidos', 44)}<h3>Escríbenos</h3><p>Confirmamos precio, plazo y entrega por WhatsApp.</p></li><li>${icono('Ganchillo', 44)}<h3>Lo tejemos</h3><p>Puntada a puntada, a mano.</p></li><li>${icono('Envíos', 44)}<h3>Lo recibes</h3><p>En Arequipa o en cualquier parte del Perú.</p></li></ol></div></section>
<section class="ancho bloque">${titulo('para no llegar tarde', 'Fechas para regalar')}<div class="fechas">${[['14 de febrero', 'San Valentín'], ['2.º domingo de mayo', 'Día de la Madre'], ['21 de septiembre', 'Flores amarillas'], ['25 de diciembre', 'Navidad']].map(([f, n]) => `<div><b>${n}</b><span>${f}</span></div>`).join('')}</div></section>
${llamada(a)}<section class="ancho bloque angosto">${titulo('antes de pedir', 'Preguntas frecuentes')}${preguntas(a.faq.slice(0, 4))}</section>`;
}

function catalogo({ ajustes: a, productos }) {
  return `<section class="ancho bloque"><h1>Catálogo de amigurumis y regalos tejidos</h1><p>Hechos a mano en Arequipa. Agrega lo que te guste y envíanos tu pedido por WhatsApp.</p>
<div class="filtros"><input type="search" data-buscar placeholder="Buscar: oso, flores, llavero…" aria-label="Buscar productos"><div>${['Todo', ...a.categorias].map((c, i) => `<button data-filtro="${esc(c)}"${i ? '' : ' class="activo"'}>${esc(c)}</button>`).join('')}</div></div>
${rejilla(productos)}<p class="vacio" hidden>Todavía no hay piezas aquí. <a href="/personalizados/">Pídenos una a tu medida</a>.</p></section>${llamada(a)}`;
}

function producto({ ajustes: a, productos }, slug) {
  const p = productos.find(x => x.slug === slug);
  if (!p) return noEncontrada();
  const rel = productos.filter(x => x.slug !== slug).sort((x, y) => (y.categoria === p.categoria) - (x.categoria === p.categoria)).slice(0, 4);
  const datos = [['Tamaño', p.tamano], ['Material', p.material], ['Plazo', p.plazo]].filter(x => x[1]);
  return `<section class="ancho bloque"><p class="migas"><a href="/">Inicio</a> › <a href="/catalogo/">Tienda</a> › ${esc(p.nombre)}</p><div class="ficha">
<div><div class="principal t-${esc(p.ilustracion?.tono || 'rosa')}">${imagen(p, 0, 'eager')}</div>${p.fotos?.length > 1 ? `<div class="miniaturas">${p.fotos.map((_, i) => `<button data-mini aria-label="Foto ${i + 1}">${imagen(p, i)}</button>`).join('')}</div>` : ''}</div>
<div><span class="caveat">${esc(p.categoria)}</span><h1>${esc(p.nombre)}</h1><p class="precio grande">${soles(p.precio)}</p>${parrafos(p.descripcion)}
${p.ejemplo ? '<p class="nota">Diseño de muestra: escríbenos para confirmar disponibilidad.</p>' : ''}
${datos.length ? `<dl>${datos.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
${p.colores?.length ? `<label>Color<select data-color>${p.colores.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}
<div class="botones"><button class="btn" data-agregar="${esc(p.slug)}">Agregar al pedido</button>${botonWa(a, `Hola Tissu Teulu, me interesa "${p.nombre}" 🧶`, 'Consultar por WhatsApp', 'btn claro')}</div>
<ul class="garantias"><li>${icono('Hecho a mano', 22)} Tejido a mano</li><li>${icono('Envíos', 22)} Arequipa y todo el Perú</li><li>${icono('Personalizado', 22)} Se puede personalizar</li></ul></div></div>
<h2>También te puede gustar</h2>${rejilla(rel)}</section>`;
}

function personalizados({ ajustes: a }) {
  return `<section class="ancho bloque angosto"><span class="caveat">único como quien lo recibe</span><h1>Regalos personalizados tejidos a mano</h1><p>Cuéntanos tu idea. Al enviar, se abre WhatsApp con el mensaje listo; si tienes una foto de referencia, adjúntala allí.</p>
<form class="formulario" data-personalizado>
<label>Tu nombre<input name="Nombre" required maxlength="80" autocomplete="name"></label>
<label>¿Para quién es?<input name="Para" maxlength="80" placeholder="Mi mamá, mi sobrino…"></label>
<label>¿Qué quieres que tejamos?<input name="Pieza" required maxlength="120" placeholder="Un osito, un ramo, mi mascota…"></label>
<label>Colores<input name="Colores" maxlength="120"></label>
<label>Nombre o frase<input name="Texto" maxlength="80"></label>
<label>¿Para cuándo?<input name="Fecha" type="date"></label>
<label>Distrito o ciudad<input name="Lugar" maxlength="80" list="zonas"><datalist id="zonas">${a.zonas.map(z => `<option>${esc(z)}</option>`).join('')}</datalist></label>
<label class="todo">Más detalles<textarea name="Detalles" rows="4" maxlength="600"></textarea></label>
<button class="btn todo">Enviar mi idea por WhatsApp</button></form></section>`;
}

const nosotros = ({ ajustes: a }) => `<section class="ancho bloque angosto centro"><img src="/assets/img/logo.webp" alt="Logo Tissu Teulu" width="200" height="200"><h1>Nuestra historia</h1>${parrafos(a.nosotros)}</section>${llamada(a)}`;

const faq = ({ ajustes: a }) => `<section class="ancho bloque angosto"><h1>Preguntas frecuentes y envíos</h1>${preguntas(a.faq)}
<h2>Entregas en Arequipa</h2><p>${esc(a.envioArequipa)}</p><ul class="zonas">${a.zonas.map(z => `<li>${esc(z)}</li>`).join('')}</ul><h2>Envíos al resto del Perú</h2><p>${esc(a.envioPeru)}</p><h2>Formas de pago</h2><p>${esc(a.pagos)}</p></section>`;

// Páginas pensadas para búsquedas locales
export const LOCALES = {
  'amigurumis-arequipa': { h: 'Amigurumis en Arequipa', t: 'Amigurumis en Arequipa: peluches a crochet hechos a mano | Tissu Teulu', d: 'Compra amigurumis en Arequipa: osos, conejos, gatos y personajes tejidos a mano, también personalizados. Pide por WhatsApp.', cat: ['Amigurumis', 'Llaveros', 'Para bebés'],
    x: ['Un amigurumi es un muñeco tejido a crochet y relleno a mano. En Tissu Teulu los hacemos uno por uno, así que puedes pedir los colores, el tamaño y los detalles que quieras.', 'Son un buen regalo para cumpleaños, nacimientos, graduaciones y aniversarios. Si estás en Arequipa coordinamos la entrega contigo; si estás en otra ciudad, te lo enviamos por agencia.'] },
  'regalos-personalizados-arequipa': { h: 'Regalos personalizados en Arequipa', t: 'Regalos personalizados en Arequipa hechos a mano | Tissu Teulu', d: 'Regalos originales y personalizados en Arequipa: muñecos con nombre, mascotas tejidas, ramos a crochet y detalles para cada ocasión.', cat: ['Personalizados', 'Amigurumis', 'Flores tejidas'],
    x: ['¿Buscas un regalo que no tenga nadie más? Tejemos piezas con nombre, con los colores de su equipo o carrera, o inspiradas en su mascota.', 'Escríbenos con anticipación para fechas como San Valentín, el Día de la Madre o Navidad, porque cada pieza lleva horas de tejido.'] },
  'flores-tejidas-arequipa': { h: 'Flores tejidas a crochet en Arequipa', t: 'Flores tejidas y ramos a crochet en Arequipa | Flores amarillas | Tissu Teulu', d: 'Ramos de flores tejidas a crochet en Arequipa que no se marchitan: girasoles, tulipanes y flores amarillas. Pide por WhatsApp.', cat: ['Flores tejidas'],
    x: ['Las flores a crochet se quedan como el primer día: no necesitan agua y se pueden guardar como recuerdo.', 'Arma tu ramo con los colores que prefieras para aniversarios, graduaciones, el Día de la Madre o las flores amarillas del 21 de septiembre.'] }
};
function local({ ajustes: a, productos }, clave) {
  const L = LOCALES[clave], lista = productos.filter(p => L.cat.includes(p.categoria));
  return `<section class="hero bajo"><div class="ancho"><div><h1>${L.h}</h1><p>${L.x[0]}</p><div class="botones">${botonWa(a, `Hola Tissu Teulu, vi su página de ${L.h.toLowerCase()} y quiero consultar`, 'Pedir por WhatsApp')}<a class="btn claro" href="/personalizados/">Personalizar</a></div></div><div class="escena">${ilustracion(clave.startsWith('flores') ? 'flor' : 'oso', clave.startsWith('flores') ? 'rosa' : 'cafe', L.h)}</div></div></section>
<section class="ancho bloque">${rejilla(lista.length ? lista : productos.slice(0, 4))}</section>
<section class="ancho bloque angosto"><h2>Hecho a mano, pensado para ti</h2><p>${L.x[1]}</p><h2>Dónde entregamos</h2><p>${esc(a.envioArequipa)}</p><ul class="zonas">${a.zonas.map(z => `<li>${esc(z)}</li>`).join('')}</ul>${preguntas(a.faq.slice(0, 3))}</section>${llamada(a)}`;
}

function libro({ ajustes: a }) {
  const c = (l, n, extra = '', clase = '') => `<label class="${clase}">${l}<input name="${n}" ${extra}></label>`;
  return `<section class="ancho bloque angosto"><h1>Libro de Reclamaciones</h1>
<p>Conforme al Código de Protección y Defensa del Consumidor (Ley N.° 29571).</p>
<p class="nota"><b>Proveedor:</b> ${esc(a.razonSocial || 'Tissu Teulu')}${a.ruc ? ` · RUC ${esc(a.ruc)}` : ''} · ${esc(a.direccion || 'Arequipa, Perú')}</p>
<form class="formulario" data-reclamo>
<h2 class="todo">1. Tus datos</h2>
${c('Nombres y apellidos', 'nombre', 'required maxlength="120"', 'todo')}${c('DNI o CE', 'documento', 'required maxlength="15"')}${c('Teléfono', 'telefono', 'required maxlength="20" inputmode="tel"')}${c('Correo', 'correo', 'type="email" required maxlength="120"')}${c('Domicilio', 'domicilio', 'required maxlength="200"')}${c('Padre, madre o apoderado (si eres menor de edad)', 'apoderado', 'maxlength="120"', 'todo')}
<h2 class="todo">2. Bien contratado</h2>
<label>Tipo<select name="bien"><option>Producto</option><option>Servicio</option></select></label>${c('Monto reclamado (S/)', 'monto', 'type="number" min="0" step="0.01"')}${c('Descripción del producto o servicio', 'descripcion', 'required maxlength="300"', 'todo')}
<h2 class="todo">3. Reclamo o queja</h2>
<label class="todo">Tipo<select name="tipo"><option value="Reclamo">Reclamo (disconformidad con el producto o servicio)</option><option value="Queja">Queja (disconformidad con la atención)</option></select></label>
<label class="todo">Detalle<textarea name="detalle" rows="4" required maxlength="1500"></textarea></label><label class="todo">Pedido (qué solución esperas)<textarea name="pedido" rows="3" required maxlength="800"></textarea></label>
<button class="btn todo">Registrar</button></form>
<p class="chico-texto">La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI. El proveedor deberá dar respuesta en un plazo no mayor a quince (15) días hábiles improrrogables.</p><div data-constancia></div></section>`;
}

const privacidad = ({ ajustes: a }) => `<section class="ancho bloque angosto"><h1>Política de privacidad</h1>
<p>${esc(a.razonSocial || 'Tissu Teulu')} trata tus datos personales conforme a la Ley N.° 29733, Ley de Protección de Datos Personales del Perú.</p>
<h2>Qué datos usamos</h2><p>Los que nos envías por WhatsApp para atender tu pedido y los que registras en el Libro de Reclamaciones. El carrito se guarda solo en tu dispositivo.</p>
<h2>Para qué</h2><p>Atender consultas, preparar y entregar pedidos y responder reclamos. No vendemos tus datos. La web usa servicios de Google Firebase para alojarse y guardar información.</p>
<h2>Tus derechos</h2><p>Puedes pedir acceso, rectificación, cancelación u oposición escribiendo a ${esc(a.correo || 'nuestro WhatsApp')}.</p></section>`;

export function noEncontrada() { return `<section class="ancho bloque angosto centro">${ilustracion('pulpo', 'salvia', 'Pulpo tejido')}<h1>Se nos soltó el hilo</h1><p>No encontramos esta página.</p><a class="btn" href="/catalogo/">Ir a la tienda</a></section>`; }

export function contenido(datos, pagina, id) {
  return ({ inicio, catalogo, personalizados, nosotros, preguntas: faq, libro, privacidad }[pagina]?.(datos))
    ?? (pagina === 'producto' ? producto(datos, id) : pagina === 'local' ? local(datos, id) : noEncontrada());
}
export function armar(datos, pagina, id, ruta) {
  return `${cabecera(datos.ajustes, ruta)}<main id="contenido">${contenido(datos, pagina, id)}</main>${pie(datos.ajustes)}`;
}
