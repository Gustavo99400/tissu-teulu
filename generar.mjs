// Crea la carpeta dist/ con páginas listas para Google. "firebase deploy" lo ejecuta solo.
import { cp, rm, mkdir, writeFile, readFile } from 'node:fs/promises';
import { leerDatos, leerFoto, preparar } from './public/assets/js/datos.js';
import { armar, LOCALES, esc } from './public/assets/js/plantillas.js';

// En Vercel los datos llegan por variables de entorno; en tu computadora, por .firebaserc
const env = process.env;
const proyecto = env.FIREBASE_PROJECT_ID || JSON.parse(await readFile('.firebaserc', 'utf8')).projects.default;
let datos = preparar();
if (proyecto !== 'TU-PROYECTO') {
  try { datos = await leerDatos(proyecto); }
  catch (e) {
    // Primer despliegue: la base o las reglas todavía no existen
    if (!/40[34]/.test(e.message)) { console.error('No se pudo leer Firestore. No se publica para no perder contenido:', e.message); process.exit(1); }
    console.warn('Aviso: Firestore aún no está listo; se publica el contenido inicial. Vuelve a ejecutar "firebase deploy" al terminar.');
  }
}
const { ajustes: a, productos } = datos;
const sitio = (a.dominio || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : `https://${proyecto}.web.app`)).replace(/\/+$/, '');

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist', { recursive: true });
await mkdir('dist/fotos', { recursive: true });
if (env.FIREBASE_API_KEY) await writeFile('dist/firebase-config.json', JSON.stringify({ apiKey: env.FIREBASE_API_KEY, projectId: proyecto, authDomain: `${proyecto}.firebaseapp.com`, appId: env.FIREBASE_APP_ID }));
for (const id of new Set(productos.flatMap(p => p.fotos || []))) {
  const d = /^[\w-]+\.(webp|jpg)$/.test(id) && await leerFoto(proyecto, id);
  if (d) await writeFile(`dist/fotos/${id}`, Buffer.from(d.split(',')[1], 'base64'));
}

const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const tienda = () => ({
  '@context': 'https://schema.org', '@type': 'Store', '@id': sitio + '/#tienda', name: 'Tissu Teulu', url: sitio + '/', description: a.seoDescripcion,
  image: sitio + '/assets/img/og.jpg', logo: sitio + '/assets/img/icono-512.png', currenciesAccepted: 'PEN',
  address: { '@type': 'PostalAddress', ...(a.direccion && { streetAddress: a.direccion }), addressLocality: 'Arequipa', addressRegion: 'Arequipa', addressCountry: 'PE' },
  areaServed: [{ '@type': 'City', name: 'Arequipa' }, { '@type': 'Country', name: 'Perú' }],
  ...(a.whatsapp && { telephone: '+' + a.whatsapp }), sameAs: [a.instagram, a.facebook, a.tiktok].filter(Boolean)
});
const migas = (...items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, r], i) => ({ '@type': 'ListItem', position: i + 1, name, item: sitio + r })) });
const rutas = [];

