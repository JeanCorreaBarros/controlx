// Descarga Party Hall (con permiso de su autor) y lo prepara para la pantalla dividida de ControlX.
// El código y los estilos se copian; las imágenes y sonidos que se piden sobre la marcha (/art/, /audio/)
// los sirve Vercel desde partyhall.io con una reescritura en vercel.json.
// Uso: node tools/party-hall.js   → web/juegos/party-hall/
const fs = require('fs'), path = require('path');
const ORIGEN = 'https://partyhall.io/';
const BASE = '/juegos/party-hall/';
const PORTADA = 'https://cdn.vibegamer.io/submissions/d110ab0c-2b50-4dd7-999a-6ad4fd86e040-og.jpg';
const DESTINO = path.join(__dirname, '..', 'web', 'juegos', 'party-hall');
const PUENTE = fs.readFileSync(path.join(__dirname, 'party-hall-puente.html'), 'utf8');

// Rutas absolutas del sitio original → carpeta del juego
const rutas = t => t
  .replace(/return"\/"\+e\}/g, 'return"' + BASE + '"+e}')                     // precarga de módulos de Vite
  .replace(/(["'`(])\/(art|audio|icons|assets)\//g, '$1' + BASE + '$2/');

(async () => {
  const bajar = async ruta => { const r = await fetch(new URL(ruta, ORIGEN)); if (!r.ok) throw new Error(ruta + ' ' + r.status); return Buffer.from(await r.arrayBuffer()); };
  const guardar = (ruta, datos) => { const f = path.join(DESTINO, ruta); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, datos); };
  let html = (await bajar('./')).toString('utf8');
  html = html.replace(/\s*<script[^>]+src="\/visit\.js"[^>]*><\/script>/, '');
  const cola = new Set([...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+|icons\/[^"]+|manifest\.webmanifest|favicon\.ico)"/g)].map(m => m[1]));
  const hecho = new Set();
  for (const a of cola) {
    if (hecho.has(a)) continue; hecho.add(a);
    let datos = await bajar(a);
    if (/\.(js|css)$/.test(a)) {
      let t = datos.toString('utf8');
      for (const m of t.matchAll(/["']\.?\/?(assets\/[A-Za-z0-9_.-]+\.(?:js|css))["']/g)) cola.add(m[1]);
      for (const m of t.matchAll(/["']\.\/([A-Za-z0-9_.-]+\.(?:js|css))["']/g)) cola.add('assets/' + m[1]);
      datos = Buffer.from(rutas(t));
    }
    guardar(a, datos);
  }
  html = rutas(html).replace(/<head[^>]*>/i, m => m + PUENTE);
  guardar('index.html', html);
  guardar('portada.jpg', await (async () => Buffer.from(await (await fetch(PORTADA)).arrayBuffer()))());
  console.log('Listo:', hecho.size, 'archivos');
})().catch(e => { console.error(e); process.exit(1); });
