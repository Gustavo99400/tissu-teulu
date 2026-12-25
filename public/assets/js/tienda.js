// Interacción de la tienda y actualización en vivo desde Firebase
import { preparar, leerDatos, leerFoto } from './datos.js';
import { armar, esc, soles, wa } from './plantillas.js';
import { firebase, proyectoId } from './firebase.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let datos = window.__DATOS__ ? preparar(window.__DATOS__.ajustes, window.__DATOS__.productos) : preparar();
let proyecto = null, tocado = false;
const app = $('#app');
let { pagina, id = '' } = document.body.dataset;
const ruta = location.pathname.replace(/\/?$/, '/');
const m = ruta.match(/^\/producto\/([^/]+)\/$/);
if (m) { pagina = 'producto'; id = decodeURIComponent(m[1]); }

const leerBolsa = () => { try { return JSON.parse(localStorage.getItem('tt_pedido')) || []; } catch { return []; } };
let bolsa = leerBolsa();
const guardar = () => { try { localStorage.setItem('tt_pedido', JSON.stringify(bolsa)); } catch {} pintarBolsa(); };

function aviso(t) { const a = $('.aviso'); a.textContent = t; a.hidden = false; clearTimeout(a.t); a.t = setTimeout(() => a.hidden = true, 3500); }
function abrirWa(texto) {
  const u = wa(datos.ajustes, texto);
  if (!u) return aviso('Muy pronto activaremos los pedidos por WhatsApp.');
  if (!window.open(u, '_blank', 'noopener')) location.href = u;
}

function pintarBolsa() {
  $$('[data-cuenta]').forEach(e => e.textContent = bolsa.reduce((s, x) => s + x.cant, 0));
  const c = $('#cajon'); if (!c) return;
  const total = bolsa.reduce((s, x) => s + x.precio * x.cant, 0);
  c.innerHTML = `<div class="cajon-cab"><h2>Mi pedido</h2><button data-cerrar aria-label="Cerrar">✕</button></div>` + (bolsa.length
    ? bolsa.map((x, i) => `<div class="linea"><div><b>${esc(x.nombre)}</b><small>${esc(x.color || '')} ${soles(x.precio)}</small></div><div class="cant"><button data-menos="${i}" aria-label="Quitar uno">−</button><span>${x.cant}</span><button data-mas="${i}" aria-label="Agregar uno">+</button></div></div>`).join('')
      + `<p class="total">${total ? `Total referencial: ${soles(total)}` : 'Te confirmamos el precio por WhatsApp'}${total && bolsa.some(x => !x.precio) ? ' + piezas por cotizar' : ''}</p><label>Distrito o ciudad<input id="lugar" maxlength="80"></label><button class="btn" data-enviar>Enviar pedido por WhatsApp</button>`
    : '<p>Aún no agregaste nada. <a href="/catalogo/">Ver la tienda</a></p>');
}

function completarFotos() {
  $$('img[data-foto]').forEach(img => {
    const cargar = async () => { if (!proyecto || img.dataset.probado) return; img.dataset.probado = 1; const d = await leerFoto(proyecto, img.dataset.foto); if (d) img.src = d; };
    img.addEventListener('error', cargar);
    if (img.complete && !img.naturalWidth) cargar();
  });
}

function filtrar() {
  const activo = $('[data-filtro].activo')?.dataset.filtro || 'Todo', q = ($('[data-buscar]')?.value || '').toLowerCase();
  let n = 0;
  $$('.rejilla .tarjeta').forEach(t => { const ok = (activo === 'Todo' || t.dataset.cat === activo) && t.dataset.nombre.includes(q); t.hidden = !ok; n += ok; });
  const v = $('.vacio'); if (v) v.hidden = n > 0;
}