async function pagina({ ruta, tipo, id = '', titulo, desc, extra = [], imagen = '/assets/img/og.jpg', archivo, indexar = true }) {
  const json = JSON.stringify(datos).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<html lang="es-PE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title><meta name="description" content="${esc(desc)}">
${indexar ? `<link rel="canonical" href="${sitio}${ruta}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="es_PE"><meta property="og:site_name" content="Tissu Teulu">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${sitio}${ruta}"><meta property="og:image" content="${sitio}${imagen}"><meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="PE-ARE"><meta name="geo.placename" content="Arequipa">
${a.googleVerificacion ? `<meta name="google-site-verification" content="${esc(a.googleVerificacion)}">` : ''}
<meta name="theme-color" content="${esc(a.colorPrincipal)}"><link rel="icon" href="/assets/img/favicon-32.png"><link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/assets/fonts/fraunces-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/css/estilo.css">
${extra.map(ld).join('')}</head>
<body data-pagina="${tipo}" data-id="${esc(id)}"><div id="app">${armar(datos, tipo, id, ruta)}</div>
<script>window.__DATOS__=${json}</script><script type="module" src="/assets/js/tienda.js"></script></body></html>`;
  const destino = archivo || `dist${ruta}index.html`;
  await mkdir(destino.slice(0, destino.lastIndexOf('/')), { recursive: true });
  await writeFile(destino, html);
  if (indexar) rutas.push(ruta);
}

await pagina({ ruta: '/', tipo: 'inicio', titulo: a.seoTitulo, desc: a.seoDescripcion, extra: [tienda(), { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Tissu Teulu', url: sitio + '/' }] });
await pagina({ ruta: '/catalogo/', tipo: 'catalogo', titulo: 'Catálogo de amigurumis y regalos tejidos en Arequipa | Tissu Teulu', desc: 'Amigurumis, flores a crochet, llaveros y regalos para bebés hechos a mano. Precios en soles, pedidos por WhatsApp y envíos en Perú.', extra: [migas(['Inicio', '/'], ['Tienda', '/catalogo/'])] });
await pagina({ ruta: '/personalizados/', tipo: 'personalizados', titulo: 'Amigurumis y regalos personalizados a pedido en Perú | Tissu Teulu', desc: 'Diseña tu amigurumi o regalo tejido: personaje, colores y nombre. Hecho a mano en Arequipa, con envíos a todo el Perú.' });
await pagina({ ruta: '/nosotros/', tipo: 'nosotros', titulo: 'Nuestra historia: tejidos que hacen familia | Tissu Teulu', desc: 'Conoce Tissu Teulu, taller de amigurumis y regalos tejidos a mano en Arequipa.' });
await pagina({ ruta: '/preguntas/', tipo: 'preguntas', titulo: 'Preguntas, envíos y pagos | Tissu Teulu Arequipa', desc: 'Plazos, cuidados, entregas en Arequipa, envíos a todo el Perú y formas de pago.', extra: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faq.map(f => ({ '@type': 'Question', name: f.p, acceptedAnswer: { '@type': 'Answer', text: f.r } })) }] });
for (const [clave, L] of Object.entries(LOCALES)) await pagina({ ruta: `/${clave}/`, tipo: 'local', id: clave, titulo: L.t, desc: L.d, extra: [tienda(), migas(['Inicio', '/'], [L.h, `/${clave}/`])] });
await pagina({ ruta: '/libro-de-reclamaciones/', tipo: 'libro', titulo: 'Libro de Reclamaciones | Tissu Teulu', desc: 'Registra tu reclamo o queja.' });
await pagina({ ruta: '/privacidad/', tipo: 'privacidad', titulo: 'Política de privacidad | Tissu Teulu', desc: 'Cómo tratamos tus datos personales.' });
for (const p of productos) {
  if (!/^[a-z0-9-]+$/.test(p.slug)) continue;
  const ruta = `/producto/${p.slug}/`, foto = p.fotos?.[0] ? `/fotos/${p.fotos[0]}` : undefined;
  const desc = `${p.nombre}: ${(p.descripcion || 'Tejido a mano.').replace(/\s+/g, ' ')} Hecho en Arequipa, envíos a todo el Perú.`.slice(0, 158);
  const extra = [migas(['Inicio', '/'], ['Tienda', '/catalogo/'], [p.nombre, ruta])];
  if (!p.ejemplo) extra.push({ '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.descripcion || p.nombre, category: p.categoria, brand: { '@type': 'Brand', name: 'Tissu Teulu' }, image: (p.fotos?.length ? p.fotos.map(f => `${sitio}/fotos/${f}`) : [sitio + '/assets/img/og.jpg']),
    ...(p.precio > 0 && { offers: { '@type': 'Offer', url: sitio + ruta, price: Number(p.precio).toFixed(2), priceCurrency: 'PEN', availability: `https://schema.org/${p.entrega === 'stock' ? 'InStock' : 'MadeToOrder'}` } }) });
  await pagina({ ruta, tipo: 'producto', id: p.slug, titulo: `${p.nombre} tejido a mano en Arequipa | Tissu Teulu`, desc, imagen: foto, extra, indexar: !p.ejemplo });
}
await pagina({ ruta: '/404', tipo: 'noencontrada', titulo: 'Página no encontrada | Tissu Teulu', desc: 'Página no encontrada', archivo: 'dist/404.html', indexar: false });

const hoy = new Date().toISOString().slice(0, 10);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map(r => `<url><loc>${sitio}${r}</loc><lastmod>${hoy}</lastmod></url>`).join('')}</urlset>`);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${sitio}/sitemap.xml\n`);
await writeFile('dist/manifest.webmanifest', JSON.stringify({ name: 'Tissu Teulu', short_name: 'Tissu Teulu', start_url: '/', display: 'standalone', background_color: a.colorFondo, theme_color: a.colorPrincipal, icons: [192, 512].map(n => ({ src: `/assets/img/icono-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
console.log(`Listo: ${rutas.length} páginas indexables en dist/ para ${sitio}`);
