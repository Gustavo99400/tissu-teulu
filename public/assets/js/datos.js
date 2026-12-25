// Contenido inicial y lectura pública de Firestore (lo usan la web y el generador)
export const AJUSTES = {
  anuncio: 'Regalos tejidos a mano en Arequipa · Envíos a todo el Perú',
  heroEtiqueta: 'tejidos que hacen familia',
  heroTitulo: 'Amigurumis y regalos tejidos a mano en Arequipa',
  heroTexto: 'Peluches a crochet, flores que no se marchitan y detalles personalizados para sorprender a quien quieres.',
  nosotros: 'Tissu significa «tela» en francés y Teulu, «familia» en galés. De ahí nace lo que hacemos: tejidos que hacen familia.\n\nCada pieza se teje a mano, puntada a puntada, pensando en la persona que la va a recibir.',
  whatsapp: '', instagram: '', facebook: '', tiktok: '', correo: '',
  razonSocial: '', ruc: '', direccion: '', libroExterno: '',
  categorias: ['Amigurumis', 'Flores tejidas', 'Llaveros', 'Para bebés', 'Personalizados'],
  zonas: ['Cercado', 'Yanahuara', 'Cayma', 'José Luis Bustamante y Rivero', 'Cerro Colorado', 'Paucarpata', 'Miraflores', 'Mariano Melgar', 'Socabaya', 'Sachaca'],
  envioArequipa: 'Coordinamos la entrega en Arequipa por WhatsApp: punto de encuentro o delivery. El costo depende del distrito.',
  envioPeru: 'Enviamos al resto del Perú por agencia. Te confirmamos el costo y la agencia antes de que pagues.',
  pagos: 'Yape, Plin y transferencia bancaria.',
  faq: [
    { p: '¿Hacen amigurumis personalizados en Arequipa?', r: 'Sí. Cuéntanos el personaje, los colores, el tamaño y para quién es. Te respondemos con precio y plazo antes de empezar.' },
    { p: '¿Cuánto demora un pedido?', r: 'Depende del tamaño, el detalle y los pedidos en cola. Te confirmamos la fecha antes de empezar, así que escríbenos con anticipación para fechas especiales.' },
    { p: '¿Hacen envíos fuera de Arequipa?', r: 'Sí, enviamos a otras ciudades del Perú por agencia.' },
    { p: '¿Cómo cuido mi amigurumi?', r: 'Recomendamos lavarlo a mano con agua fría y jabón suave, sin retorcer, y secarlo a la sombra.' },
    { p: '¿Son seguros para bebés?', r: 'Para menores de 3 años pide la versión con ojos bordados y sin piezas pequeñas, y úsalo siempre con la supervisión de un adulto.' }
  ],
  seoTitulo: 'Tissu Teulu | Amigurumis y regalos tejidos a mano en Arequipa, Perú',
  seoDescripcion: 'Amigurumis a crochet, flores tejidas y regalos personalizados hechos a mano en Arequipa. Pide por WhatsApp. Envíos a todo el Perú.',
  dominio: '', googleVerificacion: '',
  colorPrincipal: '#A9472F', colorSuave: '#F2C9BD', colorFondo: '#FBF5EC',
  mostrarEjemplos: true
};

const ej = (slug, nombre, categoria, tipo, tono, descripcion) => ({ id: slug, slug, nombre, categoria, descripcion, precio: 0, fotos: [], ilustracion: { tipo, tono }, destacado: true, visible: true, ejemplo: true, colores: [], tamano: '', material: '', plazo: '' });
export const EJEMPLOS = [
  ej('oso-teo', 'Oso Teo', 'Amigurumis', 'oso', 'cafe', 'Osito tejido a crochet, suave y abrazable. Un clásico para cumpleaños.'),
  ej('coneja-lulu', 'Coneja Lulú', 'Para bebés', 'conejo', 'rosa', 'Coneja de orejas largas, pensada para regalar con ternura.'),
  ej('ramo-girasoles', 'Ramo de flores amarillas', 'Flores tejidas', 'flor', 'mostaza', 'Flores a crochet que no se marchitan.'),
  ej('gato-miso', 'Gato Miso', 'Amigurumis', 'gato', 'mostaza', 'Gatito tejido para quienes aman a los michis.'),
  ej('pulpo-pipo', 'Pulpo Pipo', 'Llaveros', 'pulpo', 'salvia', 'Pulpito para llevar en la mochila o las llaves.'),
  ej('oso-con-nombre', 'Osito con nombre', 'Personalizados', 'oso', 'rosa', 'Elige colores y el nombre que irá bordado.')
];

// ---------- Firestore REST ----------
const valor = v => 'stringValue' in v ? v.stringValue
  : 'integerValue' in v ? Number(v.integerValue)
  : 'doubleValue' in v ? v.doubleValue
  : 'booleanValue' in v ? v.booleanValue
  : 'timestampValue' in v ? v.timestampValue
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(valor)
  : 'mapValue' in v ? campos(v.mapValue.fields)
  : null;
const campos = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, valor(v)]));
export const base = (proyecto) => `https://firestore.googleapis.com/v1/projects/${proyecto}/databases/(default)/documents`;

export async function leerDatos(proyecto) {
  const b = base(proyecto);
  const [ra, rp] = await Promise.all([
    fetch(`${b}/config/ajustes`),
    fetch(`${b}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'productos' }], where: { fieldFilter: { field: { fieldPath: 'visible' }, op: 'EQUAL', value: { booleanValue: true } } } } }) })
  ]);
  if (!rp.ok || (!ra.ok && ra.status !== 404)) throw new Error(`Firestore respondió ${ra.status}/${rp.status}`);
  const ajustes = ra.ok ? campos((await ra.json()).fields) : {};
  const productos = (await rp.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...campos(x.document.fields) }));
  return preparar(ajustes, productos);
}

export async function leerFoto(proyecto, id) {
  const r = await fetch(`${base(proyecto)}/fotos/${encodeURIComponent(id)}`);
  return r.ok ? campos((await r.json()).fields).data : null;
}

export function preparar(ajustes = {}, productos = []) {
  const a = { ...AJUSTES, ...ajustes };
  let p = [...productos].sort((x, y) => (x.orden ?? 99) - (y.orden ?? 99) || String(x.nombre).localeCompare(y.nombre));
  if (!p.length && a.mostrarEjemplos) p = EJEMPLOS;
  return { ajustes: a, productos: p };
}