function tema() {
  const a = datos.ajustes, s = document.documentElement.style;
  for (const [k, v] of [['--principal', a.colorPrincipal], ['--suave', a.colorSuave], ['--fondo', a.colorFondo]]) if (/^#[0-9a-f]{6}$/i.test(v)) s.setProperty(k, v);
}

function listo() {
  tema(); pintarBolsa(); completarFotos();
  if (pagina === 'catalogo') {
    const c = new URLSearchParams(location.search).get('categoria');
    const b = c && $$('[data-filtro]').find(x => x.dataset.filtro === c);
    if (b) { $$('[data-filtro]').forEach(x => x.classList.toggle('activo', x === b)); filtrar(); }
  }
}

document.addEventListener('input', e => { if (e.target.closest('main form')) tocado = true; if (e.target.matches('[data-buscar]')) filtrar(); });
document.addEventListener('click', e => {
  const t = e.target.closest('button, a'); if (!t) return;
  const d = t.dataset;
  if ('menu' in d) { const abierto = $('#menu').classList.toggle('abierto'); t.setAttribute('aria-expanded', abierto); }
  else if ('bolsa' in d) { $('#cajon').hidden = false; }
  else if ('cerrar' in d) $('#cajon').hidden = true;
  else if (d.agregar) {
    const p = datos.productos.find(x => x.slug === d.agregar); if (!p) return;
    const color = pagina === 'producto' && p.slug === id ? $('[data-color]')?.value || '' : '';
    const ya = bolsa.find(x => x.slug === p.slug && x.color === color);
    ya ? ya.cant++ : bolsa.push({ slug: p.slug, nombre: p.nombre, precio: Number(p.precio) || 0, color, cant: 1 });
    guardar(); aviso(`Agregado: ${p.nombre}`);
  }
  else if (d.mas) { bolsa[d.mas].cant++; guardar(); }
  else if (d.menos) { if (--bolsa[d.menos].cant < 1) bolsa.splice(d.menos, 1); guardar(); }
  else if ('enviar' in d) abrirWa(`Hola Tissu Teulu 🧶 Quiero pedir:\n${bolsa.map(x => `• ${x.cant} × ${x.nombre}${x.color ? ` (${x.color})` : ''}${x.precio ? ` – ${soles(x.precio)}` : ''}`).join('\n')}\nEntrega en: ${$('#lugar').value || 'por coordinar'}`);
  else if ('wa' in d) { e.preventDefault(); abrirWa(d.wa); }
  else if ('filtro' in d) { $$('[data-filtro]').forEach(x => x.classList.toggle('activo', x === t)); filtrar(); }
  else if ('mini' in d) $('.principal').innerHTML = t.innerHTML;
});

document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  if ('personalizado' in f.dataset) abrirWa('Hola Tissu Teulu 🧶 Quiero un regalo personalizado:\n' + Object.entries(v).filter(x => x[1]).map(([k, x]) => `${k}: ${x}`).join('\n'));
  if ('reclamo' in f.dataset) {
    const b = $('button', f); b.disabled = true; b.textContent = 'Registrando…';
    try {
      const fb = await firebase(); if (!fb) throw new Error('sin conexión');
      const { db, fs } = fb;
      const contador = fs.doc(db, 'contadores', 'reclamos');
      const numero = await fs.runTransaction(db, async tx => {
        const c = await tx.get(contador), n = c.exists() ? c.data().n + 1 : 1;
        tx.set(contador, { n });
        tx.set(fs.doc(db, 'reclamos', String(n)), { ...v, monto: String(v.monto || ''), numero: n, fecha: fs.serverTimestamp(), estado: 'pendiente', respuesta: '' });
        return n;
      });
      const codigo = `${String(numero).padStart(6, '0')}-${new Date().getFullYear()}`;
      $('[data-constancia]').innerHTML = `<div class="constancia"><h2>Constancia N.° ${codigo}</h2><p>Registrado el ${new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })}. Guarda o imprime esta constancia.</p><dl>${Object.entries(v).filter(x => x[1]).map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl><button class="btn" id="imprimir">Imprimir o guardar en PDF</button></div>`;
      $('#imprimir').onclick = () => print(); f.hidden = true; $('[data-constancia]').scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error(err); b.disabled = false; b.textContent = 'Registrar';
      aviso('No se pudo registrar. Inténtalo otra vez o escríbenos.');
    }
  }
});

listo();
(async () => {
  proyecto = await proyectoId();
  if (!proyecto) return;
  completarFotos();
  try {
    const nuevo = await leerDatos(proyecto);
    const cambio = JSON.stringify(nuevo) !== JSON.stringify(datos);
    datos = nuevo;
    if (cambio && !tocado) { app.innerHTML = armar(datos, pagina, id, ruta); listo(); }
  } catch (e) { console.warn('Se muestra la versión publicada:', e.message); }
})();
