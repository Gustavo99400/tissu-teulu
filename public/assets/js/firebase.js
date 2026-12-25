// En Firebase Hosting la configuración llega sola; en Vercel el generador crea /firebase-config.json
const V = 'https://www.gstatic.com/firebasejs/13.5.1';
let cfg;
export async function configuracion() {
  if (cfg !== undefined) return cfg;
  for (const u of ['/firebase-config.json', '/__/firebase/init.json']) {
    try { const r = await fetch(u); if (r.ok) return cfg = await r.json(); } catch {}
  }
  return cfg = null;
}
export const proyectoId = async () => (await configuracion())?.projectId || null;
let inst;
export async function firebase() {
  if (inst) return inst;
  const c = await configuracion(); if (!c) return null;
  const [app, fs] = await Promise.all([import(`${V}/firebase-app.js`), import(`${V}/firebase-firestore.js`)]);
  const a = app.initializeApp(c);
  return inst = { app: a, db: fs.getFirestore(a), fs, V };
}
